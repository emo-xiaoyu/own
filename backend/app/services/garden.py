"""话园玩法的服务端规则：作物名录、生长阶段、随机品种。"""

import math
import secrets
from datetime import datetime, timezone

# 与前端 crops.tsx 的物种 id 保持一致
SPECIES = [
    "strawberry", "apple", "cherry", "mandarin", "grape", "peach",
    "tomato", "carrot", "eggplant", "pumpkin", "corn", "chili",
    "sunflower", "tulip", "rose", "daisy", "dandelion", "lavender",
]

# 生长阶段（小时区间，左闭右开）：发芽 → 生长 → 开花 → 成熟可收获（一天成熟）
READY_AFTER_HOURS = 24
STAGE_BOUNDS = (("sprout", 8), ("grow", 16), ("bloom", 24))

# 花园同时在长的作物上限；满了就等收获腾地
GARDEN_CAPACITY = 36
# 每个访客（匿名标识）每天可种多少颗
DAILY_PLANT_LIMIT = 5


def as_utc(dt: datetime) -> datetime:
    """SQLite 会丢掉时区（存的是 UTC 裸值），PG 原生带时区——统一折成 aware UTC。"""
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


def random_species() -> str:
    return secrets.choice(SPECIES)


def stage_of(planted_at: datetime, now: datetime | None = None) -> tuple[str, int]:
    """返回 (阶段, 距成熟剩余小时)。ready 时剩余为 0。"""
    now = now or datetime.now(timezone.utc)
    elapsed = (now - as_utc(planted_at)).total_seconds() / 3600
    for name, upper in STAGE_BOUNDS:
        if elapsed < upper:
            return name, max(1, math.ceil(READY_AFTER_HOURS - elapsed))
    return "ready", 0


def is_ready(planted_at: datetime, now: datetime | None = None) -> bool:
    return stage_of(planted_at, now)[0] == "ready"
