"""每日名言接口（公开，首页展示）。

- GET  /quotes/today   拿今日当前名言；当天第一次访问自动生成第 1 条
- POST /quotes/refresh 换一条：不足 5 条生成新的；集满 5 条后只轮换指针
"""

from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.daily_quote import DailyQuote
from app.schemas.quote import QuoteOut
from app.services import quote_service

router = APIRouter(prefix="/quotes", tags=["quotes"])


async def _today_rows(db: AsyncSession, day) -> list[DailyQuote]:
    stmt = select(DailyQuote).where(DailyQuote.date == day).order_by(DailyQuote.seq)
    return list((await db.scalars(stmt)).all())


async def _current_of(rows: list[DailyQuote]) -> DailyQuote:
    for row in rows:
        if row.is_current:
            return row
    return rows[-1]  # 兜底：没有指针就展示最新一条


def _to_out(day, rows: list[DailyQuote], current: DailyQuote) -> QuoteOut:
    return QuoteOut(
        date=day,
        content=current.content,
        source=current.source,
        seq=current.seq,
        total=len(rows),
        max_per_day=quote_service.MAX_PER_DAY,
        cycling=len(rows) >= quote_service.MAX_PER_DAY,
        from_ai=current.from_ai,
    )


async def _generate_and_append(db: AsyncSession, day, rows: list[DailyQuote]) -> DailyQuote:
    """生成新的一条并置为当前（序号 = 已有条数 + 1）。"""
    existing = [r.content for r in rows]
    content, source, from_ai = await quote_service.compose_quote(day, existing)
    quote = DailyQuote(
        date=day,
        seq=len(rows) + 1,
        content=content,
        source=source or "暖房语料",
        from_ai=from_ai,
        is_current=True,
    )
    for row in rows:
        row.is_current = False
    db.add(quote)
    await db.commit()
    await db.refresh(quote)
    return quote


@router.get("/today", response_model=QuoteOut)
async def today_quote(db: AsyncSession = Depends(get_db)):
    day = datetime.now().date()
    rows = await _today_rows(db, day)
    if not rows:
        current = await _generate_and_append(db, day, rows)
        rows = [current]
    else:
        current = await _current_of(rows)
    return _to_out(day, rows, current)


@router.post("/refresh", response_model=QuoteOut)
async def refresh_quote(db: AsyncSession = Depends(get_db)):
    day = datetime.now().date()
    rows = await _today_rows(db, day)

    if not rows:  # 当天还没生成过：等同 today
        current = await _generate_and_append(db, day, rows)
        return _to_out(day, [current], current)

    if len(rows) < quote_service.MAX_PER_DAY:
        current = await _generate_and_append(db, day, rows)
        rows.append(current)
        return _to_out(day, rows, current)

    # 集满 5 条：不再生成，指针循环 1→2→…→5→1
    current = await _current_of(rows)
    next_seq = current.seq % quote_service.MAX_PER_DAY + 1
    for row in rows:
        row.is_current = row.seq == next_seq
    await db.commit()
    current = await _current_of(rows)
    return _to_out(day, rows, current)
