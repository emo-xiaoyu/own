"""盲袋抽卡：稀有度权重与原版宝可梦 + 数码宝贝双宇宙卡池的唯一来源。

- 宝可梦卡池：`app/data/pokemon_pools.json`（series = all / gen1~gen9，id 为全国图鉴号如 "25"）
- 数码宝贝卡池：`app/data/digimon_pools.json`（series = digi_all / digi_vaccine / digi_data / digi_virus / digi_free / digi_ultimate，id 带前缀如 "dm:agumon"）
"""

from __future__ import annotations

import json
import random
from pathlib import Path

RARITY_ORDER: tuple[str, ...] = ("n", "r", "sr", "ssr", "ur", "hidden")

WEIGHTS: dict[str, float] = {
    "n": 56.0,
    "r": 26.0,
    "sr": 12.0,
    "ssr": 5.0,
    "ur": 1.2,
    "hidden": 0.25,
}

NIGHT_START_HOUR = 20
NIGHT_END_HOUR = 4
NIGHT_BOOST: dict[str, float] = {"sr": 1.6, "ssr": 1.8, "ur": 2.2, "hidden": 2.0}

CARDS_PER_BAG = 4
PITY_FROM = "n"
PITY_TO = "r"

_DATA_DIR = Path(__file__).resolve().parent.parent / "data"
_POKEMON_POOLS_FILE = _DATA_DIR / "pokemon_pools.json"
_DIGIMON_POOLS_FILE = _DATA_DIR / "digimon_pools.json"

PoolMap = dict[str, tuple[str, ...]]


def _load_all_pools() -> tuple[PoolMap, dict[str, PoolMap]]:
    empty: PoolMap = {r: () for r in RARITY_ORDER}
    pokemon_all: PoolMap = dict(empty)
    series_pools: dict[str, PoolMap] = {}

    if _POKEMON_POOLS_FILE.exists():
        raw = json.loads(_POKEMON_POOLS_FILE.read_text(encoding="utf-8"))
        pokemon_all = {r: tuple(raw["all"].get(r, ())) for r in RARITY_ORDER}
        for key, val in raw.get("series", {}).items():
            series_pools[key] = {r: tuple(val.get(r, ())) for r in RARITY_ORDER}

    if _DIGIMON_POOLS_FILE.exists():
        raw_dm = json.loads(_DIGIMON_POOLS_FILE.read_text(encoding="utf-8"))
        series_pools["digi_all"] = {r: tuple(raw_dm["digi_all"].get(r, ())) for r in RARITY_ORDER}
        for key, val in raw_dm.get("series", {}).items():
            series_pools[key] = {r: tuple(val.get(r, ())) for r in RARITY_ORDER}

    return pokemon_all, series_pools


POOLS, SERIES_POOLS = _load_all_pools()
ALL_SPRITE_IDS: tuple[str, ...] = tuple(
    dict.fromkeys(
        [s for r in RARITY_ORDER for s in POOLS[r]]
        + [s for r in RARITY_ORDER for s in SERIES_POOLS.get("digi_all", {}).get(r, ())]
    )
)


def pools_for(series: str = "all") -> PoolMap:
    """按卡包系列返回各稀有度池（支持宝可梦 all/gen1~gen9 与数码宝贝 digi_*）。"""
    global POOLS, SERIES_POOLS
    # 若数码宝贝池文件是在进程启动后生成的，动态热加载一次
    if series.startswith("digi_") and series not in SERIES_POOLS and _DIGIMON_POOLS_FILE.exists():
        POOLS, SERIES_POOLS = _load_all_pools()
    if series and series in SERIES_POOLS:
        return SERIES_POOLS[series]
    return POOLS


def weights_for(night: bool, pools: PoolMap | None = None) -> dict[str, float]:
    active = pools or POOLS
    out: dict[str, float] = {}
    for key, value in WEIGHTS.items():
        if not active.get(key):
            out[key] = 0.0
        else:
            out[key] = value * (NIGHT_BOOST.get(key, 1.0) if night else 1.0)
    return out


def _pick_rarity(rng: random.Random, night: bool, pools: PoolMap) -> str:
    weights = weights_for(night, pools)
    total = sum(weights.values())
    if total <= 0:
        return next((k for k in RARITY_ORDER if pools.get(k)), RARITY_ORDER[0])
    roll = rng.random() * total
    for key in RARITY_ORDER:
        roll -= weights[key]
        if roll <= 0 and pools.get(key):
            return key
    return next((k for k in RARITY_ORDER if pools.get(k)), RARITY_ORDER[0])


def draw_bag(
    seed: str | None = None,
    night: bool = False,
    series: str = "all",
) -> list[tuple[str, str]]:
    """抽一袋，返回 [(sprite_id, rarity)]；同一袋内不重复。"""
    rng: random.Random = random.Random(seed) if seed is not None else random.SystemRandom()
    active_pools = pools_for(series)

    used: set[str] = set()
    picks: list[tuple[str, str]] = []

    for _ in range(CARDS_PER_BAG):
        rarity = _pick_rarity(rng, night, active_pools)
        candidates = active_pools[rarity]
        if not candidates:
            continue
        pool = [s for s in candidates if s not in used] or list(candidates)
        sprite = rng.choice(pool)
        used.add(sprite)
        picks.append((sprite, rarity))

    if picks and all(rarity == PITY_FROM for _, rarity in picks) and active_pools.get(PITY_TO):
        spare = [s for s in active_pools[PITY_TO] if s not in used]
        if spare:
            picks[-1] = (rng.choice(spare), PITY_TO)

    return picks
