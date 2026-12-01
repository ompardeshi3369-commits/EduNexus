"""Opt-in MongoDB staging; existing ERP data remains untouched."""
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import json
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, field_validator
from pymongo import AsyncMongoClient
from pymongo.errors import PyMongoError

from .auth import Caller, authenticated_caller
from .config import Settings

router = APIRouter(prefix="/api/v1/mongo", tags=["MongoDB staging"])


@asynccontextmanager
async def mongo_connection(settings: Settings):
    if not settings.mongodb_uri:
        yield None
        return
    client = None
    db = None
    try:
        kwargs = {}
        if settings.mongodb_uri.startswith("mongodb+srv://"):
            kwargs["tls"] = True
        client = AsyncMongoClient(settings.mongodb_uri, serverSelectionTimeoutMS=5000,
                                  connectTimeoutMS=5000, socketTimeoutMS=10000,
                                  maxPoolSize=20, appname="edunexus-fastapi", **kwargs)
        await client.admin.command("ping")
        db = client[settings.mongodb_database]
    except Exception as exc:
        print(f"[MongoDB] Notice: Could not connect to MongoDB Atlas ({type(exc).__name__}). MongoDB staging routes will return 503 until connection is restored.")
        db = None
    try:
        yield db
    finally:
        if client is not None:
            await client.close()



class DetailsInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    data: dict

    @field_validator("data")
    @classmethod
    def safe_data(cls, value):
        def inspect(item, depth=0):
            if depth > 20:
                raise ValueError("Details are too deeply nested.")
            if isinstance(item, dict):
                for key, child in item.items():
                    if not isinstance(key, str) or key.startswith("$") or "." in key or "\x00" in key:
                        raise ValueError("Invalid details field.")
                    inspect(child, depth + 1)
            elif isinstance(item, list):
                for child in item:
                    inspect(child, depth + 1)
        inspect(value)
        try:
            encoded = json.dumps(value, allow_nan=False).encode()
        except (TypeError, ValueError):
            raise ValueError("Details must be valid JSON.") from None
        if len(encoded) > 128 * 1024:
            raise ValueError("Details exceed the staging API size limit.")
        return value


def get_db(request: Request):
    database = getattr(request.app.state, "mongo", None)
    if database is None:
        raise HTTPException(503, "MongoDB is not configured. Existing college records are unchanged.")
    return database


def details_collection(request: Request):
    return get_db(request)["profile_details"]


def serialize_doc(doc: dict | None) -> dict | None:
    if not doc:
        return doc
    out = {}
    for k, v in doc.items():
        if k == "_id":
            out["id"] = str(v)
        elif isinstance(v, datetime):
            out[k] = v.isoformat()
        elif isinstance(v, list):
            out[k] = [serialize_doc(item) if isinstance(item, dict) else item for item in v]
        elif isinstance(v, dict):
            out[k] = serialize_doc(v)
        else:
            out[k] = v
    return out


# =========================================================================
# 1. PROFILES (MongoDB)
# =========================================================================

class MongoProfileUpdate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    full_name: str | None = None
    email: str | None = None
    roll_no: str | None = None
    phone: str | None = None
    bio: str | None = None
    department: str | None = None
    program: str | None = None
    division: str | None = None
    data: dict | None = None


@router.get("/profile")
async def get_my_mongo_profile(request: Request, caller: Annotated[Caller, Depends(authenticated_caller)]):
    """Retrieve user's MongoDB profile document."""
    db = get_db(request)
    try:
        doc = await db.profiles.find_one({"_id": str(caller.user_id)})
    except PyMongoError:
        raise HTTPException(503, "MongoDB is temporarily unavailable.") from None
    return serialize_doc(doc) or {"id": str(caller.user_id), "message": "No profile created yet in MongoDB"}


@router.put("/profile")
async def update_my_mongo_profile(
    body: MongoProfileUpdate,
    request: Request,
    caller: Annotated[Caller, Depends(authenticated_caller)],
):
    """Create or update user's profile in MongoDB."""
    db = get_db(request)
    payload = {k: v for k, v in body.model_dump().items() if v is not None}
    payload["updated_at"] = datetime.now(timezone.utc)
    try:
        await db.profiles.update_one(
            {"_id": str(caller.user_id)},
            {"$set": payload},
            upsert=True,
        )
        if body.data:
            await db.profile_details.update_one(
                {"_id": str(caller.user_id)},
                {"$set": {"data": body.data, "updated_at": datetime.now(timezone.utc)}},
                upsert=True,
            )
        doc = await db.profiles.find_one({"_id": str(caller.user_id)})
    except PyMongoError:
        raise HTTPException(503, "MongoDB write failed.") from None
    return serialize_doc(doc)


