import rawData from "@/data/pokemon-dex.json";
import {
  TYPES,
  type AltForm,
  type EvoEdge,
  type FlavorEntry,
  type LearnMove,
  type MoveCategory,
  type Pokemon,
  type PokemonAbility,
  type PokemonMove,
  type PokemonTag,
  type PokemonType,
  type Rarity,
} from "./types";

interface RawMove {
  name: string;
  type: string;
  cat: string;
  power: number;
  acc?: number;
  pp?: number;
  desc: string;
}

interface RawAbility {
  name: string;
  desc: string;
}

interface RawBreed {
  gr: number;
  cr: number;
  bh: number;
  hc: number;
  rate: string;
  eg: string[];
  col: string;
  hab: string;
}

interface RawPokemon {
  id: number;
  slug: string;
  name: string;
  en: string;
  ja?: string;
  genus: string;
  gen: number;
  types: string[];
  rar: string;
  root: number;
  stats: number[];
  evs?: number[];
  h: number;
  w: number;
  desc: string;
  flavors?: FlavorEntry[];
  abilities?: [number, number][];
  breed?: RawBreed;
  moves: number[];
  learn?: [number, number][];
  tags?: string[];
  evos?: EvoEdge[];
  forms?: AltForm[];
}

const rawMoves = rawData.moves as Record<string, RawMove>;
const rawAbilities = ((rawData as unknown as { abilities?: Record<string, RawAbility> }).abilities ?? {});
const rawPokemon = rawData.pokemon as unknown as RawPokemon[];

/** 招式字典 */
export const MOVE_BY_ID: Record<number, PokemonMove> = {};
for (const [idStr, mv] of Object.entries(rawMoves)) {
  const id = Number(idStr);
  MOVE_BY_ID[id] = {
    id,
    name: mv.name,
    type: mv.type as PokemonType,
    cat: mv.cat as MoveCategory,
    power: mv.power,
    acc: mv.acc ?? 0,
    pp: mv.pp ?? 0,
    desc: mv.desc,
  };
}

function buildSayLines(p: RawPokemon, primaryType: PokemonType): string[] {
  const lines: string[] = [];
  if (p.desc) {
    const short = p.desc.length > 36 ? `${p.desc.slice(0, 34)}…` : p.desc;
    lines.push(short);
  }
  const typeCn = TYPES[primaryType]?.cn ?? "一般";
  lines.push(`${p.name}！(${p.genus || `${typeCn}属性宝可梦`})`);
  if (p.tags?.includes("mythical")) {
    lines.push("幻之宝可梦的奇迹，与你相遇了！");
  } else if (p.tags?.includes("legendary")) {
    lines.push("传说之力正在回应你的呼唤。");
  } else if (p.tags?.includes("starter")) {
    lines.push("一起踏上成为宝可梦大师的旅途吧！");
  } else {
    lines.push(`摸摸头～${p.name}很开心！`);
  }
  return lines;
}

