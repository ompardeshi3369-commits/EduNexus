import json

import httpx
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.config import Settings
from app.main import create_app
from app.models import AttendanceWorkspace, PlanInput, ProfileUpdate

USER = "00000000-0000-4000-8000-000000000001"
RECORD = "00000000-0000-4000-8000-000000000002"
SETTINGS = Settings("https://cloud.example.test", "sb_publishable_test", ("https://campus.example.test",))
HEADERS = {"Authorization": "Bearer simulated-access-token"}


def client_for(handler, role=True):
    def transport(request):
        assert request.headers["authorization"] == HEADERS["Authorization"]
        assert request.headers["apikey"] == SETTINGS.publishable_key
        if request.url.path == "/auth/v1/user":
            # Editable metadata must not give access when has_role returns false.
            return httpx.Response(200, json={"id": USER, "user_metadata": {"role": "admin"}})
        if request.url.path == "/rest/v1/rpc/has_role":
            assert json.loads(request.content)["_user_id"] == USER
            return httpx.Response(200, json=role)
        return handler(request)
    return TestClient(create_app(SETTINGS, httpx.MockTransport(transport)))


def workspace():
    student = {"id": "s1", "rollNo": "MC2628181", "name": "Test Student"}
    return {"classes": [{"id": "c1", "title": "MCA C", "subject": "Cloud", "students": [student]}],
            "sessions": [{"id": "lecture1", "classId": "c1", "date": "2026-11-29", "slots": ["09:00–10:00"],
                          "subject": "Fundamentals of Cloud Computing", "students": [student], "presentIds": ["s1"],
                          "savedAt": "2026-11-29T05:00:00Z"}]}


@pytest.mark.parametrize("field,value", [("role", "admin"), ("id", RECORD), ("roll_no", "MC2628182"), ("email", "other@example.test")])
def test_profile_cannot_change_identity_role_or_linked_roll(field, value):
    with pytest.raises(ValidationError):
        ProfileUpdate.model_validate({"full_name": "Test", field: value})


def test_profile_save_always_scoped_to_caller():
    def handler(request):
        assert request.method == "PATCH"
        assert request.url.path == "/rest/v1/profiles"
        assert request.url.params["id"] == f"eq.{USER}"
        body = json.loads(request.content)
        assert body["division"] == "C"
        assert "roll_no" not in body and "role" not in body
        return httpx.Response(200, json=[{"id": USER, **body}])
    with client_for(handler) as client:
        assert client.patch("/api/v1/me/profile", headers=HEADERS, json={"full_name": "Test", "division": "C"}).status_code == 200


@pytest.mark.parametrize("url,method,body", [
    ("/api/v1/faculty/courses", "GET", None),
    ("/api/v1/faculty/plans", "POST", {"course_id": RECORD, "plan_date": "2026-11-29", "topic": "Cloud"}),
    ("/api/v1/admin/invitations", "GET", None),
    ("/api/v1/staff/student-roll", "POST", {"student_email": "student@example.test", "new_roll": "MC2628181"}),
])
def test_editable_metadata_never_grants_staff_access(url, method, body):
    with client_for(lambda request: pytest.fail("Unauthorized action reached data API"), role=False) as client:
        assert client.request(method, url, headers=HEADERS, json=body).status_code == 403


def test_course_owner_is_assigned_from_verified_identity():
    def handler(request):
        body = json.loads(request.content)
        assert body["faculty_id"] == USER
        assert body["subject"] == "Cloud"
        return httpx.Response(201, json=[{"id": RECORD, **body}])
    with client_for(handler) as client:
        assert client.post("/api/v1/faculty/courses", headers=HEADERS, json={"subject": "Cloud"}).status_code == 201
        assert client.post("/api/v1/faculty/courses", headers=HEADERS, json={"subject": "Cloud", "faculty_id": RECORD}).status_code == 422


def test_existing_planned_lecture_is_updated_not_inserted_again():
    def handler(request):
        assert request.method == "PATCH"
        assert request.url.params["id"] == f"eq.{RECORD}"
        assert request.url.params["faculty_id"] == f"eq.{USER}"
        body = json.loads(request.content)
        assert body["conducted"] is True
        assert body["taught_notes"] == "Virtual machines discussed"
        return httpx.Response(200, json=[{"id": RECORD, **body}])
    with client_for(handler) as client:
        result = client.put(f"/api/v1/faculty/plans/{RECORD}", headers=HEADERS,
                            json={"course_id": RECORD, "plan_date": "2026-11-29", "topic": "Cloud", "conducted": True, "taught_notes": "Virtual machines discussed"})
        assert result.status_code == 200


