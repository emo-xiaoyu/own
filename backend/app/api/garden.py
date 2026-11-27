"""话园：一句话种下，三天成熟，收获进果篮（公开，无需登录）。

- GET  /garden/plants          生长中的作物（品种与内容成熟前保密）
- POST /garden/plant           写一段话种下一颗种子，品种服务端随机
- POST /garden/plants/{id}/harvest   收获成熟作物，揭晓那句话并进果篮
- GET  /garden/basket          果篮：收获过的话，所有人可读
"""

from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.garden_plant import GardenPlant
from app.schemas.garden import BasketItemOut, BasketOut, GardenOut, PlantOut, PlantRequest
from app.services import garden as garden_rules

router = APIRouter(prefix="/garden", tags=["garden"])


def _plant_out(row: GardenPlant) -> PlantOut:
    stage, hours_left = garden_rules.stage_of(row.planted_at)
    ready = stage == "ready"
    return PlantOut(
        id=row.id,
        species=row.species if ready else None,
        message=row.message if ready else None,
        author=row.author,
        stage=stage,
        hours_left=hours_left,
        planted_at=garden_rules.as_utc(row.planted_at),
    )


def _basket_item(row: GardenPlant) -> BasketItemOut:
    return BasketItemOut(
        id=row.id,
        species=row.species,
        message=row.message,
        author=row.author,
        harvested_at=garden_rules.as_utc(row.harvested_at or datetime.now(timezone.utc)),
    )


@router.get("/plants", response_model=GardenOut)
async def list_plants(db: AsyncSession = Depends(get_db)):
    rows = list(
        (
            await db.scalars(
                select(GardenPlant)
                .where(GardenPlant.harvested_at.is_(None))
                .order_by(GardenPlant.planted_at.asc())
                .limit(garden_rules.GARDEN_CAPACITY)
            )
        ).all()
    )
    return GardenOut(capacity=garden_rules.GARDEN_CAPACITY, plants=[_plant_out(r) for r in rows])


@router.post("/plant", response_model=PlantOut, status_code=status.HTTP_201_CREATED)
async def plant_seed(
    payload: PlantRequest,
    db: AsyncSession = Depends(get_db),
    x_client_key: str | None = Header(default=None, alias="X-Client-Key"),
):
    client_key = (x_client_key or "")[:64]

    growing = await db.scalar(
        select(func.count()).select_from(GardenPlant).where(GardenPlant.harvested_at.is_(None))
    )
    if (growing or 0) >= garden_rules.GARDEN_CAPACITY:
        raise HTTPException(status_code=409, detail="园子种满了，等大家收一茬再来")

    if client_key:
        used = await db.scalar(
            select(func.count())
            .select_from(GardenPlant)
            .where(
                GardenPlant.client_key == client_key,
                func.date(GardenPlant.planted_at) == date.today(),
            )
        )
        if (used or 0) >= garden_rules.DAILY_PLANT_LIMIT:
            raise HTTPException(status_code=429, detail=f"今天已经种了 {garden_rules.DAILY_PLANT_LIMIT} 颗，明天再来")

    row = GardenPlant(
        message=payload.message.strip(),
        author=payload.author.strip() or "路过的园丁",
        species=garden_rules.random_species(),
        client_key=client_key,
        planted_at=datetime.now(timezone.utc),
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return _plant_out(row)


@router.post("/plants/{plant_id}/harvest", response_model=BasketItemOut)
async def harvest_plant(
    plant_id: int,
    db: AsyncSession = Depends(get_db),
    x_client_key: str | None = Header(default=None, alias="X-Client-Key"),
):
    _ = x_client_key  # 收获不限人：谁碰到熟果子谁摘
    row = await db.get(GardenPlant, plant_id)
    if not row or row.harvested_at is not None:
        raise HTTPException(status_code=404, detail="这颗果子已经被摘走啦")
    if not garden_rules.is_ready(row.planted_at):
        stage, hours_left = garden_rules.stage_of(row.planted_at)
        raise HTTPException(status_code=409, detail=f"还没熟（{stage}，约 {hours_left} 小时后成熟）")

    row.harvested_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(row)
    return _basket_item(row)


@router.get("/basket", response_model=BasketOut)
async def basket(
    db: AsyncSession = Depends(get_db),
    limit: int = 60,
):
    limit = max(1, min(limit, 200))
    total = await db.scalar(
        select(func.count()).select_from(GardenPlant).where(GardenPlant.harvested_at.is_not(None))
    )
    rows = list(
        (
            await db.scalars(
                select(GardenPlant)
                .where(GardenPlant.harvested_at.is_not(None))
                .order_by(GardenPlant.harvested_at.desc())
                .limit(limit)
            )
        ).all()
    )
    return BasketOut(total=total or 0, items=[_basket_item(r) for r in rows])


@router.delete("/plants/{plant_id}", status_code=status.HTTP_204_NO_CONTENT)
async def uproot_plant(
    plant_id: int,
    db: AsyncSession = Depends(get_db),
    x_client_key: str | None = Header(default=None, alias="X-Client-Key"),
):
    """拔掉自己种下的苗（还没收获的），把地腾出来。只能拔自己种的。"""
    client_key = (x_client_key or "")[:64]
    row = await db.get(GardenPlant, plant_id)
    if not row or row.harvested_at is not None:
        raise HTTPException(status_code=404, detail="找不到这株苗")
    if not client_key or row.client_key != client_key:
        raise HTTPException(status_code=403, detail="只能拔自己种下的苗")
    await db.delete(row)
    await db.commit()
