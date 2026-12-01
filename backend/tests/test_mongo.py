from unittest.mock import AsyncMock

import httpx
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from pymongo.errors import ConnectionFailure

from app.config import Settings
from app.main import create_app
from app.mongo import DetailsInput

USER = "00000000-0000-4000-8000-000000000001"
SETTINGS = Settings("https://cloud.example.test", "sb_publishable_test", ("https://campus.example.test",))
HEADERS = {"Authorization": "Bearer simulated-token"}


def client_for(valid=True):
    def handler(request):
        assert request.url.path == "/auth/v1/user"
        assert request.headers["authorization"] == HEADERS["Authorization"]
        return httpx.Response(200 if valid else 401, json={"id": USER})
    return TestClient(create_app(SETTINGS, httpx.MockTransport(handler)))


def test_mongo_is_opt_in_and_existing_health_still_works():
    with client_for() as client:
        assert client.get("/healthz").status_code == 200
        response = client.get("/api/v1/mongo/me/details", headers=HEADERS)
        assert response.status_code == 503
        assert response.headers["cache-control"] == "no-store"


@pytest.mark.parametrize("valid,headers", [(False, HEADERS), (True, {})])
def test_mongo_requires_existing_valid_auth(valid, headers):
    with client_for(valid) as client:
        assert client.get("/api/v1/mongo/me/details", headers=headers).status_code == 401


def test_read_uses_verified_user_id_only():
    collection = AsyncMock()
    collection.find_one.return_value = {"_id": USER, "data": {"city": "Pune"}}
    with client_for() as client:
        client.app.state.mongo = {"profile_details": collection}
        result = client.get("/api/v1/mongo/me/details", headers=HEADERS)
        assert result.json() == {"data": {"city": "Pune"}}
    collection.find_one.assert_awaited_once_with({"_id": USER}, {"data": 1})


def test_write_cannot_choose_owner_or_grant_privileges():
    collection = AsyncMock()
    with client_for() as client:
        client.app.state.mongo = {"profile_details": collection}
        assert client.put("/api/v1/mongo/me/details", headers=HEADERS, json={"data": {"city": "Pune"}, "user_id": "other"}).status_code == 422
        result = client.put("/api/v1/mongo/me/details", headers=HEADERS, json={"data": {"role": "admin"}})
        assert result.status_code == 200
    args = collection.update_one.await_args
    assert args.args[0] == {"_id": USER}
    assert set(args.args[1]["$set"]) == {"data", "updated_at"}
    assert args.kwargs == {"upsert": True}
    # Editable details, including a field named role, never write protected roles.
    assert collection.update_one.await_count == 1


@pytest.mark.parametrize("data", [{"$set": {}}, {"nested": {"a.b": "bad"}}, {"x": "a" * (129 * 1024)}])
def test_untrusted_details_cannot_contain_mongo_operators_or_oversized_data(data):
    with pytest.raises(ValidationError):
        DetailsInput(data=data)


def test_driver_failure_never_exposes_connection_details():
    collection = AsyncMock()
    collection.find_one.side_effect = ConnectionFailure("simulated private connection detail")
    with client_for() as client:
        client.app.state.mongo = {"profile_details": collection}
        result = client.get("/api/v1/mongo/me/details", headers=HEADERS)
        assert result.status_code == 503
        assert "simulated private" not in result.text


def test_configuration_does_not_print_connection_uri():
    settings = Settings(SETTINGS.cloud_url, SETTINGS.publishable_key, SETTINGS.allowed_origins,
                        mongodb_uri="mongodb+srv://simulated.example.test")
    assert "mongodb+srv" not in repr(settings)


def test_non_atlas_configuration_rejected():
    with pytest.raises(ValueError):
        Settings(SETTINGS.cloud_url, SETTINGS.publishable_key, SETTINGS.allowed_origins, mongodb_uri="http://invalid.example.test")