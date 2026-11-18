from sqlalchemy import func, select

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.user import User


async def seed() -> None:
    """首次启动时用环境变量创建管理员账号（单用户系统）。"""
    async with SessionLocal() as db:
        count = await db.scalar(select(func.count()).select_from(User))
        if count:
            return
        db.add(
            User(
                username=settings.admin_username,
                password_hash=hash_password(settings.admin_password),
            )
        )
        await db.commit()
