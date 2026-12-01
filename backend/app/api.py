"""ERP API routes. Every database call runs with the validated caller's token."""
from datetime import datetime, timezone
import re
from typing import Annotated
from urllib.parse import quote
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, Request

from .auth import Caller, authenticated_caller, require_role
from .cloud import cloud_request, json_result, rows
from .models import AttendanceSave, CourseInput, Invitation, PlanInput, ProfileDetails, ProfileUpdate, ResourceInput, RollChange, StaffRole

router = APIRouter(prefix="/api/v1")
Current = Annotated[Caller, Depends(authenticated_caller)]
PageSize = Annotated[int, Query(ge=1, le=500)]
Offset = Annotated[int, Query(ge=0)]


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


def owner(caller: Caller) -> dict[str, str]:
    return {"faculty_id": f"eq.{caller.user_id}"}


def one(records: list[dict]) -> dict:
    if not records:
        raise HTTPException(404, "Record not found.")
    return records[0]


async def rpc(request: Request, caller: Caller, name: str, body: dict):
    return json_result(await cloud_request(request, caller.token, "POST", f"/rest/v1/rpc/{name}", body=body))


@router.get("/me/roles")
async def own_roles(request: Request, caller: Current):
    return await rows(request, caller.token, "user_roles", {"select": "role", "user_id": f"eq.{caller.user_id}"})


@router.patch("/me/profile")
async def update_profile(body: ProfileUpdate, request: Request, caller: Current):
    return one(await rows(request, caller.token, "profiles", {"id": f"eq.{caller.user_id}"}, "PATCH",
                          {**body.model_dump(exclude_unset=True), "updated_at": now()}, "return=representation"))


@router.get("/me/details")
async def profile_details(request: Request, caller: Current):
    result = await rows(request, caller.token, "profile_details", {"select": "data", "user_id": f"eq.{caller.user_id}", "limit": "1"})
    return result[0] if result else {"data": {}}


@router.put("/me/details")
async def save_profile_details(body: ProfileDetails, request: Request, caller: Current):
    return one(await rows(request, caller.token, "profile_details", {"on_conflict": "user_id"}, "POST",
                          {"user_id": str(caller.user_id), "data": body.data, "updated_at": now()},
                          "resolution=merge-duplicates,return=representation"))


@router.get("/student/attendance")
async def student_attendance(request: Request, caller: Current, limit: PageSize = 500, offset: Offset = 0):
    await require_role(request, caller, "student")
    # Existing RLS links the official locked roll number. No second percentage
    # calculation here: the unchanged frontend remains the single calculator.
    return await rows(request, caller.token, "student_attendance_records", {
        "select": "session_id,faculty_id,subject,class_title,faculty_name,session_date,slots,present",
        "order": "session_date.desc,session_id.asc,faculty_id.asc", "limit": str(limit), "offset": str(offset),
    })


@router.get("/faculty/attendance")
async def attendance_workspace(request: Request, caller: Current):
    await require_role(request, caller, "faculty")
    return one(await rows(request, caller.token, "faculty_attendance_workspaces", {**owner(caller), "select": "data,version", "limit": "1"}))


@router.put("/faculty/attendance")
async def save_attendance(body: AttendanceSave, request: Request, caller: Current):
    await require_role(request, caller, "faculty")
    old = one(await rows(request, caller.token, "faculty_attendance_workspaces", {**owner(caller), "select": "data,version", "limit": "1"}))
    if old["version"] != body.version:
        raise HTTPException(409, "Attendance changed elsewhere. Reload before saving.")
    previous_ids = {record["id"] for record in old.get("data", {}).get("sessions", [])}
    class_ids = {record.id for record in body.data.classes}
    for session in body.data.sessions:
        if session.id not in previous_ids and (not session.subject or session.classId not in class_ids):
            raise HTTPException(422, "New attendance needs a subject and an existing class.")
    records = await rows(request, caller.token, "faculty_attendance_workspaces",
                         {**owner(caller), "version": f"eq.{body.version}", "select": "data,version"}, "PATCH",
                         {"data": body.data.model_dump(mode="json", exclude_unset=True), "version": body.version + 1, "updated_at": now()},
                         "return=representation")
    if not records:
        raise HTTPException(409, "Attendance changed elsewhere. Reload before saving.")
    # The existing database trigger updates student attendance atomically.
    return records[0]


