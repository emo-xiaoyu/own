from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.note import Note
from app.models.user import User
from app.schemas.note import NoteCreate, NoteOut, NoteUpdate
from app.services import knowledge_service

router = APIRouter(prefix="/notes", tags=["notes"])


@router.get("", response_model=list[NoteOut])
async def list_notes(
    q: str | None = None,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Note)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(or_(Note.title.ilike(like), Note.content_md.ilike(like)))
    stmt = stmt.order_by(Note.pinned.desc(), Note.updated_at.desc())
    return (await db.scalars(stmt)).all()


# ---------- 公开接口（无需登录，只返回 is_public=True 的笔记） ----------
# 注意：必须声明在 /{note_id} 之前，否则 "public" 会被当作 note_id 解析


@router.get("/public", response_model=list[NoteOut])
async def list_public_notes(db: AsyncSession = Depends(get_db)):
    stmt = select(Note).where(Note.is_public).order_by(Note.updated_at.desc())
    return (await db.scalars(stmt)).all()


@router.get("/public/{note_id}", response_model=NoteOut)
async def get_public_note(note_id: int, db: AsyncSession = Depends(get_db)):
    note = await db.get(Note, note_id)
    if note is None or not note.is_public:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "笔记不存在或未公开")
    return note


@router.post("", response_model=NoteOut, status_code=status.HTTP_201_CREATED)
async def create_note(
    body: NoteCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    note = Note(**body.model_dump())
    db.add(note)
    await db.commit()
    await db.refresh(note)
    await knowledge_service.index_note_safe(note)
    return note


@router.get("/{note_id}", response_model=NoteOut)
async def get_note(
    note_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    note = await db.get(Note, note_id)
    if note is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "笔记不存在")
    return note


@router.put("/{note_id}", response_model=NoteOut)
async def update_note(
    note_id: int,
    body: NoteUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    note = await db.get(Note, note_id)
    if note is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "笔记不存在")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(note, key, value)
    await db.commit()
    await db.refresh(note)
    await knowledge_service.index_note_safe(note)
    return note


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_note(
    note_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    note = await db.get(Note, note_id)
    if note is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "笔记不存在")
    await db.delete(note)
    await db.commit()
    await knowledge_service.remove_note_safe(note_id)
