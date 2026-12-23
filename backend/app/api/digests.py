import json
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, get_db
from app.models.digest import Digest
from app.services.digest_service import generate_and_save_digest

router = APIRouter(prefix="/digests", tags=["digests"])


class DigestGenerateIn(BaseModel):
    kind: str = Field(default="daily", pattern="^(daily|weekly|custom)$")
    days: int = Field(default=1, ge=1, le=90)


class DigestOut(BaseModel):
    id: int
    kind: str
    title: str
    period_start: datetime
    period_end: datetime
    summary_md: str
    stats: dict
    created_at: datetime


def _to_out(row: Digest) -> DigestOut:
    try:
        stats = json.loads(row.stats_json or "{}")
    except json.JSONDecodeError:
        stats = {}
    return DigestOut(
        id=row.id,
        kind=row.kind,
        title=row.title,
        period_start=row.period_start,
        period_end=row.period_end,
        summary_md=row.summary_md,
        stats=stats,
        created_at=row.created_at,
    )


@router.get("", response_model=list[DigestOut])
async def list_digests(
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    rows = (await db.scalars(select(Digest).order_by(Digest.created_at.desc()).limit(40))).all()
    return [_to_out(r) for r in rows]


@router.post("/generate", response_model=DigestOut, status_code=status.HTTP_201_CREATED)
async def generate_digest(
    body: DigestGenerateIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    digest = await generate_and_save_digest(db, kind=body.kind, days=body.days)
    return _to_out(digest)


@router.delete("/{digest_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_digest(
    digest_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    row = await db.get(Digest, digest_id)
    if not row:
        raise HTTPException(status_code=404, detail="复盘记录不存在")
    await db.delete(row)
    await db.commit()