@router.get("/faculty/courses")
async def courses(request: Request, caller: Current, limit: PageSize = 100, offset: Offset = 0):
    await require_role(request, caller, "faculty")
    return await rows(request, caller.token, "faculty_courses", {**owner(caller), "order": "created_at.asc,id.asc", "limit": str(limit), "offset": str(offset)})


@router.post("/faculty/courses", status_code=201)
async def create_course(body: CourseInput, request: Request, caller: Current):
    await require_role(request, caller, "faculty")
    return one(await rows(request, caller.token, "faculty_courses", {}, "POST",
                          {**body.model_dump(), "faculty_id": str(caller.user_id)}, "return=representation"))


@router.put("/faculty/courses/{course_id}")
async def update_course(course_id: UUID, body: CourseInput, request: Request, caller: Current):
    await require_role(request, caller, "faculty")
    return one(await rows(request, caller.token, "faculty_courses", {**owner(caller), "id": f"eq.{course_id}"}, "PATCH", body.model_dump(), "return=representation"))


@router.delete("/faculty/courses/{course_id}")
async def delete_course(course_id: UUID, request: Request, caller: Current):
    await require_role(request, caller, "faculty")
    return one(await rows(request, caller.token, "faculty_courses", {**owner(caller), "id": f"eq.{course_id}"}, "DELETE", prefer="return=representation"))


@router.get("/faculty/plans")
async def plans(request: Request, caller: Current, limit: PageSize = 500, offset: Offset = 0):
    await require_role(request, caller, "faculty")
    return await rows(request, caller.token, "course_plan_sessions", {**owner(caller), "order": "plan_date.asc,id.asc", "limit": str(limit), "offset": str(offset)})


@router.post("/faculty/plans", status_code=201)
async def create_plan(body: PlanInput, request: Request, caller: Current):
    await require_role(request, caller, "faculty")
    return one(await rows(request, caller.token, "course_plan_sessions", {}, "POST",
                          {**body.model_dump(mode="json"), "faculty_id": str(caller.user_id)}, "return=representation"))


@router.put("/faculty/plans/{plan_id}")
async def update_plan(plan_id: UUID, body: PlanInput, request: Request, caller: Current):
    await require_role(request, caller, "faculty")
    return one(await rows(request, caller.token, "course_plan_sessions", {**owner(caller), "id": f"eq.{plan_id}"}, "PATCH",
                          {**body.model_dump(mode="json"), "updated_at": now()}, "return=representation"))


@router.delete("/faculty/plans/{plan_id}")
async def delete_plan(plan_id: UUID, request: Request, caller: Current):
    await require_role(request, caller, "faculty")
    return one(await rows(request, caller.token, "course_plan_sessions", {**owner(caller), "id": f"eq.{plan_id}"}, "DELETE", prefer="return=representation"))


@router.get("/resources")
async def resources(request: Request, caller: Current, limit: PageSize = 100, offset: Offset = 0):
    # Both metadata and storage policies independently check role and division.
    return await rows(request, caller.token, "course_resources", {"order": "created_at.desc,id.asc", "limit": str(limit), "offset": str(offset)})


@router.post("/resources/{resource_id}/download")
async def download(resource_id: UUID, request: Request, caller: Current):
    resource = one(await rows(request, caller.token, "course_resources", {"id": f"eq.{resource_id}", "select": "file_path,file_name", "limit": "1"}))
    path = quote(resource["file_path"], safe="/")
    result = json_result(await cloud_request(request, caller.token, "POST", f"/storage/v1/object/sign/course-resources/{path}", body={"expiresIn": 60}))
    signed = result.get("signedURL") if isinstance(result, dict) else None
    if not isinstance(signed, str) or not signed.startswith("/object/sign/"):
        raise HTTPException(503, "Could not create a file download.")
    return {"url": f"{str(request.app.state.cloud.base_url).rstrip('/')}/storage/v1{signed}", "file_name": resource["file_name"], "expires_in": 60}


