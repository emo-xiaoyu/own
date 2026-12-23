"""P2 云端中转站 API：跨设备剪贴板、私有文件上传下载、书签与一键转存 RAG 知识库。"""

import logging
import mimetypes
import uuid
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, get_current_user_media, get_db
from app.models.note import Note
from app.models.vault import VaultItem
from app.services import knowledge_service

logger = logging.getLogger("uvicorn.error")

router = APIRouter(prefix="/vault", tags=["vault"])

VAULT_DIR = Path(__file__).resolve().parents[2] / "storage" / "vault"
VAULT_DIR.mkdir(parents=True, exist_ok=True)
MAX_UPLOAD_BYTES = 50 * 1024 * 1024  # 50 MB
TEXT_EXTS = {
    ".md", ".markdown", ".txt", ".json", ".yaml", ".yml", ".toml", ".csv",
    ".py", ".ts", ".tsx", ".js", ".jsx", ".html", ".css", ".sql", ".sh", ".xml", ".log",
}


class VaultClipIn(BaseModel):
    kind: str = Field(default="clip", pattern="^(clip|bookmark)$")
    title: str = Field(default="", max_length=240)
    content_text: str = Field(min_length=1, max_length=50000)
    pinned: bool = False


class VaultUpdateIn(BaseModel):
    title: str | None = Field(default=None, max_length=240)
    content_text: str | None = Field(default=None, max_length=50000)
    pinned: bool | None = None


class VaultItemOut(BaseModel):
    id: int
    kind: str
    title: str
    content_text: str
    file_name: str
    mime_type: str
    size_bytes: int
    pinned: bool
    indexed_note_id: int | None
    download_url: str
    created_at: datetime
    updated_at: datetime