def test_teaching_notes_limit_matches_existing_2000_character_rule():
    with pytest.raises(ValidationError):
        PlanInput(course_id=RECORD, plan_date="2026-11-29", topic="Cloud", taught_notes="x" * 2001)


def test_invalid_plan_date_rejected():
    with pytest.raises(ValidationError):
        PlanInput(course_id=RECORD, plan_date="2026-02-30", topic="Cloud")


def test_attendance_preserves_one_saved_lecture_and_snapshot():
    data = workspace()
    def handler(request):
        assert request.url.params["faculty_id"] == f"eq.{USER}"
        if request.method == "GET":
            return httpx.Response(200, json=[{"version": 3, "data": {"classes": [], "sessions": []}}])
        assert request.method == "PATCH"
        assert request.url.params["version"] == "eq.3"
        body = json.loads(request.content)
        assert body["version"] == 4
        assert len(body["data"]["sessions"]) == 1
        assert body["data"]["sessions"][0]["students"] == data["sessions"][0]["students"]
        assert body["data"]["sessions"][0]["presentIds"] == ["s1"]
        return httpx.Response(200, json=[{"version": 4, "data": body["data"]}])
    with client_for(handler) as client:
        result = client.put("/api/v1/faculty/attendance", headers=HEADERS, json={"version": 3, "data": data})
        assert result.status_code == 200
        assert result.json()["version"] == 4


@pytest.mark.parametrize("race", [False, True])
def test_stale_or_racing_attendance_save_returns_conflict(race):
    def handler(request):
        if request.method == "GET":
            return httpx.Response(200, json=[{"version": 3 if race else 4, "data": {"sessions": []}}])
        assert race
        return httpx.Response(200, json=[])
    with client_for(handler) as client:
        assert client.put("/api/v1/faculty/attendance", headers=HEADERS, json={"version": 3, "data": workspace()}).status_code == 409


def test_new_attendance_requires_selected_subject():
    data = workspace()
    del data["sessions"][0]["subject"]
    def handler(request):
        assert request.method == "GET"
        return httpx.Response(200, json=[{"version": 0, "data": {"sessions": []}}])
    with client_for(handler) as client:
        assert client.put("/api/v1/faculty/attendance", headers=HEADERS, json={"version": 0, "data": data}).status_code == 422


def test_overlapping_periods_cannot_create_duplicate_attendance():
    data = workspace()
    data["sessions"].append({**data["sessions"][0], "id": "duplicate"})
    with pytest.raises(ValidationError):
        AttendanceWorkspace.model_validate(data)


def test_present_mark_cannot_point_outside_snapshot():
    data = workspace()
    data["sessions"][0]["presentIds"] = ["not-in-roster"]
    with pytest.raises(ValidationError):
        AttendanceWorkspace.model_validate(data)


def test_student_records_are_read_only_and_keep_selected_subject():
    def handler(request):
        assert request.url.path == "/rest/v1/student_attendance_records"
        assert request.method == "GET"
        return httpx.Response(200, json=[{"subject": "Fundamentals of Cloud Computing", "present": True, "session_id": "lecture1"}])
    with client_for(handler) as client:
        result = client.get("/api/v1/student/attendance", headers=HEADERS)
        assert len(result.json()) == 1
        assert result.json()[0]["subject"] == "Fundamentals of Cloud Computing"
        assert client.post("/api/v1/student/attendance", headers=HEADERS, json={}).status_code == 405


def test_signed_download_uses_caller_storage_policy_and_60_seconds():
    def handler(request):
        if request.url.path == "/rest/v1/course_resources":
            assert request.url.params["id"] == f"eq.{RECORD}"
            return httpx.Response(200, json=[{"file_path": f"{USER}/{RECORD}/notes.pdf", "file_name": "notes.pdf"}])
        assert request.url.path == f"/storage/v1/object/sign/course-resources/{USER}/{RECORD}/notes.pdf"
        assert json.loads(request.content) == {"expiresIn": 60}
        return httpx.Response(200, json={"signedURL": "/object/sign/course-resources/test?token=simulated"})
    with client_for(handler) as client:
        result = client.post(f"/api/v1/resources/{RECORD}/download", headers=HEADERS)
        assert result.status_code == 200
        assert result.json()["expires_in"] == 60
        assert result.json()["url"].startswith("https://cloud.example.test/storage/v1/object/sign/")


