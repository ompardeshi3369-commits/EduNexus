"""Seed initial sample records into MongoDB for the 4 core collections."""
import asyncio
from datetime import datetime, timezone
import os
from pymongo import AsyncMongoClient
from dotenv import load_dotenv

async def seed_mongodb(uri: str | None = None, database_name: str = "edunexus"):
    if not uri:
        load_dotenv()
        uri = os.environ.get("MONGODB_URI", "")
    if not uri:
        print("Error: No MONGODB_URI found.")
        return

    is_srv = uri.startswith("mongodb+srv://")
    kwargs = {"tls": True} if is_srv else {}
    client = AsyncMongoClient(uri, serverSelectionTimeoutMS=5000, **kwargs)
    db = client[database_name]

    print("Connecting to MongoDB Atlas...")
    await client.admin.command("ping")
    print("Connected successfully!")

    # 1. Profiles Collection
    print("Seeding 'profiles' collection...")
    await db.profiles.update_one(
        {"_id": "00000000-0000-0000-0000-000000000001"},
        {"$set": {
            "full_name": "Prof. Rajesh Sharma",
            "email": "rajesh.sharma@edunexus.edu",
            "role": "faculty",
            "department": "Computer Science & Engineering",
            "division": "A",
            "staff_code": "FAC-CS-042",
            "bio": "Associate Professor in Systems & Networking.",
            "phone": "+91 98765 43210",
            "updated_at": datetime.now(timezone.utc)
        }},
        upsert=True
    )
    
    await db.profiles.update_one(
        {"_id": "00000000-0000-0000-0000-000000000002"},
        {"$set": {
            "full_name": "Om Pardeshi",
            "email": "om.pardeshi@student.edunexus.edu",
            "role": "student",
            "department": "Computer Science & Engineering",
            "division": "A",
            "roll_no": "CS2026-001",
            "program": "B.Tech CSE",
            "bio": "Passionate about full-stack engineering and cloud systems.",
            "phone": "+91 91234 56789",
            "updated_at": datetime.now(timezone.utc)
        }},
        upsert=True
    )

    # 2. Notices Collection
    print("Seeding 'notices' collection...")
    await db.notices.delete_many({"sample": True})
    await db.notices.insert_many([
        {
            "title": "Mid-Semester Examination Schedule — Fall 2026",
            "body": "The detailed timetable for mid-semester examinations has been published on the student portal. Practical evaluations commence next Monday.",
            "author_id": "00000000-0000-0000-0000-000000000001",
            "author_name": "Exam Cell / Dean Academics",
            "audience": "ALL",
            "priority": "high",
            "sample": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "title": "Hackathon & Project Showcase Registration Open",
            "body": "EduNexus Annual Hackathon 2026 registrations are now open for all departments. Register your team of 3-4 by 10th of this month.",
            "author_id": "00000000-0000-0000-0000-000000000001",
            "author_name": "Innovation & Coding Club",
            "audience": "ALL",
            "priority": "normal",
            "sample": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "title": "Division A — Operating Systems Lab Submission",
            "body": "Reminder for Division A students to submit their CPU Scheduling simulation reports before Friday 5:00 PM.",
            "author_id": "00000000-0000-0000-0000-000000000001",
            "author_name": "Prof. Rajesh Sharma",
            "audience": "A",
            "priority": "normal",
            "sample": True,
            "created_at": datetime.now(timezone.utc)
        }
    ])

    # 3. Assignments Collection
    print("Seeding 'assignments' collection...")
    await db.assignments.delete_many({"sample": True})
    await db.assignments.insert_many([
        {
            "title": "ER Diagram & Schema Normalization",
            "subject": "Database Management Systems",
            "code": "CS-101",
            "due_date": "2026-12-15",
            "note": "Submit as PDF · max 12 pages. Include 3NF & BCNF justifications.",
            "author_id": "00000000-0000-0000-0000-000000000001",
            "division": "A",
            "sample": True,
            "submissions": [
                {
                    "student_id": "00000000-0000-0000-0000-000000000002",
                    "student_name": "Om Pardeshi",
                    "status": "submitted",
                    "submitted_at": datetime.now(timezone.utc),
                    "grade": "A+",
                    "file_name": "OM_PARDESHI_DBMS_ASSIGNMENT.pdf"
                }
            ],
            "created_at": datetime.now(timezone.utc)
        },
        {
            "title": "CPU Scheduling Simulator in C/C++",
            "subject": "Operating Systems",
            "code": "CS-204",
            "due_date": "2026-12-20",
            "note": "Implement FCFS, SJF, and Round Robin algorithms with Gantt chart output.",
            "author_id": "00000000-0000-0000-0000-000000000001",
            "division": "ALL",
            "sample": True,
            "submissions": [],
            "created_at": datetime.now(timezone.utc)
        },
        {
            "title": "Responsive Portfolio & Web Application",
            "subject": "Web Technologies",
            "code": "CS-201",
            "due_date": "2026-12-25",
            "note": "Deploy using modern frontend framework + REST API backend.",
            "author_id": "00000000-0000-0000-0000-000000000001",
            "division": "A",
            "sample": True,
            "submissions": [],
            "created_at": datetime.now(timezone.utc)
        }
    ])

    # 4. Attendance Collection
    print("Seeding 'attendance' collection...")
    await db.attendance.delete_many({"sample": True})
    await db.attendance.insert_one({
        "faculty_id": "00000000-0000-0000-0000-000000000001",
        "faculty_name": "Prof. Rajesh Sharma",
        "subject": "Database Management Systems",
        "class_title": "B.Tech CSE - Div A (Year 3)",
        "session_date": "2026-11-30",
        "slots": ["10:00 - 11:00"],
        "sample": True,
        "roster": [
            {"student_id": "00000000-0000-0000-0000-000000000002", "roll_no": "CS2026-001", "name": "Om Pardeshi", "present": True},
            {"student_id": "00000000-0000-0000-0000-000000000003", "roll_no": "CS2026-002", "name": "Aarav Mehta", "present": True},
            {"student_id": "00000000-0000-0000-0000-000000000004", "roll_no": "CS2026-003", "name": "Priya Nair", "present": False}
        ],
        "total_students": 3,
        "present_count": 2,
        "created_at": datetime.now(timezone.utc)
    })

    collections = await db.list_collection_names()
    print("\nSUCCESS! Collections currently in MongoDB Atlas:")
    for col in sorted(collections):
        count = await db[col].count_documents({})
        print(f"  * {col}: {count} document(s)")

    await client.close()

if __name__ == "__main__":
    asyncio.run(seed_mongodb())
