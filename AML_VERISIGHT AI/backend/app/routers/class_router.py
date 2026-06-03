from fastapi import APIRouter, Depends, HTTPException, status
from datetime import datetime, timezone
from typing import Optional
from app.models import User, Class, ClassRequest, Student
from app.schemas import ClassCreate, ClassUpdate, ClassResponse, ClassRequestCreate, ClassRequestResponse
from app.auth import get_current_user, require_admin
from app.utils.time_utils import get_local_now

router = APIRouter(prefix="/api/classes", tags=["Classes"])

@router.get("", response_model=list[ClassResponse])
async def list_classes(_: User = Depends(get_current_user)):
    classes = await Class.find_all().to_list()
    response = []
    for cls in classes:
        student_count = await Student.find(Student.class_id == str(cls.id)).count()
        faculty_count = await User.find(User.class_ids == str(cls.id)).count()
        response.append(ClassResponse(
            id=str(cls.id), name=cls.name, semester=cls.semester, division=cls.division, year=cls.year,
            start_time=cls.start_time, late_threshold=cls.late_threshold,
            student_count=student_count, faculty_count=faculty_count, created_at=cls.created_at
        ))
    return response

@router.post("", response_model=ClassResponse, status_code=status.HTTP_201_CREATED)
async def create_class(req: ClassCreate, _: User = Depends(require_admin)):
    if await Class.find_one(Class.name == req.name, Class.semester == req.semester, Class.division == req.division, Class.year == req.year):
        raise HTTPException(status_code=400, detail="Class already exists for this semester and division")
    
    cls = Class(
        name=req.name, semester=req.semester, division=req.division, year=req.year, 
        start_time=req.start_time, late_threshold=req.late_threshold
    )
    await cls.insert()
    return ClassResponse(
        id=str(cls.id), name=cls.name, semester=cls.semester, division=cls.division, year=cls.year, 
        start_time=cls.start_time, late_threshold=cls.late_threshold,
        student_count=0, faculty_count=0, created_at=cls.created_at
    )