@router.post("/faculty/resources", status_code=201)
async def upload_resource(
    request: Request, caller: Current,
    title: Annotated[str, Query(min_length=1, max_length=160)],
    subject: Annotated[str, Query(min_length=1, max_length=160)],
    filename: Annotated[str, Query(min_length=1, max_length=255)],
    division: Annotated[str, Query(pattern="^(ALL|A|B|C|D)$")] = "ALL",
    description: Annotated[str, Query(max_length=2000)] = "",
):
    await require_role(request, caller, "faculty")
    from pydantic import ValidationError
    try:
        metadata = ResourceInput(title=title, subject=subject, description=description, division=division)
    except ValidationError:
        raise HTTPException(422, "Enter valid resource details.") from None
    # Raw binary body, not multipart. Bound memory before uploading; the Cloud
    # bucket's own size restrictions still apply independently.
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > 50 * 1024 * 1024:
            raise HTTPException(413, "Python uploads support files up to 50 MiB.")
        data.extend(chunk)
    if not data:
        raise HTTPException(422, "Choose a non-empty file.")
    resource_id = uuid4()
    safe_name = re.sub(r"[^A-Za-z0-9._-]", "_", filename)[:180].lstrip(".") or "file"
    path = f"{caller.user_id}/{resource_id}/{safe_name}"
    mime = request.headers.get("content-type", "application/octet-stream")
    if not re.fullmatch(r"[\w.+-]+/[\w.+-]+", mime):
        mime = "application/octet-stream"
    await cloud_request(request, caller.token, "POST", f"/storage/v1/object/course-resources/{quote(path, safe='/')}",
                        content=bytes(data), content_type=mime)
    try:
        return one(await rows(request, caller.token, "course_resources", {}, "POST", {
            **metadata.model_dump(), "id": str(resource_id), "faculty_id": str(caller.user_id),
            "file_path": path, "file_name": filename, "mime_type": mime, "file_size": len(data),
        }, "return=representation"))
    except HTTPException as error:
        try:
            await cloud_request(request, caller.token, "DELETE", "/storage/v1/object/course-resources", body={"prefixes": [path]})
        except HTTPException:
            raise HTTPException(503, "Sharing failed and the uploaded file could not be cleaned up.") from None
        raise error


@router.put("/faculty/resources/{resource_id}")
async def edit_resource(resource_id: UUID, body: ResourceInput, request: Request, caller: Current):
    await require_role(request, caller, "faculty")
    return one(await rows(request, caller.token, "course_resources", {**owner(caller), "id": f"eq.{resource_id}"}, "PATCH",
                          body.model_dump(), "return=representation"))


@router.delete("/faculty/resources/{resource_id}")
async def remove_resource(resource_id: UUID, request: Request, caller: Current):
    await require_role(request, caller, "faculty")
    resource = one(await rows(request, caller.token, "course_resources", {**owner(caller), "id": f"eq.{resource_id}"}, "DELETE", prefer="return=representation"))
    cleaned = True
    try:
        await cloud_request(request, caller.token, "DELETE", "/storage/v1/object/course-resources", body={"prefixes": [resource["file_path"]]})
    except HTTPException:
        cleaned = False
    return {"removed": True, "storage_cleaned": cleaned}


@router.post("/staff/student-roll")
async def change_roll(body: RollChange, request: Request, caller: Current):
    await require_role(request, caller, "faculty", "admin")
    await rpc(request, caller, "staff_set_student_roll_no", body.model_dump())
    return {"saved": True}


@router.get("/admin/invitations")
async def invitations(request: Request, caller: Current, limit: PageSize = 100, offset: Offset = 0):
    await require_role(request, caller, "admin")
    return await rows(request, caller.token, "staff_invitations", {"select": "id,email,role,expires_at,used_at,revoked_at,created_at", "order": "created_at.desc,id.asc", "limit": str(limit), "offset": str(offset)})


@router.post("/admin/invitations", status_code=201)
async def create_invitation(body: Invitation, request: Request, caller: Current):
    await require_role(request, caller, "admin")
    return {"id": await rpc(request, caller, "create_staff_invitation", body.model_dump())}


@router.delete("/admin/invitations/{invitation_id}")
async def revoke_invitation(invitation_id: UUID, request: Request, caller: Current):
    await require_role(request, caller, "admin")
    await rpc(request, caller, "revoke_staff_invitation", {"invitation_id": str(invitation_id)})
    return {"revoked": True}


@router.put("/admin/staff-role")
async def staff_role(body: StaffRole, request: Request, caller: Current):
    await require_role(request, caller, "admin")
    await rpc(request, caller, "manage_staff_role", body.model_dump(mode="json"))
    return {"saved": True}