# =========================================================================
# 2. NOTICES (MongoDB)
# =========================================================================

class MongoNoticeInput(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: str
    body: str
    audience: str = "ALL"
    priority: str = "normal"


@router.get("/notices")
async def list_mongo_notices(
    request: Request,
    caller: Annotated[Caller, Depends(authenticated_caller)],
    audience: str | None = None,
):
    """List notices from MongoDB sorted by newest first."""
    db = get_db(request)
    query: dict = {}
    if audience:
        query["$or"] = [{"audience": "ALL"}, {"audience": audience}]
    try:
        cursor = db.notices.find(query).sort("created_at", -1).limit(50)
        docs = await cursor.to_list(length=50)
    except PyMongoError:
        raise HTTPException(503, "Could not fetch notices from MongoDB.") from None
    return [serialize_doc(doc) for doc in docs]


@router.post("/notices")
async def create_mongo_notice(
    body: MongoNoticeInput,
    request: Request,
    caller: Annotated[Caller, Depends(authenticated_caller)],
):
    """Create a new notice in MongoDB."""
    db = get_db(request)
    new_notice = {
        "title": body.title,
        "body": body.body,
        "author_id": str(caller.user_id),
        "author_name": "Faculty / Admin",
        "audience": body.audience,
        "priority": body.priority,
        "created_at": datetime.now(timezone.utc),
    }
    try:
        result = await db.notices.insert_one(new_notice)
        new_notice["_id"] = result.inserted_id
    except PyMongoError:
        raise HTTPException(503, "Failed to insert notice into MongoDB.") from None
    return serialize_doc(new_notice)


# =========================================================================
# 3. ASSIGNMENTS (MongoDB)
# =========================================================================

class MongoAssignmentInput(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: str
    subject: str
    code: str = ""
    due_date: str
    note: str = ""
    division: str = "ALL"


class MongoSubmissionInput(BaseModel):
    model_config = ConfigDict(extra="ignore")
    student_name: str = ""
    file_name: str = ""
    content: str = ""


@router.get("/assignments")
async def list_mongo_assignments(
    request: Request,
    caller: Annotated[Caller, Depends(authenticated_caller)],
):
    """List assignments from MongoDB."""
    db = get_db(request)
    try:
        cursor = db.assignments.find({}).sort("created_at", -1).limit(50)
        docs = await cursor.to_list(length=50)
    except PyMongoError:
        raise HTTPException(503, "Could not fetch assignments from MongoDB.") from None
    return [serialize_doc(doc) for doc in docs]


@router.post("/assignments")
async def create_mongo_assignment(
    body: MongoAssignmentInput,
    request: Request,
    caller: Annotated[Caller, Depends(authenticated_caller)],
):
    """Create a new assignment in MongoDB."""
    db = get_db(request)
    doc = {
        **body.model_dump(),
        "author_id": str(caller.user_id),
        "submissions": [],
        "created_at": datetime.now(timezone.utc),
    }
    try:
        result = await db.assignments.insert_one(doc)
        doc["_id"] = result.inserted_id
    except PyMongoError:
        raise HTTPException(503, "Failed to create assignment in MongoDB.") from None
    return serialize_doc(doc)


# =========================================================================
# 4. ATTENDANCE (MongoDB)
# =========================================================================

class MongoAttendanceSessionInput(BaseModel):
    model_config = ConfigDict(extra="ignore")
    subject: str
    class_title: str
    session_date: str
    slots: list[str]
    roster: list[dict]


@router.get("/attendance/sessions")
async def list_mongo_attendance_sessions(
    request: Request,
    caller: Annotated[Caller, Depends(authenticated_caller)],
):
    """List attendance sessions from MongoDB."""
    db = get_db(request)
    try:
        cursor = db.attendance.find({}).sort("session_date", -1).limit(50)
        docs = await cursor.to_list(length=50)
    except PyMongoError:
        raise HTTPException(503, "Could not fetch attendance from MongoDB.") from None
    return [serialize_doc(doc) for doc in docs]


@router.post("/attendance/sessions")
async def save_mongo_attendance_session(
    body: MongoAttendanceSessionInput,
    request: Request,
    caller: Annotated[Caller, Depends(authenticated_caller)],
):
    """Save an attendance session with roster to MongoDB."""
    db = get_db(request)
    present_count = sum(1 for s in body.roster if s.get("present"))
    doc = {
        **body.model_dump(),
        "faculty_id": str(caller.user_id),
        "total_students": len(body.roster),
        "present_count": present_count,
        "created_at": datetime.now(timezone.utc),
    }
    try:
        result = await db.attendance.insert_one(doc)
        doc["_id"] = result.inserted_id
    except PyMongoError:
        raise HTTPException(503, "Failed to record attendance session in MongoDB.") from None
    return serialize_doc(doc)


@router.get("/me/details")
async def get_details(request: Request, caller: Annotated[Caller, Depends(authenticated_caller)]):
    collection = details_collection(request)
    try:
        document = await collection.find_one({"_id": str(caller.user_id)}, {"data": 1})
    except PyMongoError:
        raise HTTPException(503, "MongoDB is temporarily unavailable.") from None
    # _id is the verified auth UUID, providing uniqueness without a second index.
    return {"data": document.get("data", {}) if document else {}}


@router.put("/me/details")
async def put_details(body: DetailsInput, request: Request, caller: Annotated[Caller, Depends(authenticated_caller)]):
    collection = details_collection(request)
    try:
        await collection.update_one(
            {"_id": str(caller.user_id)},
            {"$set": {"data": body.data, "updated_at": datetime.now(timezone.utc)}},
            upsert=True,
        )
    except PyMongoError:
        raise HTTPException(503, "MongoDB is temporarily unavailable.") from None
    # These details never grant roles or change the official attendance identity.
    return {"data": body.data}


# =========================================================================
# 5. TEST MARKS (MongoDB)
# =========================================================================

class MongoMarkRow(BaseModel):
    model_config = ConfigDict(extra="ignore")
    roll_no: str
    student_name: str = ""
    marks: float | None = None


class MongoTestMarksInput(BaseModel):
    model_config = ConfigDict(extra="ignore")
    division: str
    subject: str
    test_name: str
    max_marks: float
    marks: list[MongoMarkRow]


@router.post("/marks")
async def save_mongo_marks(
    body: MongoTestMarksInput,
    request: Request,
    caller: Annotated[Caller, Depends(authenticated_caller)],
):
    """Save test marks for a division into MongoDB Atlas."""
    db = get_db(request)
    doc = {
        "faculty_id": str(caller.user_id),
        "division": body.division,
        "subject": body.subject,
        "test_name": body.test_name,
        "max_marks": body.max_marks,
        "marks": [m.model_dump() for m in body.marks],
        "updated_at": datetime.now(timezone.utc),
    }
    try:
        await db.test_marks.update_one(
            {
                "faculty_id": str(caller.user_id),
                "division": body.division,
                "subject": body.subject,
                "test_name": body.test_name,
            },
            {"$set": doc},
            upsert=True,
        )
    except PyMongoError:
        raise HTTPException(503, "Failed to save marks into MongoDB.") from None
    return {"status": "ok", "message": f"Saved marks for {len(body.marks)} students in MongoDB"}


@router.get("/marks")
async def get_mongo_marks(
    request: Request,
    caller: Annotated[Caller, Depends(authenticated_caller)],
    division: str | None = None,
    subject: str | None = None,
    test_name: str | None = None,
):
    """Retrieve test marks from MongoDB Atlas."""
    db = get_db(request)
    query: dict = {}
    if division:
        query["division"] = division
    if subject:
        query["subject"] = subject
    if test_name:
        query["test_name"] = test_name
    try:
        cursor = db.test_marks.find(query).sort("updated_at", -1).limit(50)
        docs = await cursor.to_list(length=50)
    except PyMongoError:
        raise HTTPException(503, "Could not fetch marks from MongoDB.") from None
    return [serialize_doc(doc) for doc in docs]
