import os
import sys
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import select

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from app.database import init_db
from app.models import User
from app.auth import hash_password


async def seed_admin():
    admin = await User.find_one(User.role == "admin")
    if admin is None:
        admin_user = User(
            username="admin", 
            email="admin@verisight.com",
            password_hash=hash_password("admin123"), 
            role="admin"
        )
        await admin_user.insert()
        print("[OK] Default admin account created (username: admin, password: admin123)")
    else:
        print("[OK] Admin account already exists")


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("[START] Starting Verisight Backend...")
    await init_db()
    print("[OK] MongoDB connected and Beanie initialized")
    await seed_admin()
    yield
    print("[STOP] Shutting down Verisight Backend...")


app = FastAPI(title="Verisight API", description="AI-Powered Attendance System", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

uploads_dir = os.path.join(os.path.dirname(__file__), "..", ".uploads")
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

from app.routers.auth_router import router as auth_router
from app.routers.class_router import router as class_router
from app.routers.class_router import class_requests_router
from app.routers.student_router import router as student_router
from app.routers.attendance_router import router as attendance_router
from app.routers.user_router import router as user_router

app.include_router(auth_router)
app.include_router(class_router)
app.include_router(class_requests_router)
app.include_router(student_router)
app.include_router(attendance_router)
app.include_router(user_router)


@app.get("/")
async def root():
    return {"message": "Verisight API is running", "docs": "/docs"}
