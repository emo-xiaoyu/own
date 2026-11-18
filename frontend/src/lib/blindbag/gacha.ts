import { SPIRITS } from "./spirits";
import type { Rarity } from "./types";

/** 后端不可用时的本地兜底：同一套权重，纯前端预览用，不落库 */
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

const ORDER: Rarity[] = ["n", "r", "sr", "ssr", "ur", "hidden"];

const POOL: Record<Rarity, string[]> = ORDER.reduce(
  (acc, rarity) => {
    acc[rarity] = SPIRITS.filter((s) => s.rar === rarity).map((s) => s.id);
    return acc;
  },
  {} as Record<Rarity, string[]>,
);

export interface DrawnCard {
  spriteId: string;
  rarity: Rarity;
}

function pickRarity(night: boolean): Rarity {
  const weights = ORDER.map((rarity) =>
    night ? WEIGHTS[rarity] * (NIGHT_BOOST[rarity] ?? 1) : WEIGHTS[rarity],
  );
  let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ORDER.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return ORDER[i];
  }
  return "n";
}

export function drawLocally(night = false): DrawnCard[] {
  const used = new Set<string>();
  const picks: DrawnCard[] = [];

  for (let i = 0; i < 4; i++) {
    const rarity = pickRarity(night);
    const spare = POOL[rarity].filter((id) => !used.has(id));
    const pool = spare.length ? spare : POOL[rarity];
    const spriteId = pool[Math.floor(Math.random() * pool.length)];
    used.add(spriteId);
    picks.push({ spriteId, rarity });
  }

  if (picks.every((card) => card.rarity === "n")) {
    const spare = POOL.r.filter((id) => !used.has(id));
    if (spare.length) {
      picks[3] = { spriteId: spare[Math.floor(Math.random() * spare.length)], rarity: "r" };
    }
  }

  return picks;
}
