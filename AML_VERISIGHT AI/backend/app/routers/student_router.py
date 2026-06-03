import os
import json
import sys
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from typing import Optional
from app.models import User, Student, Class
import zipfile
import io
from app.schemas import StudentResponse, StudentUpdate, StudentCreate
from app.auth import require_admin, get_current_user
from app.services.embedding_cache import embedding_cache
from app.utils.time_utils import get_local_now

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", ".."))

router = APIRouter(prefix="/api/students", tags=["Students"])

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "..", ".uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.get("", response_model=list[StudentResponse])
async def list_students(class_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = Student.find_all()
    
    if current_user.role != "admin":
        if not current_user.class_ids:
            return []
        from beanie.operators import In
        query = query.find(In(Student.class_id, current_user.class_ids))
    elif class_id is not None:
        query = query.find(Student.class_id == class_id)
        
    students = await query.sort(+Student.name).to_list()
    response = []
    for s in students:
        cls = await Class.get(s.class_id)
        response.append(StudentResponse(
            id=str(s.id), name=s.name, student_id=s.student_id, class_id=s.class_id,
            roll_no=s.roll_no, semester=s.semester, division=s.division,
            class_name=cls.name if cls else None, 
            photo_url=s.photo_url, has_embedding=s.embedding is not None and s.embedding != "[]",
            created_at=s.created_at, updated_at=s.updated_at
        ))
    return response


@router.get("/{student_id}", response_model=StudentResponse)
async def get_student(student_id: str, _: User = Depends(get_current_user)):
    s = await Student.get(student_id)
    if not s:
        raise HTTPException(status_code=404, detail="Student not found")
        
    cls = await Class.get(s.class_id)
    return StudentResponse(
        id=str(s.id), name=s.name, student_id=s.student_id, class_id=s.class_id,
        roll_no=s.roll_no, semester=s.semester, division=s.division,
        class_name=cls.name if cls else None,
        photo_url=s.photo_url, has_embedding=s.embedding is not None and s.embedding != "[]",
        created_at=s.created_at, updated_at=s.updated_at
    )


@router.post("", response_model=StudentResponse, status_code=status.HTTP_201_CREATED)
async def create_student(name: str = Form(...), student_id: str = Form(...), class_id: str = Form(...),
                         images: list[UploadFile] = File(default=[]),
                         _: User = Depends(require_admin)):
    if await Student.find_one(Student.student_id == student_id):
        raise HTTPException(status_code=400, detail="Student ID already exists")
    
    cls = await Class.get(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")

    embeddings = []
    photo_url = None
    student_upload_dir = os.path.join(UPLOAD_DIR, student_id)
    os.makedirs(student_upload_dir, exist_ok=True)

    for i, img_file in enumerate(images):
        if not img_file.content_type or not img_file.content_type.startswith("image/"):
            continue
        file_path = os.path.join(student_upload_dir, f"face_{i}.jpg")
        content = await img_file.read()
        if len(content) > 5 * 1024 * 1024:
            continue
        with open(file_path, "wb") as f:
            f.write(content)
        if i == 0:
            photo_url = f"/uploads/{student_id}/face_0.jpg"
        try:
            from ai.face_encoder import extract_embeddings_from_file
            face_embeddings = extract_embeddings_from_file(file_path)
            embeddings.extend(face_embeddings)
        except Exception as e:
            print(f"Warning: Could not extract embedding from image {i}: {e}")

    student = Student(
        name=name, student_id=student_id, class_id=class_id,
        embedding=json.dumps(embeddings) if embeddings else "[]", photo_url=photo_url
    )
    await student.insert()
    embedding_cache.invalidate(class_id)
    
    return StudentResponse(
        id=str(student.id), name=student.name, student_id=student.student_id, class_id=student.class_id,
        roll_no=student.roll_no, semester=student.semester, division=student.division,
        class_name=cls.name, photo_url=student.photo_url,
        has_embedding=len(embeddings) > 0, created_at=student.created_at, updated_at=student.updated_at
    )


@router.post("/bulk-zip", status_code=status.HTTP_201_CREATED)
async def bulk_import_zip(file: UploadFile = File(...), _: User = Depends(require_admin)):
    if not file.filename.endswith('.zip'):
        raise HTTPException(status_code=400, detail="Only ZIP files are supported")
    
    content = await file.read()
    results = {"success": 0, "failed": 0, "errors": []}
    
    with zipfile.ZipFile(io.BytesIO(content)) as z:
        if 'students.csv' not in z.namelist():
            raise HTTPException(status_code=400, detail="ZIP must contain 'students.csv'")
        
        csv_content = z.read('students.csv').decode('utf-8')
        import csv
        reader = csv.DictReader(io.StringIO(csv_content))
        
        for row in reader:
            try:
                sid = row.get('student_id')
                if not sid: continue
                
                # Check if exists
                if await Student.find_one(Student.student_id == sid):
                    results["failed"] += 1
                    results["errors"].append(f"SID {sid} already exists")
                    continue
                
                # Process image if exists in ZIP
                img_filename = row.get('image_filename')
                embeddings = []
                photo_url = None
                
                if img_filename and f"images/{img_filename}" in z.namelist():
                    img_data = z.read(f"images/{img_filename}")
                    student_upload_dir = os.path.join(UPLOAD_DIR, sid)
                    os.makedirs(student_upload_dir, exist_ok=True)
                    file_path = os.path.join(student_upload_dir, "face_0.jpg")
                    with open(file_path, "wb") as f:
                        f.write(img_data)
                    
                    photo_url = f"/uploads/{sid}/face_0.jpg"
                    try:
                        from ai.face_encoder import extract_embeddings_from_file
                        embeddings = extract_embeddings_from_file(file_path)
                    except Exception as e:
                        print(f"Embedding error for {sid}: {e}")

                student = Student(
                    name=row.get('name', 'Unknown'),
                    student_id=sid,
                    roll_no=row.get('roll_no'),
                    division=row.get('division'),
                    semester=int(row.get('semester', 1)),
                    class_id=row.get('class_id'), # Optional if they want to map later
                    embedding=json.dumps(embeddings) if embeddings else "[]",
                    photo_url=photo_url
                )
                await student.insert()
                results["success"] += 1
            except Exception as e:
                results["failed"] += 1
                results["errors"].append(f"Row error: {str(e)}")
                
    return results


@router.post("/bulk", status_code=status.HTTP_201_CREATED)
async def bulk_create_students(students: list[StudentCreate], _: User = Depends(require_admin)):
    results = {"success": 0, "failed": 0, "errors": []}
    
    for s_data in students:
        try:
            if await Student.find_one(Student.student_id == s_data.student_id):
                results["failed"] += 1
                results["errors"].append(f"Student ID {s_data.student_id} already exists")
                continue
            
            cls = await Class.get(s_data.class_id)
            if not cls:
                results["failed"] += 1
                results["errors"].append(f"Class ID {s_data.class_id} not found")
                continue

            student = Student(
                name=s_data.name, 
                student_id=s_data.student_id, 
                class_id=s_data.class_id,
                roll_no=s_data.roll_no,
                division=s_data.division,
                semester=s_data.semester,
                embedding="[]"
            )
            await student.insert()
            results["success"] += 1
        except Exception as e:
            results["failed"] += 1
            results["errors"].append(str(e))
            
    # Invalidate caches for all affected classes
    affected_classes = set(s.class_id for s in students if s.class_id)
    for cid in affected_classes:
        embedding_cache.invalidate(cid)
        
    return results


from beanie import PydanticObjectId

@router.put("/{sid}", response_model=StudentResponse)
async def update_student(sid: str, req: StudentUpdate, _: User = Depends(require_admin)):
    obj_id = PydanticObjectId(sid)
    student = await Student.get(obj_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    if req.name is not None:
        student.name = req.name
    if req.student_id is not None:
        if await Student.find_one(Student.student_id == req.student_id, Student.id != obj_id):
            raise HTTPException(status_code=400, detail="Student ID already exists")
        student.student_id = req.student_id
    if req.roll_no is not None:
        student.roll_no = req.roll_no
    if req.division is not None:
        student.division = req.division
    if req.semester is not None:
        student.semester = req.semester
    if req.class_id is not None:
        if not await Class.get(req.class_id):
            raise HTTPException(status_code=404, detail="Class not found")
        student.class_id = req.class_id
    
    student.updated_at = get_local_now()
    await student.save()
    embedding_cache.invalidate(student.class_id)
    
    cls = await Class.get(student.class_id)
    return StudentResponse(
        id=str(student.id), name=student.name, student_id=student.student_id, class_id=student.class_id,
        roll_no=student.roll_no, semester=student.semester, division=student.division,
        class_name=cls.name if cls else None,
        photo_url=student.photo_url, has_embedding=student.embedding is not None and student.embedding != "[]",
        created_at=student.created_at, updated_at=student.updated_at
    )


@router.delete("/{sid}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_student(sid: str, _: User = Depends(require_admin)):
    student = await Student.get(sid)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    class_id = student.class_id
    await student.delete()
    embedding_cache.invalidate(class_id)


@router.post("/{sid}/images", response_model=StudentResponse)
async def add_student_images(sid: str, images: list[UploadFile] = File(...), _: User = Depends(require_admin)):
    student = await Student.get(sid)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
        
    existing_embeddings = json.loads(student.embedding) if student.embedding else []
    student_upload_dir = os.path.join(UPLOAD_DIR, student.student_id)
    os.makedirs(student_upload_dir, exist_ok=True)
    existing_files = len([f for f in os.listdir(student_upload_dir) if f.startswith("face_")])
    
    for i, img_file in enumerate(images):
        if not img_file.content_type or not img_file.content_type.startswith("image/"):
            continue
        file_idx = existing_files + i
        file_path = os.path.join(student_upload_dir, f"face_{file_idx}.jpg")
        content = await img_file.read()
        if len(content) > 5 * 1024 * 1024:
            continue
        with open(file_path, "wb") as f:
            f.write(content)
        try:
            from ai.face_encoder import extract_embeddings_from_file
            face_embeddings = extract_embeddings_from_file(file_path)
            existing_embeddings.extend(face_embeddings)
        except Exception as e:
            print(f"Warning: Could not extract embedding from image {i}: {e}")
            
    student.embedding = json.dumps(existing_embeddings)
    student.updated_at = get_local_now()
    await student.save()
    embedding_cache.invalidate(student.class_id)
    
    cls = await Class.get(student.class_id)
    return StudentResponse(
        id=str(student.id), name=student.name, student_id=student.student_id, class_id=student.class_id,
        roll_no=student.roll_no, semester=student.semester, division=student.division,
        class_name=cls.name if cls else None,
        photo_url=student.photo_url, has_embedding=len(existing_embeddings) > 0,
        created_at=student.created_at, updated_at=student.updated_at
    )
