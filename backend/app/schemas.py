# pyrefly: ignore [missing-import]
from pydantic import BaseModel, EmailStr
from typing import Optional, List, Union, Dict
from datetime import datetime
# pyrefly: ignore [missing-import]
from beanie import PydanticObjectId


# ─── Auth ────────────────────────────────────────────────────────────────────

class SignupRequest(BaseModel):
    username: str
    email: EmailStr
    password: str

class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_id: str
    class_ids: List[str] = []
    username: str

class UserResponse(BaseModel):
    id: Union[PydanticObjectId, str]
    username: str
    email: str
    role: str
    access_permissions: List[Dict] = []
    class_ids: List[str] = []
    class_names: Optional[List[str]] = None
    created_at: Optional[datetime] = None
    class Config:
        from_attributes = True

# ─── Class ───────────────────────────────────────────────────────────────────

class ClassCreate(BaseModel):
    name: str # Subject
    semester: int = 1
    division: str = "A"
    year: Optional[str] = None
    start_time: str = "09:00"
    late_threshold: int = 15

class ClassUpdate(BaseModel):
    name: Optional[str] = None
    semester: Optional[int] = None
    division: Optional[str] = None
    year: Optional[str] = None
    start_time: Optional[str] = None
    late_threshold: Optional[int] = None

class ClassResponse(BaseModel):
    id: Union[PydanticObjectId, str]
    name: str
    semester: int = 1
    division: str = "A"
    year: Optional[str] = None
    start_time: str
    late_threshold: int
    student_count: Optional[int] = 0
    faculty_count: Optional[int] = 0
    created_at: Optional[datetime] = None
    class Config:
        from_attributes = True

# ─── Class Request ───────────────────────────────────────────────────────────

class ClassRequestCreate(BaseModel):
    class_id: str

class ClassRequestResponse(BaseModel):
    id: Union[PydanticObjectId, str]
    user_id: str
    class_id: Optional[str] = None
    status: str
    requested_at: Optional[datetime] = None
    responded_at: Optional[datetime] = None
    responded_by: Optional[str] = None
    username: Optional[str] = None
    class_name: Optional[str] = None
    class_section: Optional[str] = None
    class Config:
        from_attributes = True

# ─── Student ─────────────────────────────────────────────────────────────────

class StudentCreate(BaseModel):
    name: str
    student_id: str
    roll_no: Optional[str] = None
    division: Optional[str] = None
    semester: Optional[int] = None
    class_id: str

class StudentUpdate(BaseModel):
    name: Optional[str] = None
    student_id: Optional[str] = None
    roll_no: Optional[str] = None
    division: Optional[str] = None
    semester: Optional[int] = None
    class_id: Optional[str] = None

class StudentResponse(BaseModel):
    id: Union[PydanticObjectId, str]
    name: str
    student_id: str
    roll_no: Optional[str] = None
    division: Optional[str] = None
    semester: Optional[int] = None
    class_id: Optional[str] = None
    class_name: Optional[str] = None
    photo_url: Optional[str] = None
    has_embedding: bool = False
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    class Config:
        from_attributes = True

# ─── Attendance ──────────────────────────────────────────────────────────────

class AttendanceUpdate(BaseModel):
    status: Optional[str] = None
    note: Optional[str] = None

class AttendanceManualCreate(BaseModel):
    student_id: str
    class_id: str
    status: str
    note: str

class RecognizeRequest(BaseModel):
    class_id: str
    image: str # Base64

class DetectedFace(BaseModel):
    student_id: Optional[str] = None
    student_name: Optional[str] = None
    student_sid: Optional[str] = None
    confidence: float = 0.0
    bounding_box: List[int]
    is_unknown: bool
    is_live: bool = True
    liveness_reason: str = "liveness_ok"
    pipeline_stage: str = "matched"

class RecognizeResponse(BaseModel):
    faces: List[DetectedFace]
    total_detected: int
    total_recognized: int
    total_unknown: int
    attendance_marked: List[str]
    processed_width: int
    processed_height: int

class AttendanceResponse(BaseModel):
    id: Union[PydanticObjectId, str]
    student_id: str
    student_name: Optional[str] = None
    student_sid: Optional[str] = None
    student_roll: Optional[str] = None
    class_id: Optional[str] = None
    semester: Optional[int] = None
    subject_name: Optional[str] = None
    division: Optional[str] = None
    date: str
    timestamp: Optional[datetime] = None
    status: str
    confidence: Optional[float] = None
    marked_by: Optional[str] = None
    edit_reason: Optional[str] = None
    class Config:
        from_attributes = True

# ─── Analytics & Reports ──────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_students: int
    total_classes: int
    total_users: int
    today_attendance_count: int
    today_attendance_percentage: float
    pending_requests: int

class AttendanceTrend(BaseModel):
    date: str
    count: int
    percentage: float

class DailyStatus(BaseModel):
    date: str
    status: Optional[str] = None

class StudentReport(BaseModel):
    student_id: str
    student_name: str
    student_sid: str
    attendance: List[DailyStatus]

class MonthlyReport(BaseModel):
    class_name: str
    month: str
    year: int
    dates: List[str]
    students: List[StudentReport]

class CalendarDayStats(BaseModel):
    date: str
    present_count: int
    total_count: int
    percentage: float

class CalendarMonthStats(BaseModel):
    days: List[CalendarDayStats]
    monthly_average: float

class UserAccessUpdate(BaseModel):
    access_permissions: List[Dict]

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    role: str = "user"
    access_permissions: List[Dict] = []
