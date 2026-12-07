import { POKEMON_BY_DEX, spiritById } from "./spirits";
import type { EvoEdge, Pokemon } from "./types";

/**
 * 原版宝可梦进化树养成系统（支持单线进化 + 真实分歧进化 + 亲密度爆发）。
 *
 * - 养成值 = 抽到次数 × 2 + 亲密度（摸头 / 喂园果，每天每只上限 3 点）
 * - 第 1 段进化门槛：growth >= 6
 * - 第 2 段进化门槛：growth >= 14
 * - 单线进化达到门槛时可一键进化或自动推进；分歧进化（如伊布 8 分支、拉鲁拉丝等）
 *   由玩家点击宝可梦「进化」按钮亲手选择进化分支，选择记录持久化在 localStorage。
 */

export type StageNo = 0 | 1 | 2 | 3;

export const EVO_THRESHOLDS = [0, 6, 14, 24] as const;

export function growthOf(draws: number, care: number): number {
  return draws * 2 + care;
}

/** 当前养成值允许的最高进化深度（0=基础，1=一阶进化，2=二阶进化） */
export function maxEvoDepthOf(growth: number): number {
  if (growth >= EVO_THRESHOLDS[2]) return 2;
  if (growth >= EVO_THRESHOLDS[1]) return 1;
  return 0;
}

/** 距下一段进化的进度 0-100（已达最终形态恒为 100） */
export function evoProgressOf(pokemon: Pokemon, currentDepth: number, growth: number): number {
  if (pokemon.evos.length === 0) return 100;
  const prevReq = EVO_THRESHOLDS[Math.min(currentDepth, 2)] ?? 0;
  const nextReq = EVO_THRESHOLDS[Math.min(currentDepth + 1, 2)] ?? 14;
  if (growth >= nextReq) return 100;
  return Math.max(0, Math.min(100, Math.round(((growth - prevReq) / Math.max(1, nextReq - prevReq)) * 100)));
}

/* ---------- 进化进度持久化（rootId -> 当前进化路径 [rootId, stage1Id, stage2Id]） ---------- */

const EVO_PATH_KEY = "greenhouse-pokemon-evo-paths";

export function loadEvoPaths(): Record<string, number[]> {
  try {
    const raw = localStorage.getItem(EVO_PATH_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? (parsed as Record<string, number[]>) : {};
  } catch {
    return {};
  }
}

function saveEvoPaths(map: Record<string, number[]>) {
  try {
    localStorage.setItem(EVO_PATH_KEY, JSON.stringify(map));
  } catch {
    /* 忽略 */
  }
}

/** 为某条进化链手动选择下一段进化目标（支持分歧进化与玩家主动触发进化仪式） */
export function evolveChainTo(rootId: string, targetDexId: number): number[] {
  const map = loadEvoPaths();
  const base = spiritById(rootId);
  if (!base) return [];
  const prev = map[rootId] && map[rootId].length > 0 ? [...map[rootId]] : [base.dexId];
  if (!prev.includes(targetDexId)) {
    prev.push(targetDexId);
  }
  map[rootId] = prev;
  saveEvoPaths(map);
  return prev;
}

/** 解析某条进化链当前的展示形态、当前深度、以及是否可进化与可选分支 */
export interface ActiveEvoState {
  pokemon: Pokemon;
  depth: number;
  canEvolve: boolean;
  options: Array<{ edge: EvoEdge; target: Pokemon }>;
  progress: number;
  path: number[];
}

export function resolveEvoState(rootId: string, growth: number): ActiveEvoState | null {
  const base = spiritById(rootId);
  if (!base) return null;

  const saved = loadEvoPaths()[rootId];
  const path = saved && saved.length > 0 && saved[0] === base.dexId ? [...saved] : [base.dexId];
  let current = POKEMON_BY_DEX[path[path.length - 1]] ?? base;
  let depth = path.length - 1;

  // 若是纯单线进化且成长值已达标，允许保留手动点击进化体验（或由 UI 高亮“可进化”）
  const allowedDepth = maxEvoDepthOf(growth);
  const options = current.evos
    .map((edge) => {
      const target = POKEMON_BY_DEX[edge.to];
      return target ? { edge, target } : null;
    })
    .filter((x): x is { edge: EvoEdge; target: Pokemon } => x !== null);

  const canEvolve = options.length > 0 && depth < allowedDepth;
  const progress = evoProgressOf(current, depth, growth);

  return { pokemon: current, depth, canEvolve, options, progress, path };
}

/** 计算玩家所有已点亮的全国图鉴编号集合（抽到的基础形态 + 已进化出的全部中间/最终形态） */
export function unlockedDexSet(ownedRootIds: Iterable<string>): Set<number> {
  const set = new Set<number>();
  const paths = loadEvoPaths();
  for (const rid of ownedRootIds) {
    const base = spiritById(rid);
    if (!base) continue;
    set.add(base.dexId);
    const p = paths[rid];
    if (p) {
      for (const dex of p) set.add(dex);
    }
  }
  return set;
}

/* ---------- 异色解锁记录（本地持久化） ---------- */

const SHINY_KEY = "greenhouse-pokemon-shiny";

export function loadShinySet(): Set<number> {
  try {
    const raw = localStorage.getItem(SHINY_KEY);
    const arr: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.filter((x): x is number => typeof x === "number") : []);
  } catch {
    return new Set();
  }
}

export function recordShiny(dexId: number) {
  const set = loadShinySet();
  if (set.has(dexId)) return;
  set.add(dexId);
  try {
    localStorage.setItem(SHINY_KEY, JSON.stringify([...set]));
  } catch {
    /* 忽略 */
  }
}

/* ---------- 亲密度（摸头）存取：localStorage，每天每只上限 3 点 ---------- */

const CARE_KEY = "greenhouse-blindbag-care";
const CARE_DAILY_CAP = 3;

export interface CareEntry {
  total: number;
  day: string;
  today: number;
}

export function loadCareMap(): Record<string, CareEntry> {
  try {
    const raw = localStorage.getItem(CARE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? (parsed as Record<string, CareEntry>) : {};
  } catch {
    return {};
  }
}

export function careOf(id: string): number {
  return loadCareMap()[id]?.total ?? 0;
}

export function careToday(id: string): number {
  const entry = loadCareMap()[id];
  if (!entry) return 0;
  return entry.day === new Date().toISOString().slice(0, 10) ? entry.today : 0;
}

/** 当日亲密度摸满 3 且已达最终形态 → 触发爆发光环 */
export function burstOf(id: string, isFinal: boolean): boolean {
  return isFinal && careToday(id) >= CARE_DAILY_CAP;
}

/** 摸一摸 +1 亲密度（当日上限内），返回更新后的总亲密度 */
export function addCare(id: string): number {
  const map = loadCareMap();
  const today = new Date().toISOString().slice(0, 10);
  const entry = map[id] ?? { total: 0, day: today, today: 0 };
  if (entry.day !== today) {
    entry.day = today;
    entry.today = 0;
  }
  if (entry.today >= CARE_DAILY_CAP) return entry.total;
  entry.today += 1;
  entry.total += 1;
  map[id] = entry;
  try {
    localStorage.setItem(CARE_KEY, JSON.stringify(map));
  } catch {
    /* 忽略 */
  }
  return entry.total;
}
