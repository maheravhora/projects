import csv
import io
import json
import sys
import os
import re
from datetime import date, datetime, timezone, time, timedelta
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from app.models import User, Student, Class, Attendance, ClassRequest
from app.schemas import (AttendanceResponse, AttendanceUpdate, AttendanceManualCreate, RecognizeRequest, RecognizeResponse,
                          DetectedFace, DashboardStats, AttendanceTrend, MonthlyReport, StudentReport, DailyStatus, 
                          CalendarMonthStats, CalendarDayStats)
from app.auth import get_current_user, require_admin, require_approved_class
from app.services.embedding_cache import embedding_cache
from app.utils.time_utils import get_local_now, get_local_date, IST
from beanie.operators import In

import traceback

router = APIRouter(prefix="/api/attendance", tags=["Attendance"])


@router.post("/recognize", response_model=RecognizeResponse)
async def recognize_faces(req: RecognizeRequest, current_user: User = Depends(require_approved_class)):
    class_id = req.class_id
    if current_user.role != "admin" and class_id not in current_user.class_ids:
        raise HTTPException(status_code=403, detail="You can only mark attendance for your assigned classes")

    known_data = await embedding_cache.get_class_embeddings(class_id)

    try:
        from ai.pipeline import process_frame
        detected, p_width, p_height = process_frame(req.image, known_data)
    except Exception as e:
        print("FACE RECOGNITION ERROR TRACEBACK:")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Face recognition error: {str(e)}")

    now = get_local_now()
    today = now.date().isoformat()
    cls_obj = await Class.get(class_id)
    start_time_str = cls_obj.start_time if cls_obj else "09:00"
    late_threshold_mins = cls_obj.late_threshold if cls_obj else 15

    try:
        h, m = map(int, start_time_str.split(":"))
        class_start = datetime.combine(now.date(), time(h, m)).replace(tzinfo=IST)
        late_cutoff = class_start + timedelta(minutes=late_threshold_mins)
    except:
        late_cutoff = datetime.combine(now.date(), time(9, 15)).replace(tzinfo=IST)

    attendance_marked = []

    for face in detected:
        if face["student_db_id"] is not None and face.get("is_live", True):
            existing = await Attendance.find_one(
                Attendance.student_id == face["student_db_id"],
                Attendance.class_id == class_id,
                Attendance.date == today
            )
            if existing is None:
                status_val = "late" if now > late_cutoff else "present"
                att = Attendance(
                    student_id=face["student_db_id"], 
                    class_id=class_id, 
                    semester=cls_obj.semester if cls_obj else None,
                    subject_name=cls_obj.name if cls_obj else None,
                    division=cls_obj.division if cls_obj else None,
                    date=today, 
                    status=status_val,
                    confidence=face["confidence"], 
                    marked_by=str(current_user.id)
                )
                await att.insert()
                attendance_marked.append(face["student_sid"])

    faces = []
    for face in detected:
        faces.append(DetectedFace(
            student_id=face["student_db_id"], student_name=face["student_name"],
            student_sid=face["student_sid"], confidence=face.get("confidence") or 0.0,
            bounding_box=face["bounding_box"], is_unknown=face["student_db_id"] is None,
            is_live=face.get("is_live", True),
            liveness_reason=face.get("liveness_reason", "liveness_ok"),
            pipeline_stage=face.get("pipeline_stage", "matched")
        ))

    return RecognizeResponse(
        faces=faces, total_detected=len(faces),
        total_recognized=sum(1 for f in faces if not f.is_unknown),
        total_unknown=sum(1 for f in faces if f.is_unknown),
        attendance_marked=attendance_marked,
        processed_width=p_width,
        processed_height=p_height
    )


