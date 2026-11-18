from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.services import knowledge_service

router = APIRouter(prefix="/knowledge", tags=["knowledge"])


class ReindexOut(BaseModel):
    available: bool
    notes: int
    posts: int
    chunks: int
    errors: int = 0


@router.post("/reindex", response_model=ReindexOut)
async def reindex(
    _user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """全量重建知识库向量索引（笔记 + 已发布文章）。"""
    return ReindexOut(**(await knowledge_service.reindex_all(db)))
