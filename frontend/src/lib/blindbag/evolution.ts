import type { Spirit } from "./types";

/**
 * 进化阶梯（数据驱动，可扩展）：
 *
 *   0 幼崽期（本名）→ 1 成长期（+兽）→ 2 成熟期（+王）→ 3 究极期（+皇，预留）
 *
 * 阶梯只增不改：后续加超进化立绘 = 在 STAGE_DEFS 补数据 + 每只多画一张图。
 *
 * 养成值 = 抽到次数 × 2 + 摸头亲密度（每天每只上限 3 点）。
 * 分歧进化（预留）：究极期按养成方式分叉——亲密度主导走治愈分支，
 * 拖拽玩耍主导走力量分支；数据骨架在此，立绘后续批次。
 * 限时超进化（已实装）：成熟期当日亲密度摸满 3 点触发爆发演出，见 burstOf。
 */

export type StageNo = 0 | 1 | 2 | 3;

export interface StageDef {
  no: StageNo;
  cn: string;
  /** 名字后缀（本阶为空则用本名） */
  suffix: string;
  /** 技能名修饰（如 光合作用·强化） */
  skillSuffix: string;
  /** 是否已实装（立绘就绪）；false 时 UI 不渲染该阶按钮 */
  live: boolean;
}

export const STAGE_DEFS: StageDef[] = [
  { no: 0, cn: "幼崽期", suffix: "", skillSuffix: "", live: true },
  { no: 1, cn: "成长期", suffix: "兽", skillSuffix: "·强化", live: true },
  { no: 2, cn: "成熟期", suffix: "王", skillSuffix: "·奥义", live: true },
  { no: 3, cn: "究极期", suffix: "皇", skillSuffix: "·究极", live: true },
];

/** 养成阈值：6 进成长期，14 进成熟期，26 人形觉醒进究极期 */
const STAGE_TEEN = 6;
const STAGE_MASTER = 14;
const STAGE_ULTIMATE = 26;

export function growthOf(draws: number, care: number): number {
  return draws * 2 + care;
}

export function stageOf(growth: number): StageNo {
  if (growth >= STAGE_ULTIMATE) return 3;
  if (growth >= STAGE_MASTER) return 2;
  if (growth >= STAGE_TEEN) return 1;
  return 0;
}

/** 距下一形态的进度 0-100（究极期恒 100） */
export function growthProgress(growth: number): number {
  if (growth >= STAGE_ULTIMATE) return 100;
  if (growth >= STAGE_MASTER) return Math.round(((growth - STAGE_MASTER) / (STAGE_ULTIMATE - STAGE_MASTER)) * 100);
  if (growth >= STAGE_TEEN) return Math.round(((growth - STAGE_TEEN) / (STAGE_MASTER - STAGE_TEEN)) * 100);
  return Math.round((growth / STAGE_TEEN) * 100);
}

export function stageName(base: Spirit, stage: StageNo): string {
  const def = STAGE_DEFS[stage];
  return def.suffix ? `${base.name}${def.suffix}` : base.name;
}

function stageSkillName(base: Spirit, stage: StageNo): string {
  const list = base.moves[stage];
  const raw = list?.[0]?.name ?? "";
  const def = STAGE_DEFS[stage];
  return def.skillSuffix ? `${raw.split("·")[0]}${def.skillSuffix}` : raw;
}

/** 派生某形态的精灵设定（名字/技能随形态变；造型由宠物组件按 stage 渲染） */
export function stageSpirit(base: Spirit, stage: StageNo): Spirit {
  if (stage === 0) return base;
  const moves = [...base.moves];
  const list = moves[stage];
  if (list) {
    moves[stage] = list.map((m, i) => (i === 0 ? { ...m, name: stageSkillName(base, stage) } : m));
  }
  return { ...base, name: stageName(base, stage), moves };
}

/* ---------- 限时超进化：成熟期当日亲密度摸满即爆发 ---------- */

/** 当日亲密度摸满 3 且处于成熟期 → 可触发爆发形态（演出层，不改数据） */
export function burstOf(id: string, stage: StageNo): boolean {
  return stage >= 2 && careToday(id) >= 3;
}

/** 分歧进化骨架（究极期实装时启用）：养成方式 → 分支 */
export type BranchKey = "care" | "play";

export function branchOf(_id: string): BranchKey {
  // 预留：比较亲密度与拖拽玩耍计数，先默认治愈分支
  return "care";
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
    /* 隐私模式写不进去就算了 */
  }
  return entry.total;
}

/** 拖拽玩耍计数（分歧进化的另一个养成轴，纯前端记账） */
const PLAY_KEY = "greenhouse-blindbag-play";

export function addPlay(id: string): number {
  try {
    const map: Record<string, number> = JSON.parse(localStorage.getItem(PLAY_KEY) ?? "{}");
    map[id] = (map[id] ?? 0) + 1;
    localStorage.setItem(PLAY_KEY, JSON.stringify(map));
    return map[id];
  } catch {
    return 0;
  }
}