@router.post("/manual", response_model=AttendanceResponse)
async def mark_attendance_manual(req: AttendanceManualCreate, current_user: User = Depends(require_approved_class)):
    if current_user.role != "admin" and req.class_id not in current_user.class_ids:
        raise HTTPException(status_code=403, detail="You can only mark attendance for your assigned classes")
    
    if len(req.note.strip()) < 3:
        raise HTTPException(status_code=400, detail="A valid reason note is required")

    today = date.today().isoformat()
    cls = await Class.get(req.class_id)
    if not cls: raise HTTPException(status_code=404, detail="Class not found")

    record = await Attendance.find_one(
        Attendance.student_id == req.student_id,
        Attendance.class_id == req.class_id,
        Attendance.date == today
    )
    
    if record:
        record.status = req.status
        record.edit_reason = req.note
        record.marked_by = str(current_user.id)
        await record.save()
    else:
        record = Attendance(
            student_id=req.student_id,
            class_id=req.class_id,
            semester=cls.semester,
            subject_name=cls.name,
            division=cls.division,
            date=today,
            status=req.status,
            edit_reason=req.note,
            marked_by=str(current_user.id)
        )
        await record.insert()
    
    student = await Student.get(record.student_id)
    
    return AttendanceResponse(
        id=str(record.id), student_id=record.student_id,
        student_name=student.name if student else None,
        student_sid=student.student_id if student else None,
        student_roll=student.roll_no if student else None,
        class_id=record.class_id, 
        semester=record.semester,
        subject_name=record.subject_name,
        division=record.division,
        date=record.date, timestamp=record.timestamp, status=record.status,
        confidence=record.confidence, marked_by=record.marked_by,
        edit_reason=record.edit_reason
    )


