import { BASE_CHAINS } from "./spirits";
import { RARITY_ORDER, type Rarity, type SeriesId } from "./types";

/** 后端不可用时的本地兜底：与后端完全一致的按世代卡包 + 权重抽卡逻辑 */
const WEIGHTS: Record<Rarity, number> = {
  n: 56,
  r: 26,
  sr: 12,
  ssr: 5,
  ur: 1.2,
  hidden: 0.25,
};

const NIGHT_BOOST: Partial<Record<Rarity, number>> = {
  sr: 1.6,
  ssr: 1.8,
  ur: 2.2,
  hidden: 2.0,
};

export interface DrawnCard {
  spriteId: string;
  rarity: Rarity;
}

function buildPools(series: SeriesId): Record<Rarity, string[]> {
  const gen = series === "all" ? 0 : Number(series.replace("gen", ""));
  const list = gen > 0 ? BASE_CHAINS.filter((p) => p.gen === gen) : BASE_CHAINS;
  return RARITY_ORDER.reduce(
    (acc, rarity) => {
      acc[rarity] = list.filter((s) => s.rar === rarity).map((s) => s.id);
      return acc;
    },
    {} as Record<Rarity, string[]>,
  );
}

function pickRarity(night: boolean, pools: Record<Rarity, string[]>): Rarity {
  const weights = RARITY_ORDER.map((rarity) => {
    if (pools[rarity].length === 0) return 0;
    return night ? WEIGHTS[rarity] * (NIGHT_BOOST[rarity] ?? 1) : WEIGHTS[rarity];
  });
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return RARITY_ORDER.find((r) => pools[r].length > 0) ?? "n";
  let roll = Math.random() * total;
  for (let i = 0; i < RARITY_ORDER.length; i++) {
    roll -= weights[i];
    if (roll <= 0 && pools[RARITY_ORDER[i]].length > 0) return RARITY_ORDER[i];
  }
  return RARITY_ORDER.find((r) => pools[r].length > 0) ?? "n";
}

export function drawLocally(night = false, series: SeriesId = "all"): DrawnCard[] {
  const pools = buildPools(series);
  const used = new Set<string>();
  const picks: DrawnCard[] = [];

  for (let i = 0; i < 4; i++) {
    const rarity = pickRarity(night, pools);
    const spare = pools[rarity].filter((id) => !used.has(id));
    const pool = spare.length ? spare : pools[rarity];
    const spriteId = pool[Math.floor(Math.random() * pool.length)];
    used.add(spriteId);
    picks.push({ spriteId, rarity });
  }

  if (picks.every((card) => card.rarity === "n") && pools.r.length > 0) {
    const spare = pools.r.filter((id) => !used.has(id));
    if (spare.length) {
      picks[3] = { spriteId: spare[Math.floor(Math.random() * spare.length)], rarity: "r" };
    }
  }

  return picks;
}
