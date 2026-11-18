import re
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, get_current_user_optional
from app.db.session import get_db
from app.models.post import Post
from app.models.user import User
from app.schemas.post import PostCreate, PostOut, PostUpdate
from app.services import knowledge_service

router = APIRouter(prefix="/posts", tags=["posts"])


def slugify(text: str) -> str:
    """把标题转成 URL 友好的 slug，保留中文与字母数字。"""
    text = re.sub(r"[^\w\s-]", "", text).strip().lower()
    return re.sub(r"[-\s]+", "-", text) or "post"


async def _unique_slug(db: AsyncSession, slug: str, exclude_id: int | None = None) -> str:
    base, seq = slug, 2
    while True:
        stmt = select(Post.id).where(Post.slug == slug)
        if exclude_id is not None:
            stmt = stmt.where(Post.id != exclude_id)
        if (await db.scalar(stmt)) is None:
            return slug
        slug = f"{base}-{seq}"
        seq += 1


@router.get("", response_model=list[PostOut])
async def list_posts(
    tag: str | None = None,
    include_drafts: bool = False,
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """公开列表只返回已发布；include_drafts=true 需登录，返回全部。"""
    if include_drafts and user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "查看草稿需要登录")
    stmt = select(Post).order_by(
        func.coalesce(Post.published_at, Post.created_at).desc()
    )
    if not include_drafts:
        stmt = stmt.where(Post.status == "published")
    posts = list((await db.scalars(stmt)).all())
    if tag:  # 个人规模直接内存过滤，兼容 SQLite 测试
        posts = [p for p in posts if tag in (p.tags or [])]
    return posts


@router.get("/{slug}", response_model=PostOut)
async def get_post(
    slug: str,
    user: User | None = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    post = await db.scalar(select(Post).where(Post.slug == slug))
    if post is None or (post.status != "published" and user is None):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "文章不存在")
    return post


@router.post("", response_model=PostOut, status_code=status.HTTP_201_CREATED)
async def create_post(
    body: PostCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    slug = await _unique_slug(db, body.slug or slugify(body.title))
    post = Post(
        **body.model_dump(exclude={"slug"}),
        slug=slug,
        published_at=datetime.now(timezone.utc) if body.status == "published" else None,
    )
    db.add(post)
    await db.commit()
    await db.refresh(post)
    await knowledge_service.index_post_safe(post)
    return post


@router.put("/{post_id}", response_model=PostOut)
async def update_post(
    post_id: int,
    body: PostUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    post = await db.get(Post, post_id)
    if post is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "文章不存在")
    data = body.model_dump(exclude_unset=True)
    if data.get("slug"):
        data["slug"] = await _unique_slug(db, data["slug"], exclude_id=post.id)
    if data.get("status") == "published" and post.published_at is None:
        post.published_at = datetime.now(timezone.utc)
    for key, value in data.items():
        setattr(post, key, value)
    await db.commit()
    await db.refresh(post)
    await knowledge_service.index_post_safe(post)  # 转草稿时内部会移出索引
    return post


@router.delete("/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_post(
    post_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    post = await db.get(Post, post_id)
    if post is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "文章不存在")
    await db.delete(post)
    await db.commit()
    await knowledge_service.remove_post_safe(post)