/** 全部 1,025 只原版宝可梦（含完整 7 项官方百科字段） */
export const ALL_POKEMON: Pokemon[] = rawPokemon.map((r) => {
  const types = (r.types.length ? r.types : ["normal"]) as PokemonType[];
  const stats = [
    r.stats[0] ?? 50,
    r.stats[1] ?? 50,
    r.stats[2] ?? 50,
    r.stats[3] ?? 50,
    r.stats[4] ?? 50,
    r.stats[5] ?? 50,
  ] as [number, number, number, number, number, number];
  const evs = [
    r.evs?.[0] ?? 0,
    r.evs?.[1] ?? 0,
    r.evs?.[2] ?? 0,
    r.evs?.[3] ?? 0,
    r.evs?.[4] ?? 0,
    r.evs?.[5] ?? 0,
  ] as [number, number, number, number, number, number];
  const bst = stats.reduce((a, b) => a + b, 0);

  const moves = r.moves
    .map((mid) => MOVE_BY_ID[mid])
    .filter((mv): mv is PokemonMove => Boolean(mv));

  const learnset: LearnMove[] = (r.learn ?? [])
    .map(([level, mid]) => {
      const mv = MOVE_BY_ID[mid];
      return mv ? { level, move: mv } : null;
    })
    .filter((x): x is LearnMove => x !== null);

  const abilities: PokemonAbility[] = (r.abilities ?? []).map(([aid, isH]) => {
    const meta = rawAbilities[String(aid)];
    return {
      id: aid,
      name: meta?.name ?? `特性 #${aid}`,
      desc: meta?.desc ?? "",
      hidden: isH === 1,
    };
  });

  const b = r.breed;
  const breed = {
    genderRate: b?.gr ?? -1,
    captureRate: b?.cr ?? 45,
    baseHappiness: b?.bh ?? 50,
    hatchCounter: b?.hc ?? 20,
    growthRate: b?.rate ?? "中等",
    eggGroups: b?.eg ?? [],
    color: b?.col ?? "",
    habitat: b?.hab ?? "",
  };

  return {
    dexId: r.id,
    id: String(r.id),
    slug: r.slug,
    name: r.name,
    en: r.en,
    ja: r.ja ?? "",
    genus: r.genus || "宝可梦",
    gen: r.gen,
    types,
    type: types[0],
    rar: r.rar as Rarity,
    root: r.root,
    stats,
    evs,
    bst,
    heightM: Number((r.h / 10).toFixed(1)),
    weightKg: Number((r.w / 10).toFixed(1)),
    desc: r.desc || `${r.name}，${r.genus || "宝可梦"}。`,
    flavors: r.flavors && r.flavors.length > 0 ? r.flavors : (r.desc ? [{ v: "图鉴", t: r.desc }] : []),
    abilities,
    breed,
    moves: moves.length
      ? moves
      : [{ id: 33, name: "撞击", type: "normal", cat: "physical", power: 40, acc: 100, pp: 35, desc: "用整个身体撞向对手进行攻击。" }],
    learnset,
    tags: (r.tags ?? []) as PokemonTag[],
    evos: r.evos ?? [],
    forms: r.forms ?? [],
    say: buildSayLines(r, types[0]),
  };
});

export const POKEMON_BY_DEX: Record<number, Pokemon> = Object.fromEntries(
  ALL_POKEMON.map((p) => [p.dexId, p]),
);

export const SPIRIT_BY_ID: Record<string, Pokemon> = Object.fromEntries(
  ALL_POKEMON.map((p) => [p.id, p]),
);

export const BASE_CHAINS: Pokemon[] = ALL_POKEMON.filter((p) => p.dexId === p.root);
export const SPIRITS: Pokemon[] = BASE_CHAINS;
export const SPIRIT_NO: Record<string, number> = Object.fromEntries(
  ALL_POKEMON.map((p) => [p.id, p.dexId]),
);

export function pokemonByDex(dexId: number): Pokemon | undefined {
  return POKEMON_BY_DEX[dexId];
}

export function spiritById(id: string): Pokemon | undefined {
  return SPIRIT_BY_ID[id];
}

export function formatDexNo(dexId: number): string {
  return `#${String(dexId).padStart(4, "0")}`;
}

export interface EvoTreeLevel {
  nodes: Array<{ pokemon: Pokemon; cond?: string }>;
}

export function evoLevelsOf(dexId: number): EvoTreeLevel[] {
  const start = POKEMON_BY_DEX[dexId];
  if (!start) return [];
  const root = POKEMON_BY_DEX[start.root] ?? start;
  const levels: EvoTreeLevel[] = [{ nodes: [{ pokemon: root }] }];
  const visited = new Set<number>([root.dexId]);

  let curLayer: Pokemon[] = [root];
  while (curLayer.length > 0 && levels.length < 4) {
    const nextNodes: Array<{ pokemon: Pokemon; cond?: string }> = [];
    const nextLayer: Pokemon[] = [];
    for (const p of curLayer) {
      for (const edge of p.evos) {
        if (visited.has(edge.to)) continue;
        const target = POKEMON_BY_DEX[edge.to];
        if (!target) continue;
        visited.add(target.dexId);
        nextNodes.push({ pokemon: target, cond: edge.cond });
        nextLayer.push(target);
      }
    }
    if (nextNodes.length > 0) levels.push({ nodes: nextNodes });
    curLayer = nextLayer;
  }
  return levels;
}

export function chainMembersOf(rootId: number): number[] {
  return evoLevelsOf(rootId).flatMap((lvl) => lvl.nodes.map((n) => n.pokemon.dexId));
}