def _to_out(row: VaultItem) -> VaultItemOut:
    return VaultItemOut(
        id=row.id,
        kind=row.kind,
        title=row.title,
        content_text=row.content_text,
        file_name=row.file_name,
        mime_type=row.mime_type,
        size_bytes=row.size_bytes,
        pinned=row.pinned,
        indexed_note_id=row.indexed_note_id,
        download_url=f"/api/vault/{row.id}/download" if row.storage_name else "",
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


def _safe_filename(name: str) -> str:
    clean = Path(name or "file.bin").name.strip()
    return clean[:200] or "file.bin"


@router.get("", response_model=list[VaultItemOut])
async def list_vault(
    kind: str | None = Query(default=None, pattern="^(clip|file|bookmark)$"),
    q: str = Query(default="", max_length=200),
    limit: int = Query(default=60, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    stmt = select(VaultItem).order_by(VaultItem.pinned.desc(), VaultItem.updated_at.desc()).limit(limit)
    if kind:
        stmt = stmt.where(VaultItem.kind == kind)
    if q.strip():
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                VaultItem.title.ilike(like),
                VaultItem.content_text.ilike(like),
                VaultItem.file_name.ilike(like),
            )
        )
    rows = (await db.scalars(stmt)).all()
    return [_to_out(r) for r in rows]


@router.post("/clips", response_model=VaultItemOut, status_code=status.HTTP_201_CREATED)
async def create_clip_or_bookmark(
    body: VaultClipIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    text = body.content_text.strip()
    title = body.title.strip()
    if not title:
        first_line = text.splitlines()[0].strip()
        title = first_line[:80] if first_line else ("云端书签" if body.kind == "bookmark" else "云端剪贴板")
    row = VaultItem(
        kind=body.kind,
        title=title[:240],
        content_text=text,
        pinned=body.pinned,
        size_bytes=len(text.encode("utf-8")),
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return _to_out(row)


@router.post("/upload", response_model=VaultItemOut, status_code=status.HTTP_201_CREATED)
async def upload_vault_file(
    request: Request,
    filename: str = Query(default="upload.bin", max_length=200),
    title: str = Query(default="", max_length=240),
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    raw = await request.body()
    if not raw:
        raise HTTPException(status_code=400, detail="上传文件为空")
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="文件超过 50MB 上限")

    clean_name = _safe_filename(filename)
    ext = Path(clean_name).suffix.lower()
    storage_name = f"vault_{uuid.uuid4().hex[:12]}{ext}"
    target = VAULT_DIR / storage_name
    target.write_bytes(raw)

    mime, _ = mimetypes.guess_type(clean_name)
    mime_type = mime or request.headers.get("content-type", "application/octet-stream").split(";")[0]

    preview_text = ""
    if ext in TEXT_EXTS or mime_type.startswith("text/"):
        try:
            preview_text = raw.decode("utf-8", errors="ignore")[:20000]
        except Exception:
            preview_text = ""

    row = VaultItem(
        kind="file",
        title=(title.strip() or clean_name)[:240],
        content_text=preview_text,
        file_name=clean_name,
        storage_name=storage_name,
        mime_type=mime_type[:120],
        size_bytes=len(raw),
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return _to_out(row)


@router.get("/{item_id}/download")
async def download_vault_file(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user_media),
):
    row = await db.get(VaultItem, item_id)
    if not row or not row.storage_name:
        raise HTTPException(status_code=404, detail="文件不存在")
    target = VAULT_DIR / Path(row.storage_name).name
    if not target.is_file():
        raise HTTPException(status_code=404, detail="磁盘文件已不存在")
    return FileResponse(
        target,
        media_type=row.mime_type or "application/octet-stream",
        filename=row.file_name or target.name,
    )


@router.patch("/{item_id}", response_model=VaultItemOut)
async def update_vault_item(
    item_id: int,
    body: VaultUpdateIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    row = await db.get(VaultItem, item_id)
    if not row:
        raise HTTPException(status_code=404, detail="条目不存在")
    if body.title is not None:
        row.title = body.title.strip()[:240]
    if body.content_text is not None:
        row.content_text = body.content_text
        if row.kind != "file":
            row.size_bytes = len(body.content_text.encode("utf-8"))
    if body.pinned is not None:
        row.pinned = body.pinned
    await db.commit()
    await db.refresh(row)
    return _to_out(row)


@router.post("/{item_id}/to-note")
async def convert_vault_to_note(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    """将云端剪贴板、书签或文本文件内容一键沉淀为知识库笔记，并自动同步 RAG 索引。"""
    row = await db.get(VaultItem, item_id)
    if not row:
        raise HTTPException(status_code=404, detail="条目不存在")
    body_md = (row.content_text or "").strip()
    if not body_md:
        if row.file_name:
            body_md = f"附件文件：`{row.file_name}`（{row.size_bytes} bytes）"
        else:
            raise HTTPException(status_code=400, detail="该条目没有可沉淀的文本内容")

    tag_map = {"clip": "云端剪贴板", "bookmark": "书签沉淀", "file": "云端文件"}
    note = Note(
        title=(row.title or row.file_name or "中转站沉淀")[:200],
        content_md=body_md,
        tags=[tag_map.get(row.kind, "云端中转站")],
        is_public=False,
    )
    db.add(note)
    await db.commit()
    await db.refresh(note)

    row.indexed_note_id = note.id
    await db.commit()

    try:
        await knowledge_service.index_note_safe(note)
    except Exception as e:  # noqa: BLE001
        logger.warning("[vault] 转存笔记后 RAG 索引失败：%s", e)

    return {
        "note_id": note.id,
        "title": note.title,
        "message": f"已沉淀为笔记《{note.title}》（#{note.id}）并同步知识库索引",
    }


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_vault_item(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    row = await db.get(VaultItem, item_id)
    if not row:
        raise HTTPException(status_code=404, detail="条目不存在")
    if row.storage_name:
        target = VAULT_DIR / Path(row.storage_name).name
        try:
            target.unlink(missing_ok=True)
        except Exception:
            pass
    await db.delete(row)
    await db.commit()
