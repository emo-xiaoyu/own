/**
 * 盲袋宠物框架数据层。
 *
 * - 属性 14 系（可继续扩展）：经典元素系 + 超人系 + 时间/梦境/生命/机械创意系
 * - 体派 7 型：元素/兽/类人/器物/飞浮/龙/群落，决定开模设计语言
 * - 进化 4 阶：幼崽期 → 成长期 → 成熟期 → 究极期（预留），另有分歧进化 /
 *   限时超进化 / 季节形态（见 evolution.ts）
 * - 技能：每形态 2 个普通技能 + 1 个大招（大招只配在成熟期，幼年/成长期
 *   的 ultimate 字段留空）
 */

export type SpiritType =
  | "grass"
  | "water"
  | "fire"
  | "wind"
  | "earth"
  | "ice"
  | "thunder"
  | "light"
  | "dark"
  | "super"
  | "time"
  | "dream"
  | "life"
  | "machine";

export interface SpiritTypeMeta {
  cn: string;
  color: string;
  bar: string;
}

export const TYPES: Record<SpiritType, SpiritTypeMeta> = {
  grass: { cn: "草", color: "#5fbf3b", bar: "#6fcf4b" },
  water: { cn: "水", color: "#2f9fe0", bar: "#4fb8f5" },
  fire: { cn: "火", color: "#ff6b35", bar: "#ff6b35" },
  wind: { cn: "风", color: "#3fbfa8", bar: "#4fd6bd" },
  earth: { cn: "土", color: "#a88a4a", bar: "#c9a468" },
  ice: { cn: "冰", color: "#4fa8d8", bar: "#7fd4f0" },
  thunder: { cn: "雷", color: "#e0a800", bar: "#ffd93d" },
  light: { cn: "光", color: "#d8971c", bar: "#ffd93d" },
  dark: { cn: "暗", color: "#7a4bd6", bar: "#9b6bff" },
  super: { cn: "超", color: "#e8548f", bar: "#ff8fb4" },
  time: { cn: "时", color: "#a8781e", bar: "#d4a94e" },
  dream: { cn: "梦", color: "#9b6bff", bar: "#c2a1ff" },
  life: { cn: "生", color: "#2fbf7a", bar: "#5fe0a4" },
  machine: { cn: "机", color: "#64809c", bar: "#8fb0cc" },
};

/** 体派：决定开模的设计语言（轮廓/肢体重心/动效风格） */
export type BodyPlan = "elemental" | "beast" | "humanoid" | "artifact" | "float" | "dragon" | "colony";

export const BODY_PLAN: Record<BodyPlan, { cn: string; icon: string }> = {
  elemental: { cn: "元素型", icon: "❁" },
  beast: { cn: "兽型", icon: "🐾" },
  humanoid: { cn: "类人型", icon: "୨" },
  artifact: { cn: "器物型", icon: "⚱" },
  float: { cn: "飞浮型", icon: "⟡" },
  dragon: { cn: "龙型", icon: "🐲" },
  colony: { cn: "群落型", icon: "⁂" },
};

export type Rarity = "n" | "r" | "sr" | "ssr" | "ur" | "hidden";

export interface RarityMeta {
  label: string;
  /** 翻开时的拟声词 */
  word: string;
  /** 全站统计里的中文名 */
  cn: string;
}

export const RARITY: Record<Rarity, RarityMeta> = {
  n: { label: "N", word: "NICE!", cn: "普通" },
  r: { label: "R", word: "WOW!", cn: "稀有" },
  sr: { label: "SR", word: "COOL!", cn: "珍稀" },
  ssr: { label: "SSR", word: "JACKPOT!", cn: "传说" },
  ur: { label: "UR", word: "LEGEND!", cn: "神话" },
  hidden: { label: "???", word: "...?!", cn: "隐藏" },
};

export const RARITY_ORDER: Rarity[] = ["n", "r", "sr", "ssr", "ur", "hidden"];

/** 技能特效的属性风格（驱动动作库的粒子配色），跟随属性扩展 */
export type MoveFx = SpiritType | "generic";

export interface Move {
  name: string;
  desc: string;
  fx: MoveFx;
}

/** 一只精灵 = 一条进化线（含技能配置） */
export interface Spirit {
  id: string;
  name: string;
  type: SpiritType;
  /** 体派：元素/兽/类人/器物/飞浮/龙/群落 */
  plan: BodyPlan;
  rar: Rarity;
  /** 每形态 [技能1, 技能2, 大招]；下标 = 形态序（幼崽/成长/成熟/究极） */
  moves: Move[][];
  /** 点它时随机说一句 */
  say: string[];
}
