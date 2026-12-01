from typing import Annotated
from uuid import UUID

import httpx
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from .cloud import cloud_request, json_result

bearer = HTTPBearer(auto_error=False)


class Caller(BaseModel):
    user_id: UUID
    token: str


def unavailable() -> HTTPException:
    return HTTPException(status_code=503, detail="Account service is temporarily unavailable.")


async def cloud_get(request: Request, path: str, token: str, params: dict[str, str] | None = None) -> httpx.Response:
    try:
        return await request.app.state.cloud.get(path, params=params, headers={"Authorization": f"Bearer {token}"})
    except httpx.RequestError:
        raise unavailable() from None


async def authenticated_caller(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> Caller:
    invalid = HTTPException(401, "Unable to authenticate. Please sign in again.", headers={"WWW-Authenticate": "Bearer"})
    if credentials is None:
        raise invalid
    result = await cloud_get(request, "/auth/v1/user", credentials.credentials)
    if result.status_code in (401, 403):
        raise invalid
    if result.status_code != 200:
        raise unavailable()
    try:
        user_id = UUID(result.json()["id"])
    except (ValueError, KeyError, TypeError):
        raise unavailable() from None
    return Caller(user_id=user_id, token=credentials.credentials)


async def require_role(request: Request, caller: Caller, *roles: str) -> None:
    for role in roles:
        result = await cloud_request(request, caller.token, "POST", "/rest/v1/rpc/has_role",
                                     body={"_user_id": str(caller.user_id), "_role": role})
        if json_result(result) is True:
            return
    raise HTTPException(403, "You do not have access to this action.")