from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class ProfileUpdate(Input):
    full_name: str = Field(min_length=1, max_length=200)
    department: str | None = Field(default=None, max_length=200)
    program: str | None = Field(default=None, max_length=200)
    division: Literal["A", "B", "C", "D"] | None = None
    # roll_no, email, role and id are deliberately not student-editable.


class ProfileDetails(Input):
    data: dict


class CourseInput(Input):
    subject: str = Field(min_length=1, max_length=120)
    course_code: str = Field(default="", max_length=40)
    year: str = Field(default="", max_length=20)
    division: str = Field(default="", max_length=20)
    batch: str = Field(default="", max_length=60)
    load_type: Literal["Theory", "Lab"] = "Theory"


class PlanInput(Input):
    course_id: UUID
    plan_date: date
    topic: str = Field(min_length=1, max_length=500)
    taught_notes: str = Field(default="", max_length=2000)
    conducted: bool = False
    unit: str = Field(default="", max_length=160)
    teaching_method: str = Field(default="Chalk and board presentation", max_length=300)
    course_outcome: str = Field(default="", max_length=1000)
    reading_material: str = Field(default="", max_length=1000)
    resource_id: UUID | None = None


class Student(Input):
    id: str = Field(min_length=1)
    rollNo: str = Field(min_length=1)
    name: str = Field(min_length=1)
    sample: bool = False


def validate_roster(students: list[Student]) -> None:
    if len({s.id for s in students}) != len(students) or len({s.rollNo.lower() for s in students}) != len(students):
        raise ValueError("Student IDs and full roll numbers must be unique within a roster.")


class AttendanceClass(Input):
    id: str = Field(min_length=1)
    title: str = Field(min_length=1)
    subject: str = Field(min_length=1)
    students: list[Student]

    @model_validator(mode="after")
    def roster(self):
        validate_roster(self.students)
        return self


class AttendanceSession(Input):
    id: str = Field(min_length=1)
    classId: str = Field(min_length=1)
    date: date
    slots: list[str] = Field(min_length=1)
    subject: str | None = None  # Older saved records can omit a subject.
    students: list[Student]
    presentIds: list[str]
    savedAt: datetime

    @model_validator(mode="after")
    def marks(self):
        validate_roster(self.students)
        if not set(self.presentIds).issubset({s.id for s in self.students}):
            raise ValueError("Present marks must belong to the saved roster.")
        if len(set(self.presentIds)) != len(self.presentIds) or any(not slot.strip() for slot in self.slots):
            raise ValueError("Duplicate marks or empty periods are not valid.")
        return self


class AttendanceWorkspace(Input):
    classes: list[AttendanceClass]
    sessions: list[AttendanceSession]

    @model_validator(mode="after")
    def periods(self):
        if len({c.id for c in self.classes}) != len(self.classes) or len({s.id for s in self.sessions}) != len(self.sessions):
            raise ValueError("Class and session identifiers must be unique.")
        periods: set[tuple] = set()
        for session in self.sessions:
            for slot in session.slots:
                key = (session.classId, session.date, slot)
                if key in periods:
                    raise ValueError("Attendance overlaps another saved period for this class and date.")
                periods.add(key)
        return self


class AttendanceSave(Input):
    version: int = Field(ge=0)
    data: AttendanceWorkspace


class RollChange(Input):
    student_email: str = Field(min_length=3, max_length=254)
    new_roll: str | None = None


class Invitation(Input):
    target_email: str = Field(min_length=3, max_length=254)
    target_role: Literal["admin", "faculty"]
    invite_code: str = Field(min_length=24, max_length=256)


class StaffRole(Input):
    target_user: UUID
    target_role: Literal["student", "faculty", "admin"]


class ResourceInput(Input):
    title: str = Field(min_length=1, max_length=160)
    subject: str = Field(min_length=1, max_length=160)
    description: str = Field(default="", max_length=2000)
    division: Literal["ALL", "A", "B", "C", "D"] = "ALL"