@router.put("/{class_id}", response_model=ClassResponse)
async def update_class(class_id: str, req: ClassUpdate, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin" and class_id not in current_user.class_ids:
        raise HTTPException(status_code=403, detail="You can only update your assigned classes")
    
    cls = await Class.get(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
        
    if req.name is not None: cls.name = req.name
    if req.semester is not None: cls.semester = req.semester
    if req.division is not None: cls.division = req.division
    if req.year is not None: cls.year = req.year
    if req.start_time is not None: cls.start_time = req.start_time
    if req.late_threshold is not None: cls.late_threshold = req.late_threshold
    
    await cls.save()
    return ClassResponse(
        id=str(cls.id), name=cls.name, semester=cls.semester, division=cls.division, year=cls.year, 
        start_time=cls.start_time, late_threshold=cls.late_threshold,
        created_at=cls.created_at
    )

@router.delete("/{class_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_class(class_id: str, _: User = Depends(require_admin)):
    cls = await Class.get(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Update users who were in this class
    async for user in User.find(User.class_ids == class_id):
        user.class_ids.remove(class_id)
        await user.save()
        
    await cls.delete()

# ─── Class Access Requests ───────────────────────────────────────────────────

class_requests_router = APIRouter(prefix="/api/class-requests", tags=["Class Requests"])

from beanie.operators import In

@class_requests_router.post("", response_model=ClassRequestResponse, status_code=status.HTTP_201_CREATED)
async def create_class_request(req: ClassRequestCreate, current_user: User = Depends(get_current_user)):
    if current_user.role == "admin":
        raise HTTPException(status_code=400, detail="Admins don't need class access requests")
    
    existing = await ClassRequest.find_one(
        ClassRequest.user_id == str(current_user.id), 
        ClassRequest.class_id == req.class_id,
        In(ClassRequest.status, ["pending", "approved"])
    )
    if existing:
        raise HTTPException(status_code=400, detail=f"You already have an active request for this class (status: {existing.status})")
    
    cls = await Class.get(req.class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
        
    cr = ClassRequest(user_id=str(current_user.id), class_id=req.class_id)
    await cr.insert()
    
    return ClassRequestResponse(
        id=str(cr.id), user_id=cr.user_id, class_id=cr.class_id, status=cr.status,
        requested_at=cr.requested_at, username=current_user.username,
        class_name=cls.name, class_section=f"Sem {cls.semester} - Div {cls.division}"
    )

@class_requests_router.get("", response_model=list[ClassRequestResponse])
async def list_class_requests(status_filter: Optional[str] = None, _: User = Depends(require_admin)):
    query = ClassRequest.find_all()
    if status_filter:
        query = query.find(ClassRequest.status == status_filter)
    
    requests = await query.sort(-ClassRequest.requested_at).to_list()
    response = []
    for cr in requests:
        user = await User.get(cr.user_id)
        cls = await Class.get(cr.class_id)
        response.append(ClassRequestResponse(
            id=str(cr.id), user_id=cr.user_id, class_id=cr.class_id,
            status=cr.status, requested_at=cr.requested_at,
            responded_at=cr.responded_at, responded_by=cr.responded_by,
            username=user.username if user else None,
            class_name=cls.name if cls else None,
            class_section=f"Sem {cls.semester} - Div {cls.division}" if cls else None
        ))
    return response

@class_requests_router.get("/my", response_model=list[ClassRequestResponse])
async def get_my_requests(current_user: User = Depends(get_current_user)):
    requests = await ClassRequest.find(ClassRequest.user_id == str(current_user.id)).sort(-ClassRequest.requested_at).to_list()
    response = []
    for cr in requests:
        cls = await Class.get(cr.class_id)
        response.append(ClassRequestResponse(
            id=str(cr.id), user_id=cr.user_id, class_id=cr.class_id,
            status=cr.status, requested_at=cr.requested_at,
            responded_at=cr.responded_at, username=current_user.username,
            class_name=cls.name if cls else None,
            class_section=f"Sem {cls.semester} - Div {cls.division}" if cls else None
        ))
    return response

@class_requests_router.put("/{request_id}/approve", response_model=ClassRequestResponse)
async def approve_request(request_id: str, admin: User = Depends(require_admin)):
    cr = await ClassRequest.get(request_id)
    if not cr:
        raise HTTPException(status_code=404, detail="Request not found")
    if cr.status != "pending":
        raise HTTPException(status_code=400, detail=f"Request is already {cr.status}")
    
    cr.status = "approved"
    cr.responded_at = get_local_now()
    cr.responded_by = str(admin.id)
    
    user = await User.get(cr.user_id)
    if user:
        if cr.class_id not in user.class_ids:
            user.class_ids.append(cr.class_id)
        await user.save()
    
    await cr.save()
    cls = await Class.get(cr.class_id)
    
    return ClassRequestResponse(
        id=str(cr.id), user_id=cr.user_id, class_id=cr.class_id, status=cr.status,
        requested_at=cr.requested_at, responded_at=cr.responded_at,
        responded_by=cr.responded_by, username=user.username if user else None,
        class_name=cls.name if cls else None, class_section=f"Sem {cls.semester} - Div {cls.division}" if cls else None
    )

@class_requests_router.put("/{request_id}/reject", response_model=ClassRequestResponse)
async def reject_request(request_id: str, admin: User = Depends(require_admin)):
    cr = await ClassRequest.get(request_id)
    if not cr:
        raise HTTPException(status_code=404, detail="Request not found")
    if cr.status != "pending":
        raise HTTPException(status_code=400, detail=f"Request is already {cr.status}")
    
    cr.status = "rejected"
    cr.responded_at = get_local_now()
    cr.responded_by = str(admin.id)
    await cr.save()
    
    user = await User.get(cr.user_id)
    cls = await Class.get(cr.class_id)
    
    return ClassRequestResponse(
        id=str(cr.id), user_id=cr.user_id, class_id=cr.class_id, status=cr.status,
        requested_at=cr.requested_at, responded_at=cr.responded_at,
        responded_by=cr.responded_by, username=user.username if user else None,
        class_name=cls.name if cls else None, class_section=f"Sem {cls.semester} - Div {cls.division}" if cls else None
    )

@class_requests_router.put("/{request_id}/revoke")
async def revoke_access(request_id: str, admin: User = Depends(require_admin)):
    cr = await ClassRequest.get(request_id)
    if not cr:
        raise HTTPException(status_code=404, detail="Request not found")
    if cr.status != "approved":
        raise HTTPException(status_code=400, detail="Can only revoke approved requests")
    
    cr.status = "rejected"
    cr.responded_at = get_local_now()
    cr.responded_by = str(admin.id)
    
    user = await User.get(cr.user_id)
    if user:
        if cr.class_id in user.class_ids:
            user.class_ids.remove(cr.class_id)
        await user.save()
        
    await cr.save()
    return {"detail": "Access revoked successfully"}
