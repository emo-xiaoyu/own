"""盲袋抽卡：稀有度权重与精灵池的唯一来源。

前端 `src/lib/blindbag/spirits.ts` 只持有造型数据，id 必须与这里一一对应；
概率与池子只在此处定义，前端无法篡改。
"""

from __future__ import annotations

import random

# 稀有度 -> 该档位全部精灵 id（每只 = 一条进化线，造型图在前端按 id 渲染）
POOLS: dict[str, tuple[str, ...]] = {
    "n": ("mush", "crab", "frog", "g01", "g02", "g03", "g04", "g05", "g06", "g07", "g08", "g09", "g10", "g11", "g12", "g13", "g14", "g15", "g16", "g17", "g18", "g19", "g20", "g21", "g22", "g23", "g24", "g25", "g26", "g27"),
    "r": ("pet", "sea", "rock", "odd", "g28", "g29", "g30", "g31", "g32", "g33", "g34", "g35", "g36", "g37", "g38", "g39", "g40", "g41", "g42", "g43", "g44", "g45", "g46", "g47", "g48", "g49", "g50", "g51", "g52", "g53"),
    "sr": ("gear", "chef", "g54", "g55", "g56", "g57", "g58", "g59", "g60", "g61", "g62", "g63", "g64", "g65", "g66", "g67", "g68", "g69", "g70", "g71"),
    "ssr": ("shade", "g72", "g73", "g74", "g75", "g76", "g77", "g78", "g79", "g80", "g81", "g82"),
    "ur": ("armor", "g83", "g84", "g85", "g86"),
    "hidden": ("hidden", "g87", "g88"),
}

# 各档权重（总和 100.45，按比例归一，不必凑整）
WEIGHTS: dict[str, float] = {
    "n": 56.0,
    "r": 26.0,
    "sr": 12.0,
    "ssr": 5.0,
    "ur": 1.2,
    "hidden": 0.25,
}

RARITY_ORDER: tuple[str, ...] = ("n", "r", "sr", "ssr", "ur", "hidden")

# 夜行时段（20:00-次日 4:00）高罕权重上调；夜行精灵白天几乎抽不到
NIGHT_START_HOUR = 20
NIGHT_END_HOUR = 4
NIGHT_BOOST: dict[str, float] = {"sr": 1.6, "ssr": 1.8, "ur": 2.2, "hidden": 2.0}

# 一袋四张
CARDS_PER_BAG = 4
# 四张全 N 时，把最后一张保底提到 R
PITY_FROM = "n"
PITY_TO = "r"

ALL_SPRITE_IDS: tuple[str, ...] = tuple(s for r in RARITY_ORDER for s in POOLS[r])


def weights_for(night: bool) -> dict[str, float]:
    """夜间时段高罕档权重上调，其余不变。"""
    if not night:
        return dict(WEIGHTS)
    return {
        key: value * NIGHT_BOOST.get(key, 1.0) for key, value in WEIGHTS.items()
    }


def _pick_rarity(rng: random.Random, night: bool = False) -> str:
    weights = weights_for(night)
    roll = rng.random() * sum(weights.values())
    for key in RARITY_ORDER:
        roll -= weights[key]
        if roll <= 0:
            return key
    return RARITY_ORDER[0]


def draw_bag(seed: str | None = None, night: bool = False) -> list[tuple[str, str]]:
    """抽一袋，返回 [(sprite_id, rarity)]；同一袋内精灵不重复。

    seed 仅供测试复现，线上走 SystemRandom（不依赖可预测的 PRNG 状态）。
    """
    rng: random.Random = random.Random(seed) if seed is not None else random.SystemRandom()

    used: set[str] = set()
    picks: list[tuple[str, str]] = []

    for _ in range(CARDS_PER_BAG):
        rarity = _pick_rarity(rng, night)
        # 同档位已抽完才允许重复，避免重复 id 出现在一袋里
        pool = [s for s in POOLS[rarity] if s not in used] or list(POOLS[rarity])
        sprite = rng.choice(pool)
        used.add(sprite)
        picks.append((sprite, rarity))

    if all(rarity == PITY_FROM for _, rarity in picks):
        spare = [s for s in POOLS[PITY_TO] if s not in used]
        if spare:
            picks[-1] = (rng.choice(spare), PITY_TO)

    return picks
