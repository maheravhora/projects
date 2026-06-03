from datetime import datetime
from typing import Optional, List, Dict
from beanie import Document, Indexed, Link
from pydantic import Field
from app.utils.time_utils import get_local_now


class User(Document):
    username: Indexed(str, unique=True)
    email: Indexed(str, unique=True)
    password_hash: str
    role: str = "user"
    # New: Granular access control for faculties
    # Format: [{"semester": 1, "subject_id": "...", "division": "A"}, ...]
    access_permissions: List[Dict] = []
    class_ids: List[str] = [] # Legacy support
    created_at: datetime = Field(default_factory=get_local_now)

    class Settings:
        name = "users"


class Class(Document):
    name: str # Subject Name (e.g. "Advanced Mathematics")
    semester: int = 1 # (e.g. 1, 2, 3...) - Default for legacy data
    division: str = "A" # (e.g. "A", "B", "C") - Default for legacy data
    year: Optional[str] = None
    start_time: str = "09:00"
    late_threshold: int = 15
    created_at: datetime = Field(default_factory=get_local_now)

    class Settings:
        name = "classes"


class ClassRequest(Document):
    user_id: str
    class_id: str
    status: str = "pending"
    requested_at: datetime = Field(default_factory=get_local_now)
    responded_at: Optional[datetime] = None
    responded_by: Optional[str] = None

    class Settings:
        name = "class_requests"


class Student(Document):
    name: str
    student_id: Indexed(str, unique=True)
    roll_no: Optional[str] = None # New
    division: Optional[str] = None # New
    semester: Optional[int] = None # New
    class_id: Optional[str] = None # The specific (Subject, Sem, Div) class
    embedding: Optional[str] = None
    photo_url: Optional[str] = None
    created_at: datetime = Field(default_factory=get_local_now)
    updated_at: datetime = Field(default_factory=get_local_now)

    class Settings:
        name = "students"


class Attendance(Document):
    student_id: str
    class_id: Optional[str] = None
    semester: Optional[int] = None # New for faster filtering
    subject_name: Optional[str] = None # New for faster filtering
    division: Optional[str] = None # New for faster filtering
    date: Indexed(str)
    timestamp: datetime = Field(default_factory=get_local_now)
    status: str = "present" # present, late, absent
    confidence: Optional[float] = None
    marked_by: Optional[str] = None
    edit_reason: Optional[str] = None

    class Settings:
        name = "attendance"
