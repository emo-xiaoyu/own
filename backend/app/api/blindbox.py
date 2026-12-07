"""公开区彩蛋：盲袋抽卡。

没有登录态——个人收藏存在访客本地，这里只维护**全站**的集体进度：
一共被拆了多少袋、哪些精灵已经被抽到过、最近掉落了什么。
随机数在服务端产生，前端只拿结果。
"""

import secrets
from datetime import date, datetime

from fastapi import APIRouter, Body, Depends, Header, HTTPException, status
from sqlalchemy import distinct, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.blindbox import BlindboxDraw
from app.schemas.blindbox import (
    BlindboxStatsOut,
    DrawCardOut,
    DrawOut,
    DrawRequest,
    MineItemOut,
    MineOut,
    RecentBatchOut,
)
from app.services.blindbox import (
    ALL_SPRITE_IDS,
    NIGHT_END_HOUR,
    NIGHT_START_HOUR,
    RARITY_ORDER,
    draw_bag,
)

router = APIRouter(prefix="/blindbox", tags=["blindbox"])

# 每人（匿名标识）每天可拆的袋数
DAILY_LIMIT = 30
# 全站「最近掉落」展示几袋
RECENT_BAGS = 6


def _is_night() -> bool:
    """夜行时段：20:00 - 次日 4:00。"""
    hour = datetime.now().hour
    return hour >= NIGHT_START_HOUR or hour < NIGHT_END_HOUR


async def _load_stats(db: AsyncSession) -> BlindboxStatsOut:
    total_bags = (
        await db.scalar(select(func.count(distinct(BlindboxDraw.batch))))
    ) or 0
    total_cards = (await db.scalar(select(func.count(BlindboxDraw.id)))) or 0

    by_rarity = {key: 0 for key in RARITY_ORDER}
    rows = await db.execute(
        select(BlindboxDraw.rarity, func.count(BlindboxDraw.id)).group_by(
            BlindboxDraw.rarity
        )
    )
    for rarity, count in rows.all():
        by_rarity[rarity] = count

    collected = sorted(
        (await db.scalars(select(BlindboxDraw.sprite_id).distinct())).all()
    )

    # 最近几袋：先按 batch 聚合取时间倒序，再一次性拿这些 batch 的牌
    batches = (
        await db.execute(
            select(BlindboxDraw.batch, func.max(BlindboxDraw.created_at).label("at"))
            .group_by(BlindboxDraw.batch)
            .order_by(func.max(BlindboxDraw.created_at).desc())
            .limit(RECENT_BAGS)
        )
    ).all()

    recent: list[RecentBatchOut] = []
    if batches:
        batch_ids = [b for b, _ in batches]
        at_map = {b: at for b, at in batches}
        cards = (
            await db.scalars(
                select(BlindboxDraw)
                .where(BlindboxDraw.batch.in_(batch_ids))
                .order_by(BlindboxDraw.id.asc())
            )
        ).all()
        grouped: dict[str, list[DrawCardOut]] = {b: [] for b in batch_ids}
        for card in cards:
            grouped[card.batch].append(
                DrawCardOut(sprite_id=card.sprite_id, rarity=card.rarity)
            )
        for batch_id in batch_ids:
            recent.append(
                RecentBatchOut(
                    at=at_map[batch_id] or datetime.now(), cards=grouped[batch_id]
                )
            )

    return BlindboxStatsOut(
        total_bags=total_bags,
        total_cards=total_cards,
        collected=collected,
        by_rarity=by_rarity,
        recent=recent,
    )


@router.get("/stats", response_model=BlindboxStatsOut)
async def read_stats(db: AsyncSession = Depends(get_db)):
    return await _load_stats(db)


@router.post("/draw", response_model=DrawOut)
async def draw(
    payload: DrawRequest | None = Body(default=None),
    x_client_key: str | None = Header(default=None, alias="X-Client-Key"),
    db: AsyncSession = Depends(get_db),
):
    client_key = (x_client_key or (payload.client_key if payload else "") or "")[:64]
    today = date.today()

    used = 0
    if client_key:
        used = (
            await db.scalar(
                select(func.count(distinct(BlindboxDraw.batch))).where(
                    BlindboxDraw.client_key == client_key,
                    BlindboxDraw.draw_day == today,
                )
            )
        ) or 0
        if used >= DAILY_LIMIT:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"今天已经拆了 {DAILY_LIMIT} 袋，明天再来",
            )

    batch = secrets.token_hex(8)
    night = _is_night()
    series = (payload.series if payload else "all") or "all"
    picks = draw_bag(night=night, series=series)

    db.add_all(
        [
            BlindboxDraw(
                batch=batch,
                sprite_id=sprite_id,
                rarity=rarity,
                client_key=client_key,
                draw_day=today,
            )
            for sprite_id, rarity in picks
        ]
    )
    await db.commit()

    return DrawOut(
        batch=batch,
        cards=[DrawCardOut(sprite_id=s, rarity=r) for s, r in picks],
        remaining=max(0, DAILY_LIMIT - used - 1) if client_key else DAILY_LIMIT,
        night=night,
        stats=await _load_stats(db),
    )


@router.get("/catalog", response_model=list[str])
async def read_catalog():
    """精灵 id 清单，方便前端自检两边是否漂移。"""
    return list(ALL_SPRITE_IDS)


@router.get("/mine", response_model=MineOut)
async def read_mine(
    x_client_key: str | None = Header(default=None, alias="X-Client-Key"),
    db: AsyncSession = Depends(get_db),
):
    """我的抽卡历史（按匿名 client_key）：每只精灵抽到几次、第一次何时。养成系统数据源。"""
    key = (x_client_key or "")[:64]
    if not key:
        return MineOut(items=[])
    rows = await db.execute(
        select(
            BlindboxDraw.sprite_id,
            func.count(BlindboxDraw.id),
            func.min(BlindboxDraw.created_at),
        )
        .where(BlindboxDraw.client_key == key)
        .group_by(BlindboxDraw.sprite_id)
    )
    items = [
        MineItemOut(sprite_id=sprite_id, draws=count, first_at=first_at or datetime.now())
        for sprite_id, count, first_at in rows.all()
    ]
    return MineOut(items=items)
