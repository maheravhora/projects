from motor.motor_asyncio import AsyncIOMotorClient
from beanie import init_beanie
from app.config import get_settings

settings = get_settings()

async def init_db():
    client = AsyncIOMotorClient(settings.DATABASE_URL)
    db = client[settings.DATABASE_NAME]
    
    from app.models import User, Class, ClassRequest, Student, Attendance
    
    await init_beanie(
        database=db,
        document_models=[
            User,
            Class,
            ClassRequest,
            Student,
            Attendance
        ]
    )

# Beanie doesn't require the same dependency injection pattern as SQLAlchemy sessions,
# but we might keep a placeholder if routers rely on a 'db' dependency.
async def get_db():
    # With Beanie, we generally access models directly.
    # We yield None just to maintain compatibility with existing router signatures
    # while we refactor them.
    yield None
