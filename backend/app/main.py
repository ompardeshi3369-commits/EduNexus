from contextlib import asynccontextmanager
from typing import Annotated
from uuid import UUID

import httpx
from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ValidationError

from .config import Settings
from .auth import Caller, authenticated_caller, cloud_get, unavailable
from .api import router
from .mongo import mongo_connection, router as mongo_router


class Profile(BaseModel):
    id: UUID
    full_name: str
    email: str
    department: str | None = None
    program: str | None = None
    division: str | None = None
    roll_no: str | None = None


class Account(BaseModel):
    user_id: UUID
    profile: Profile | None


def create_app(settings: Settings | None = None, transport: httpx.AsyncBaseTransport | None = None) -> FastAPI:
    config = settings or Settings.from_env()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        async with httpx.AsyncClient(
            base_url=config.cloud_url,
            headers={"apikey": config.publishable_key},
            timeout=10.0,
            follow_redirects=False,
            transport=transport,
        ) as client:
            app.state.cloud = client
            async with mongo_connection(config) as database:
                app.state.mongo = database
                yield

    # Config is validated before serving. No connection values enter responses.
    app = FastAPI(title="EduNexus Python API", version="0.2.0", lifespan=lifespan)
    app.include_router(router)
    app.include_router(mongo_router)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(config.allowed_origins),
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
        allow_credentials=False,
    )

    @app.middleware("http")
    async def private_responses(request: Request, call_next):
        response = await call_next(request)
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.get("/healthz")
    async def health() -> dict[str, str]:
        # Liveness only, not proof of database connectivity.
        return {"status": "ok"}

    @app.get("/api/v1/me", response_model=Account)
    async def me(
        request: Request,
        response: Response,
        caller: Annotated[Caller, Depends(authenticated_caller)],
    ) -> Account:
        result = await cloud_get(
            request,
            "/rest/v1/profiles",
            caller.token,
            {
                "select": "id,full_name,email,department,program,division,roll_no",
                "id": f"eq.{caller.user_id}",
                "limit": "1",
            },
        )
        if result.status_code in (401, 403):
            raise HTTPException(status_code=401, detail="Unable to authenticate. Please sign in again.")
        if result.status_code != 200:
            raise unavailable()
        try:
            rows = result.json()
            if not isinstance(rows, list):
                raise ValueError("Unexpected account response")
            profile = Profile.model_validate(rows[0]) if rows else None
            if profile is not None and profile.id != caller.user_id:
                raise ValueError("Unexpected account response")
        except (ValueError, TypeError, ValidationError):
            raise unavailable() from None
        response.headers["Cache-Control"] = "no-store"
        return Account(user_id=caller.user_id, profile=profile)

    return app