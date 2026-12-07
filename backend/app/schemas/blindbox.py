from datetime import datetime

from pydantic import BaseModel, Field


class DrawRequest(BaseModel):
    """可选：没有登录态，用 localStorage 生成的匿名串做限频；series 可选全世代或指定 gen1~gen9 卡包。"""

    client_key: str = Field(default="", max_length=64)
    series: str = Field(default="all", max_length=16)


class DrawCardOut(BaseModel):
    sprite_id: str
    rarity: str


class RecentBatchOut(BaseModel):
    at: datetime
    cards: list[DrawCardOut]


class BlindboxStatsOut(BaseModel):
    total_bags: int
    total_cards: int
    collected: list[str]
    by_rarity: dict[str, int]
    recent: list[RecentBatchOut]


class DrawOut(BaseModel):
    batch: str
    cards: list[DrawCardOut]
    remaining: int
    # 是否命中夜行时段（此时高罕权重上调，前端据此提示）
    night: bool = False
    stats: BlindboxStatsOut


class MineItemOut(BaseModel):
    """某个匿名访客（client_key）抽到过的精灵汇总：养成系统按它算成长值。"""

    sprite_id: str
    draws: int
    first_at: datetime


class MineOut(BaseModel):
    items: list[MineItemOut]
