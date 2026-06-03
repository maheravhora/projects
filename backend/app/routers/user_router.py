from fastapi import APIRouter, Depends, HTTPException, status
from app.models import User, Class
from app.schemas import UserResponse, UserCreate
from app.auth import require_admin, hash_password

router = APIRouter(prefix="/api/users", tags=["User Management"])


@router.get("", response_model=list[UserResponse])
async def list_users(_: User = Depends(require_admin)):
    users = await User.find_all().sort(-User.created_at).to_list()
    response = []
    for u in users:
        class_names = []
        if u.class_ids:
            for cid in u.class_ids:
                cls = await Class.get(cid)
                if cls:
                    class_names.append(f"{cls.name} - {cls.division}")
        
        response.append(UserResponse(
            id=str(u.id), 
            username=u.username, 
            email=u.email, 
            role=u.role,
            class_ids=u.class_ids, 
            class_names=class_names, 
            created_at=u.created_at
        ))
    return response


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(req: UserCreate, _: User = Depends(require_admin)):
    if await User.find_one(User.username == req.username):
        raise HTTPException(status_code=400, detail="Username already taken")
    if await User.find_one(User.email == req.email):
        raise HTTPException(status_code=400, detail="Email already registered")
    
    if req.role not in ("admin", "user"):
        raise HTTPException(status_code=400, detail="Role must be 'admin' or 'user'")
    
    user = User(
        username=req.username, 
        email=req.email, 
        password_hash=hash_password(req.password), 
        role=req.role
    )
    await user.insert()
    return UserResponse(
        id=str(user.id), 
        username=user.username, 
        email=user.email, 
        role=user.role,
        class_ids=user.class_ids, 
        created_at=user.created_at
    )


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(user_id: str, admin: User = Depends(require_admin)):
    if user_id == str(admin.id):
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    
    user = await User.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    await user.delete()
