/**
 * 原版宝可梦全国图鉴 & 盲袋数据层类型定义。
 *
 * - 18 原版属性（支持单/双属性）
 * - 9 大原版世代/地区系列（对应盲袋主题卡包与图鉴分区）
 * - 原版分类标签（御三家/化石/准传说/究极异兽/悖谬/传说/幻之）
 * - 真实分歧进化树 + Mega/地区特殊形态
 * - 原版招式（物理/特殊/变化 + 威力 + 18 属性）
 */

export type PokemonType =
  | "normal"
  | "fire"
  | "water"
  | "electric"
  | "grass"
  | "ice"
  | "fighting"
  | "poison"
  | "ground"
  | "flying"
  | "psychic"
  | "bug"
  | "rock"
  | "ghost"
  | "dragon"
  | "dark"
  | "steel"
  | "fairy";

/** 兼容旧引用的别名 */
export type SpiritType = PokemonType;

export interface TypeMeta {
  cn: string;
  color: string;
  bar: string;
  bg: string;
}

/** 宝可梦官方 18 属性标准配色 */
export const TYPES: Record<PokemonType, TypeMeta> = {
  normal:   { cn: "一般", color: "#919aa2", bar: "#a8a878", bg: "#f1f2f3" },
  fire:     { cn: "火",   color: "#ff6b35", bar: "#f08030", bg: "#fff1ea" },
  water:    { cn: "水",   color: "#2f9fe0", bar: "#6890f0", bg: "#edf6ff" },
  electric: { cn: "电",   color: "#d9a000", bar: "#f8d030", bg: "#fffbe6" },
  grass:    { cn: "草",   color: "#4eb83e", bar: "#78c850", bg: "#eef9ec" },
  ice:      { cn: "冰",   color: "#43b7cf", bar: "#98d8d8", bg: "#ebf9fc" },
  fighting: { cn: "格斗", color: "#ce4069", bar: "#c03028", bg: "#fdeef2" },
  poison:   { cn: "毒",   color: "#a255c8", bar: "#a040a0", bg: "#f6eefb" },
  ground:   { cn: "地面", color: "#c98744", bar: "#e0c068", bg: "#fbf3eb" },
  flying:   { cn: "飞行", color: "#7695dc", bar: "#a890f0", bg: "#f0f4fd" },
  psychic:  { cn: "超能", color: "#f15a85", bar: "#f85888", bg: "#fef0f4" },
  bug:      { cn: "虫",   color: "#8ab826", bar: "#a8b820", bg: "#f3f8e8" },
  rock:     { cn: "岩石", color: "#b6a156", bar: "#b8a038", bg: "#f7f4e9" },
  ghost:    { cn: "幽灵", color: "#6862b0", bar: "#705898", bg: "#f1f0fa" },
  dragon:   { cn: "龙",   color: "#4e6de3", bar: "#7038f8", bg: "#eef1fe" },
  dark:     { cn: "恶",   color: "#5b5366", bar: "#705848", bg: "#f1eff3" },
  steel:    { cn: "钢",   color: "#5a8ea1", bar: "#b8b8d0", bg: "#edf4f7" },
  fairy:    { cn: "妖精", color: "#ec8fe6", bar: "#ee99ac", bg: "#fdf1fc" },
};

export const TYPE_ORDER: PokemonType[] = [
  "grass", "fire", "water", "electric", "normal", "flying",
  "bug", "poison", "ground", "rock", "fighting", "psychic",
  "ice", "ghost", "dragon", "dark", "steel", "fairy",
];

/** 9 大原版世代/地区系列（盲袋主题卡包 + 图鉴分区） */
export type SeriesId =
  | "all"
  | "gen1"
  | "gen2"
  | "gen3"
  | "gen4"
  | "gen5"
  | "gen6"
  | "gen7"
  | "gen8"
  | "gen9";

export interface SeriesMeta {
  id: SeriesId;
  gen: number; // 0 = all
  cn: string;
  region: string;
  range: string;
  accent: string;
  mascotId: number; // 代表宝可梦全国图鉴号
}

export const SERIES_LIST: SeriesMeta[] = [
  { id: "all",  gen: 0, cn: "全世代", region: "全国图鉴", range: "#0001–#1025", accent: "#e85d4a", mascotId: 25 },
  { id: "gen1", gen: 1, cn: "第一世代", region: "关都", range: "#0001–#0151", accent: "#e05246", mascotId: 6 },
  { id: "gen2", gen: 2, cn: "第二世代", region: "城都", range: "#0152–#0251", accent: "#d99b26", mascotId: 249 },
  { id: "gen3", gen: 3, cn: "第三世代", region: "丰缘", range: "#0252–#0386", accent: "#2fa36b", mascotId: 384 },
  { id: "gen4", gen: 4, cn: "第四世代", region: "神奥", range: "#0387–#0493", accent: "#4d74d6", mascotId: 448 },
  { id: "gen5", gen: 5, cn: "第五世代", region: "合众", range: "#0494–#0649", accent: "#525866", mascotId: 643 },
  { id: "gen6", gen: 6, cn: "第六世代", region: "卡洛斯", range: "#0650–#0721", accent: "#3988e0", mascotId: 658 },
  { id: "gen7", gen: 7, cn: "第七世代", region: "阿罗拉", range: "#0722–#0809", accent: "#ef8236", mascotId: 778 },
  { id: "gen8", gen: 8, cn: "第八世代", region: "伽勒尔", range: "#0810–#0905", accent: "#c94277", mascotId: 887 },
  { id: "gen9", gen: 9, cn: "第九世代", region: "帕底亚", range: "#0906–#1025", accent: "#8252d6", mascotId: 1007 },
];

