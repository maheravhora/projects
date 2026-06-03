from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Dict
from app.models import User, Class
from app.schemas import SignupRequest, LoginRequest, TokenResponse, UserResponse, UserAccessUpdate
from app.auth import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/signup", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def signup(req: SignupRequest):
    if await User.find_one(User.username == req.username):
        raise HTTPException(status_code=400, detail="Username already taken")
    if await User.find_one(User.email == req.email):
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        username=req.username, 
        email=req.email, 
        password_hash=hash_password(req.password), 
        role="user"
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


@router.post("/login", response_model=TokenResponse)
async def login(req: LoginRequest):
    user = await User.find_one(User.username == req.username)
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password")
    
    token = create_access_token(data={"user_id": str(user.id), "role": user.role, "class_ids": user.class_ids})
    return TokenResponse(
        access_token=token, 
        role=user.role, 
        user_id=str(user.id), 
        class_ids=user.class_ids, 
        username=user.username
    )


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    class_names = []
    if current_user.class_ids:
        for cid in current_user.class_ids:
            cls = await Class.get(cid)
            if cls:
                class_names.append(f"{cls.name} (Sem {cls.semester}-{cls.division})")
            
    return UserResponse(
        id=str(current_user.id), 
        username=current_user.username, 
        email=current_user.email,
        role=current_user.role, 
        class_ids=current_user.class_ids, 
        class_names=class_names,
        created_at=current_user.created_at
    )

@router.get("/users", response_model=List[UserResponse])
async def list_users(_: User = Depends(get_current_user)):
    users = await User.find_all().to_list()
    res = []
    for u in users:
        res.append(UserResponse(
            id=str(u.id), username=u.username, email=u.email, role=u.role,
            access_permissions=u.access_permissions, class_ids=u.class_ids,
            created_at=u.created_at
        ))
    return res

@router.put("/users/{user_id}/access", response_model=UserResponse)
async def update_user_access(user_id: str, req: UserAccessUpdate, _: User = Depends(get_current_user)):
    user = await User.get(user_id)
    if not user: raise HTTPException(status_code=404, detail="User not found")
    user.access_permissions = req.access_permissions
    await user.save()
    return UserResponse(
        id=str(user.id), username=user.username, email=user.email, role=user.role,
        access_permissions=user.access_permissions, class_ids=user.class_ids,
        created_at=user.created_at
    )

@router.patch("/users/{user_id}", response_model=UserResponse)
async def patch_user(user_id: str, req_data: Dict, _: User = Depends(get_current_user)):
    user = await User.get(user_id)
    if not user: raise HTTPException(status_code=404, detail="User not found")
    
    if "role" in req_data:
        user.role = req_data["role"]
    if "class_ids" in req_data:
        user.class_ids = req_data["class_ids"]
    if "access_permissions" in req_data:
        user.access_permissions = req_data["access_permissions"]
        
    await user.save()
    return UserResponse(
        id=str(user.id), username=user.username, email=user.email, role=user.role,
        access_permissions=user.access_permissions, class_ids=user.class_ids,
        created_at=user.created_at
    )