@router.get("", response_model=list[AttendanceResponse])
async def list_attendance(class_id: Optional[str] = None, date_filter: Optional[str] = None,
                          student_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = Attendance.find_all()
    if current_user.role != "admin":
        if class_id:
            if class_id not in current_user.class_ids:
                raise HTTPException(status_code=403, detail="No access")
            query = query.find(Attendance.class_id == class_id)
        else:
            query = query.find(In(Attendance.class_id, current_user.class_ids))
    elif class_id:
        query = query.find(Attendance.class_id == class_id)
        
    if date_filter: query = query.find(Attendance.date == date_filter)
    if student_id: query = query.find(Attendance.student_id == student_id)
        
    records = await query.sort(-Attendance.timestamp).to_list()
    response = []
    for r in records:
        student = await Student.get(r.student_id)
        response.append(AttendanceResponse(
            id=str(r.id), student_id=r.student_id,
            student_name=student.name if student else None,
            student_sid=student.student_id if student else None,
            student_roll=student.roll_no if student else None,
            class_id=r.class_id, 
            semester=r.semester,
            subject_name=r.subject_name,
            division=r.division,
            date=r.date, timestamp=r.timestamp, status=r.status,
            confidence=r.confidence, marked_by=r.marked_by,
            edit_reason=r.edit_reason
        ))
    return response


@router.get("/calendar", response_model=CalendarMonthStats)
async def get_calendar_stats(class_id: str, month: str, current_user: User = Depends(get_current_user)):
    # Permission check
    if current_user.role != "admin" and class_id not in current_user.class_ids:
        raise HTTPException(status_code=403, detail="Access denied")

    # month is e.g. "2024-05"
    regx = re.compile(f"^{month}")
    records = await Attendance.find(Attendance.class_id == class_id, {"date": regx}).to_list()
    total_students = await Student.find(Student.class_id == class_id).count()
    
    if total_students == 0:
        return CalendarMonthStats(days=[], monthly_average=0)

    # Group by date
    stats_map = {}
    for r in records:
        if r.date not in stats_map: stats_map[r.date] = 0
        if r.status in ("present", "late"): stats_map[r.date] += 1
        
    days = []
    total_pct = 0
    for d, count in stats_map.items():
        pct = (count / total_students * 100)
        days.append(CalendarDayStats(date=d, present_count=count, total_count=total_students, percentage=round(pct, 1)))
        total_pct += pct
        
    return CalendarMonthStats(
        days=days,
        monthly_average=round(total_pct / len(days), 1) if days else 0
    )


@router.get("/stats", response_model=DashboardStats)
async def get_stats(_: User = Depends(require_admin)):
    today = get_local_date()
    total_students = await Student.count()
    total_classes = await Class.count()
    total_users = await User.count()
    today_count = await Attendance.find(Attendance.date == today).count()
    
    today_pct = (today_count / total_students * 100) if total_students > 0 else 0
    pending = await ClassRequest.find(ClassRequest.status == "pending").count()
    
    return DashboardStats(
        total_students=total_students, total_classes=total_classes, total_users=total_users,
        today_attendance_count=today_count, today_attendance_percentage=round(today_pct, 1),
        pending_requests=pending
    )


@router.get("/trends", response_model=List[AttendanceTrend])
async def get_attendance_trends(days: int = 7, _: User = Depends(require_admin)):
    trends = []
    now = get_local_now()
    total_students = await Student.count()
    
    for i in range(days):
        d = (now - timedelta(days=i)).date().isoformat()
        count = await Attendance.find(Attendance.date == d).count()
        pct = (count / total_students * 100) if total_students > 0 else 0
        trends.append(AttendanceTrend(date=d, count=count, percentage=round(pct, 1)))
        
    return sorted(trends, key=lambda x: x.date)


@router.get("/report", response_model=MonthlyReport)
async def get_monthly_report(class_id: str, month: str, current_user: User = Depends(get_current_user)):
    # month format: "YYYY-MM"
    if current_user.role != "admin" and class_id not in current_user.class_ids:
        raise HTTPException(status_code=403, detail="Access denied")
        
    cls = await Class.get(class_id)
    if not cls: raise HTTPException(status_code=404, detail="Class not found")
    
    students = await Student.find(Student.class_id == class_id).to_list()
    regx = re.compile(f"^{month}")
    records = await Attendance.find(Attendance.class_id == class_id, {"date": regx}).to_list()
    
    # Generate dates for the month
    try:
        y, m = map(int, month.split("-"))
    except:
        raise HTTPException(status_code=400, detail="Invalid month format. Use YYYY-MM")
        
    import calendar
    _, num_days = calendar.monthrange(y, m)
    dates = [f"{y}-{m:02d}-{d:02d}" for d in range(1, num_days + 1)]
    
    # Build attendance map
    # student_id -> date -> status
    att_map = {}
    for r in records:
        if r.student_id not in att_map: att_map[r.student_id] = {}
        att_map[r.student_id][r.date] = r.status
        
    student_reports = []
    for s in students:
        sid_str = str(s.id)
        s_att = []
        for d in dates:
            status_val = att_map.get(sid_str, {}).get(d)
            s_att.append(DailyStatus(date=d, status=status_val))
        student_reports.append(StudentReport(
            student_id=sid_str,
            student_name=s.name,
            student_sid=s.student_id,
            attendance=s_att
        ))
        
    import calendar as cal
    month_name = cal.month_name[m]
    
    return MonthlyReport(
        class_name=cls.name,
        month=month_name,
        year=str(y),
        dates=dates,
        students=student_reports
    )

@router.get("/export")
async def export_attendance(class_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = Attendance.find_all()
    
    if current_user.role != "admin":
        if class_id:
            if class_id not in current_user.class_ids:
                raise HTTPException(status_code=403, detail="No access to this class")
            query = query.find(Attendance.class_id == class_id)
        else:
            query = query.find(In(Attendance.class_id, current_user.class_ids))
    elif class_id:
        query = query.find(Attendance.class_id == class_id)
    
    records = await query.sort(-Attendance.timestamp).to_list()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Date", "Student Name", "Student ID", "Roll No", "Subject", "Semester", "Division", "Status", "Confidence", "Marked By"])
    
    for r in records:
        student = await Student.get(r.student_id)
        writer.writerow([
            r.date,
            student.name if student else "Unknown",
            student.student_id if student else "N/A",
            student.roll_no if student else "-",
            r.subject_name or "N/A",
            r.semester or "-",
            r.division or "-",
            r.status,
            f"{r.confidence:.2f}" if r.confidence else "Manual",
            r.marked_by
        ])
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=attendance_report_{get_local_date()}.csv"}
    )
