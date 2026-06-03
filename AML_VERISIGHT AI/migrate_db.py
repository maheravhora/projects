import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from beanie import init_beanie
import os
import sys

# Add backend dir to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "backend"))

from app.models import Class, Student, Attendance, User

async def migrate():
    print("Starting migration...")
    client = AsyncIOMotorClient("mongodb://localhost:27017/verisight")
    await init_beanie(database=client.verisight, document_models=[Class, Student, Attendance, User])

    # Update Classes
    classes = await Class.find_all().to_list()
    for c in classes:
        updated = False
        if not hasattr(c, 'semester') or c.semester is None:
            c.semester = 1
            updated = True
        if not hasattr(c, 'division') or c.division is None:
            c.division = "A"
            updated = True
        if updated:
            await c.save()
            print(f"Updated Class: {c.name}")

    # Update Students
    students = await Student.find_all().to_list()
    for s in students:
        updated = False
        if not hasattr(s, 'semester') or s.semester is None:
            s.semester = 1
            updated = True
        if not hasattr(s, 'division') or s.division is None:
            s.division = "A"
            updated = True
        if updated:
            await s.save()
            print(f"Updated Student: {s.name}")

    # Update Attendance
    att_records = await Attendance.find_all().to_list()
    for a in att_records:
        updated = False
        cls = await Class.get(a.class_id)
        if cls:
            if not hasattr(a, 'subject_name') or a.subject_name is None:
                a.subject_name = cls.name
                updated = True
            if not hasattr(a, 'semester') or a.semester is None:
                a.semester = cls.semester
                updated = True
            if not hasattr(a, 'division') or a.division is None:
                a.division = cls.division
                updated = True
            if updated:
                await a.save()
                print(f"Updated Attendance for Student: {a.student_id}")

    print("Migration complete!")

if __name__ == "__main__":
    asyncio.run(migrate())