def test_hidden_division_resource_never_reaches_storage():
    def handler(request):
        assert request.url.path == "/rest/v1/course_resources"
        return httpx.Response(200, json=[])
    with client_for(handler) as client:
        assert client.post(f"/api/v1/resources/{RECORD}/download", headers=HEADERS).status_code == 404


def test_last_admin_database_protection_is_not_bypassed():
    def handler(request):
        assert request.url.path == "/rest/v1/rpc/manage_staff_role"
        assert json.loads(request.content) == {"target_user": USER, "target_role": "student"}
        return httpx.Response(400, json={"message": "The last admin cannot be removed"})
    with client_for(handler) as client:
        assert client.put("/api/v1/admin/staff-role", headers=HEADERS, json={"target_user": USER, "target_role": "student"}).status_code == 400


def test_resource_upload_assigns_owner_division_and_safe_path():
    path = None
    def handler(request):
        nonlocal path
        if request.url.path.startswith("/storage/v1/object/course-resources/"):
            assert request.content == b"example notes"
            assert request.headers["content-type"] == "text/plain"
            path = request.url.path.split("/course-resources/", 1)[1]
            assert path.startswith(USER + "/")
            assert path.endswith("/unsafe_notes.txt")
            return httpx.Response(200, json={"Key": path})
        body = json.loads(request.content)
        assert body["faculty_id"] == USER
        assert body["division"] == "C"
        assert body["file_path"] == path
        assert body["file_size"] == 13
        return httpx.Response(201, json=[body])
    with client_for(handler) as client:
        response = client.post("/api/v1/faculty/resources", headers={**HEADERS, "Content-Type": "text/plain"},
                               params={"title": "Cloud notes", "subject": "Cloud", "division": "C", "filename": "unsafe notes.txt"}, content=b"example notes")
        assert response.status_code == 201
        assert response.json()["division"] == "C"


def test_failed_resource_metadata_removes_unpublished_upload():
    paths = []
    def handler(request):
        paths.append(request.url.path)
        if request.url.path == "/rest/v1/course_resources":
            return httpx.Response(400, json={"message": "Rejected metadata"})
        if request.method == "DELETE":
            assert json.loads(request.content)["prefixes"][0].startswith(USER + "/")
        return httpx.Response(200, json={})
    with client_for(handler) as client:
        response = client.post("/api/v1/faculty/resources", headers=HEADERS, params={"title": "Notes", "subject": "Cloud", "filename": "notes.txt"}, content=b"notes")
        assert response.status_code == 400
        assert paths[-1] == "/storage/v1/object/course-resources"


def test_empty_upload_is_rejected_before_storage():
    with client_for(lambda request: pytest.fail("Empty upload reached storage")) as client:
        assert client.post("/api/v1/faculty/resources", headers=HEADERS, params={"title": "Notes", "subject": "Cloud", "filename": "notes.txt"}, content=b"").status_code == 422


def test_resource_delete_reports_storage_cleanup_failure():
    def handler(request):
        if request.url.path == "/rest/v1/course_resources":
            assert request.method == "DELETE"
            assert request.url.params["faculty_id"] == f"eq.{USER}"
            return httpx.Response(200, json=[{"id": RECORD, "file_path": f"{USER}/{RECORD}/notes.pdf"}])
        return httpx.Response(500, json={"message": "Storage unavailable"})
    with client_for(handler) as client:
        response = client.delete(f"/api/v1/faculty/resources/{RECORD}", headers=HEADERS)
        assert response.json() == {"removed": True, "storage_cleaned": False}


def test_resource_metadata_cannot_change_file_owner_or_storage_path():
    with client_for(lambda request: pytest.fail("Invalid resource edit reached Cloud")) as client:
        response = client.put(f"/api/v1/faculty/resources/{RECORD}", headers=HEADERS,
                              json={"title": "Notes", "subject": "Cloud", "faculty_id": RECORD, "file_path": "other/notes.pdf"})
        assert response.status_code == 422