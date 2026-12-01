"""Caller-scoped Cloud transport; no privileged key or shared user state."""
from typing import Any

import httpx
from fastapi import HTTPException, Request


async def cloud_request(request: Request, token: str, method: str, path: str,
                        params: dict[str, str] | None = None,
                        body: Any = None, prefer: str | None = None,
                        content: bytes | None = None, content_type: str | None = None) -> httpx.Response:
    headers = {"Authorization": f"Bearer {token}"}
    if prefer:
        headers["Prefer"] = prefer
    if content_type:
        headers["Content-Type"] = content_type
    try:
        result = await request.app.state.cloud.request(method, path, params=params, json=body, content=content, headers=headers)
    except httpx.RequestError:
        raise HTTPException(503, "Account service is temporarily unavailable.") from None
    if result.status_code in (401, 403):
        raise HTTPException(result.status_code, "Unable to complete this request with your current access.")
    if result.status_code == 409:
        raise HTTPException(409, "This change conflicts with existing records.")
    if result.status_code == 400:
        raise HTTPException(400, "The database rejected this change. Check the supplied details.")
    if result.status_code >= 300:
        raise HTTPException(503, "Account service is temporarily unavailable.")
    return result


def json_result(result: httpx.Response) -> Any:
    try:
        return result.json()
    except ValueError:
        raise HTTPException(503, "Account service is temporarily unavailable.") from None


async def rows(request: Request, token: str, table: str, params: dict[str, str],
               method: str = "GET", body: Any = None, prefer: str | None = None) -> list[dict]:
    result = json_result(await cloud_request(request, token, method, f"/rest/v1/{table}", params, body, prefer))
    if not isinstance(result, list) or any(not isinstance(row, dict) for row in result):
        raise HTTPException(503, "Account service is temporarily unavailable.")
    return result