export const SERIES_BY_GEN: Record<number, SeriesMeta> = Object.fromEntries(
  SERIES_LIST.filter((s) => s.gen > 0).map((s) => [s.gen, s]),
);

/** 特殊分类标签 */
export type PokemonTag = "starter" | "fossil" | "pseudo" | "ub" | "paradox" | "legendary" | "mythical";

export const POKEMON_TAGS: Record<PokemonTag, { cn: string; color: string }> = {
  starter:   { cn: "御三家",   color: "#4eb83e" },
  fossil:    { cn: "化石",     color: "#a88a4a" },
  pseudo:    { cn: "准传说",   color: "#4e6de3" },
  ub:        { cn: "究极异兽", color: "#a255c8" },
  paradox:   { cn: "悖谬",     color: "#e05246" },
  legendary: { cn: "传说",     color: "#d99b26" },
  mythical:  { cn: "幻之",     color: "#ec5fa8" },
};

export type Rarity = "n" | "r" | "sr" | "ssr" | "ur" | "hidden";

export interface RarityMeta {
  label: string;
  word: string;
  cn: string;
}

export const RARITY: Record<Rarity, RarityMeta> = {
  n:      { label: "N",   word: "NICE!",    cn: "普通" },
  r:      { label: "R",   word: "WOW!",     cn: "稀有" },
  sr:     { label: "SR",  word: "COOL!",    cn: "珍稀" },
  ssr:    { label: "SSR", word: "JACKPOT!", cn: "传说" },
  ur:     { label: "UR",  word: "LEGEND!",  cn: "神话" },
  hidden: { label: "???", word: "MYTHIC!!", cn: "幻之" },
};

export const RARITY_ORDER: Rarity[] = ["n", "r", "sr", "ssr", "ur", "hidden"];

export type MoveCategory = "physical" | "special" | "status";

export const MOVE_CAT_META: Record<MoveCategory, { cn: string; icon: string; color: string }> = {
  physical: { cn: "物理", icon: "💥", color: "#e0523c" },
  special:  { cn: "特殊", icon: "🌀", color: "#4e7be3" },
  status:   { cn: "变化", icon: "✨", color: "#7d8899" },
};

export interface PokemonMove {
  id: number;
  name: string;
  type: PokemonType;
  cat: MoveCategory;
  power: number;
  acc: number;
  pp: number;
  desc: string;
}

export interface PokemonAbility {
  id: number;
  name: string;
  desc: string;
  hidden: boolean;
}

export interface FlavorEntry {
  v: string;
  t: string;
}

export interface BreedingInfo {
  /** -1 表示无性别，0..8 表示雌性占八分之几 */
  genderRate: number;
  captureRate: number;
  baseHappiness: number;
  hatchCounter: number;
  growthRate: string;
  eggGroups: string[];
  color: string;
  habitat: string;
}

export interface LearnMove {
  level: number;
  move: PokemonMove;
}

export interface EvoEdge {
  to: number;
  cond: string;
}

export interface AltForm {
  id: number;
  name: string;
}

export const STAT_LABELS = ["HP", "攻击", "防御", "特攻", "特防", "速度"] as const;

/** 完整原版宝可梦实体（与 pokemon-dex.json 一一对应） */
export interface Pokemon {
  /** 全国图鉴编号（1..1025） */
  dexId: number;
  /** 字符串主键（= String(dexId)），与后端 sprite_id 一致 */
  id: string;
  slug: string;
  name: string;
  en: string;
  /** 日文原名 */
  ja: string;
  /** 官方中文分类，如“种子宝可梦” */
  genus: string;
  /** 所属世代 1..9 */
  gen: number;
  /** 单属性或双属性 */
  types: PokemonType[];
  /** 主属性（兼容单属性读取） */
  type: PokemonType;
  rar: Rarity;
  /** 所属进化链的根（基础形态）全国图鉴号 */
  root: number;
  /** 六维种族值 [HP, 攻, 防, 特攻, 特防, 速] */
  stats: [number, number, number, number, number, number];
  /** 击败努力值 [HP, 攻, 防, 特攻, 特防, 速] */
  evs: [number, number, number, number, number, number];
  /** 种族值总和 */
  bst: number;
  /** 身高（米） */
  heightM: number;
  /** 体重（千克） */
  weightKg: number;
  /** 最新版官方中文图鉴文案 */
  desc: string;
  /** 历代游戏版本图鉴文案 */
  flavors: FlavorEntry[];
  /** 官方特性（含隐藏特性） */
  abilities: PokemonAbility[];
  /** 培育与生态档案 */
  breed: BreedingInfo;
  /** 4 个原版代表招式 */
  moves: PokemonMove[];
  /** 完整升级可学招式表（含习得等级） */
  learnset: LearnMove[];
  /** 特殊分类标签 */
  tags: PokemonTag[];
  /** 下一阶进化分支（空数组表示最终形态或无进化） */
  evos: EvoEdge[];
  /** Mega / 地区 / 超极巨等特殊形态 */
  forms: AltForm[];
  /** 互动台词 */
  say: string[];
}

export type Spirit = Pokemon;
export type Move = PokemonMove;
