import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


USER_ID = "00000000-0000-4000-8000-000000000001"
OTHER_ID = "00000000-0000-4000-8000-000000000002"
SETTINGS = Settings("https://cloud.example.test", "sb_publishable_test", ("https://campus.example.test",))
# Deliberately fake: never a real credential.
HEADERS = {"Authorization": "Bearer simulated-access-token"}


def client_for(handler):
    return TestClient(create_app(SETTINGS, httpx.MockTransport(handler)))


def test_health_is_public_and_does_not_query_cloud():
    def unexpected(request):
        raise AssertionError("Health must not read account data")
    with client_for(unexpected) as client:
        assert client.get("/healthz").json() == {"status": "ok"}


def test_missing_token_cannot_read_profile():
    with client_for(lambda request: pytest.fail("Unauthenticated request reached Cloud")) as client:
        response = client.get("/api/v1/me")
        assert response.status_code == 401
        assert response.headers["cache-control"] == "no-store"


def test_invalid_token_is_generic_and_never_queries_profiles():
    def handler(request):
        assert request.url.path == "/auth/v1/user"
        return httpx.Response(401, json={"message": "private provider error"})
    with client_for(handler) as client:
        response = client.get("/api/v1/me", headers=HEADERS)
        assert response.status_code == 401
        assert response.json()["detail"] == "Unable to authenticate. Please sign in again."


def test_validated_caller_token_and_id_scope_profile_read():
    seen = []
    def handler(request):
        seen.append(request.url.path)
        assert request.headers["apikey"] == SETTINGS.publishable_key
        assert request.headers["authorization"] == HEADERS["Authorization"]
        if request.url.path == "/auth/v1/user":
            return httpx.Response(200, json={"id": USER_ID, "user_metadata": {"role": "admin"}})
        assert request.url.path == "/rest/v1/profiles"
        assert request.url.params["id"] == f"eq.{USER_ID}"
        assert request.url.params["limit"] == "1"
        return httpx.Response(200, json=[{"id": USER_ID, "full_name": "Test Student", "email": "student@example.test", "division": "C", "roll_no": "MC2628181"}])
    with client_for(handler) as client:
        response = client.get("/api/v1/me", headers=HEADERS)
        assert response.status_code == 200
        assert response.json()["user_id"] == USER_ID
        assert response.json()["profile"]["roll_no"] == "MC2628181"
        assert "role" not in response.json()
        assert response.headers["cache-control"] == "no-store"
    assert seen == ["/auth/v1/user", "/rest/v1/profiles"]


def test_wrong_user_profile_is_never_returned():
    def handler(request):
        if request.url.path == "/auth/v1/user":
            return httpx.Response(200, json={"id": USER_ID})
        return httpx.Response(200, json=[{"id": OTHER_ID, "full_name": "Other", "email": "other@example.test"}])
    with client_for(handler) as client:
        response = client.get("/api/v1/me", headers=HEADERS)
        assert response.status_code == 503
        assert OTHER_ID not in response.text


def test_missing_profile_returns_no_other_account():
    def handler(request):
        return httpx.Response(200, json={"id": USER_ID} if request.url.path == "/auth/v1/user" else [])
    with client_for(handler) as client:
        assert client.get("/api/v1/me", headers=HEADERS).json() == {"user_id": USER_ID, "profile": None}


@pytest.mark.parametrize("status", [429, 500])
def test_auth_provider_failure_does_not_expose_details(status):
    with client_for(lambda request: httpx.Response(status, json={"message": "private details"})) as client:
        response = client.get("/api/v1/me", headers=HEADERS)
        assert response.status_code == 503
        assert "private details" not in response.text


def test_timeout_returns_generic_service_error():
    def handler(request):
        raise httpx.ReadTimeout("private connection details", request=request)
    with client_for(handler) as client:
        assert client.get("/api/v1/me", headers=HEADERS).status_code == 503


def test_only_configured_frontend_origin_gets_cors_permission():
    with client_for(lambda request: httpx.Response(200)) as client:
        allowed = client.options("/api/v1/me", headers={"Origin": "https://campus.example.test", "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "Authorization"})
        denied = client.options("/api/v1/me", headers={"Origin": "https://untrusted.example.test", "Access-Control-Request-Method": "GET"})
        assert allowed.headers["access-control-allow-origin"] == "https://campus.example.test"
        assert denied.status_code == 400
        assert "access-control-allow-origin" not in denied.headers


def test_configuration_rejects_wildcard_origins():
    with pytest.raises(ValueError):
        Settings(SETTINGS.cloud_url, SETTINGS.publishable_key, ("*",))


def test_configuration_rejects_secret_keys():
    with pytest.raises(ValueError):
        Settings(SETTINGS.cloud_url, "sb_secret_not_a_real_key", SETTINGS.allowed_origins)


def test_configuration_rejects_legacy_jwt_keys_to_avoid_service_role_misconfiguration():
    with pytest.raises(ValueError):
        Settings(SETTINGS.cloud_url, "simulated.legacy.jwt", SETTINGS.allowed_origins)


@pytest.mark.parametrize("body", [{"id": "not-a-uuid"}, {}, []])
def test_malformed_identity_cannot_read_profiles(body):
    def handler(request):
        assert request.url.path == "/auth/v1/user"
        return httpx.Response(200, json=body)
    with client_for(handler) as client:
        assert client.get("/api/v1/me", headers=HEADERS).status_code == 503