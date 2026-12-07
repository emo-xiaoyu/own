import rawDigimon from "@/data/digimon-dex.json";
import type { MoveCategory, PokemonMove, PokemonType, Rarity } from "./types";

/**
 * 万代官方简体中文数码宝贝图鉴数据层（~1,300+ 只）。
 *
 * - 官方进化等级：幼年期Ⅰ / 幼年期Ⅱ / 成长期 / 成熟期 / 完全体 / 究极体 / 装甲体 / 混合体
 * - 官方属性：疫苗种 / 数据种 / 病毒种 / 自由种 / 可变种
 * - 官方高清立绘：https://digimon.net/cimages/digimon/{slug}.jpg（支持 VITE_DIGIMON_ASSET_BASE 覆写）
 * - 官方简体中文必杀技：自动映射属性色与招式分类，无缝接入 Canvas 2D 柔光粒子特效引擎
 */

export type DigimonLevelKey =
  | "baby1"
  | "baby2"
  | "child"
  | "adult"
  | "perfect"
  | "ultimate"
  | "armor"
  | "hybrid"
  | "unknown";

export type DigimonAttrKey = "vaccine" | "data" | "virus" | "free" | "variable" | "unknown";

export type DigimonSeriesId =
  | "digi_all"
  | "digi_vaccine"
  | "digi_data"
  | "digi_virus"
  | "digi_free"
  | "digi_ultimate";

export const DIGIMON_LEVELS: Record<DigimonLevelKey, { cn: string; color: string; order: number }> = {
  baby1:    { cn: "幼年期Ⅰ", color: "#94a3b8", order: 1 },
  baby2:    { cn: "幼年期Ⅱ", color: "#64748b", order: 2 },
  child:    { cn: "成长期",   color: "#22c55e", order: 3 },
  adult:    { cn: "成熟期",   color: "#3b82f6", order: 4 },
  perfect:  { cn: "完全体",   color: "#a855f7", order: 5 },
  ultimate: { cn: "究极体",   color: "#f59e0b", order: 6 },
  armor:    { cn: "装甲体",   color: "#eab308", order: 7 },
  hybrid:   { cn: "混合体",   color: "#ec4899", order: 8 },
  unknown:  { cn: "未知",     color: "#71717a", order: 9 },
};

export const DIGIMON_LEVEL_ORDER: DigimonLevelKey[] = [
  "baby1", "baby2", "child", "adult", "perfect", "ultimate", "armor", "hybrid",
];

export const DIGIMON_ATTRS: Record<DigimonAttrKey, { cn: string; color: string }> = {
  vaccine:  { cn: "疫苗种", color: "#2f9fe0" },
  data:     { cn: "数据种", color: "#2eb85c" },
  virus:    { cn: "病毒种", color: "#9b59d6" },
  free:     { cn: "自由种", color: "#f59e0b" },
  variable: { cn: "可变种", color: "#ec4899" },
  unknown:  { cn: "无属性", color: "#919aa2" },
};

export const DIGIMON_ATTR_ORDER: DigimonAttrKey[] = [
  "vaccine", "data", "virus", "free", "variable",
];

export interface DigimonSeriesMeta {
  id: DigimonSeriesId;
  cn: string;
  sub: string;
  accent: string;
  mascotSlug: string;
}

export const DIGIMON_SERIES_LIST: DigimonSeriesMeta[] = [
  { id: "digi_all",      cn: "全图鉴包",   sub: "官方全收录", accent: "#2f9fe0", mascotSlug: "agumon" },
  { id: "digi_vaccine",  cn: "疫苗种包",   sub: "正义守护",   accent: "#3b82f6", mascotSlug: "wargreymon" },
  { id: "digi_data",     cn: "数据种包",   sub: "疾风秘银",   accent: "#2eb85c", mascotSlug: "metalgarurumon" },
  { id: "digi_virus",    cn: "病毒种包",   sub: "暗影霸主",   accent: "#9b59d6", mascotSlug: "dukemon" },
  { id: "digi_free",     cn: "自由·装甲包", sub: "古代血脉",   accent: "#f59e0b", mascotSlug: "v-mon" },
  { id: "digi_ultimate", cn: "高阶进化包", sub: "完全/究极体", accent: "#ef4444", mascotSlug: "omegamon" },
];

const CUSTOM_DIGI_BASE = (import.meta.env.VITE_DIGIMON_ASSET_BASE as string | undefined)?.replace(/\/+$/, "");

export function digimonArtUrl(slug: string): string {
  if (CUSTOM_DIGI_BASE) return `${CUSTOM_DIGI_BASE}/${slug}.webp`;
  return `https://digimon.net/cimages/digimon/${slug}.jpg`;
}

export interface Digimon {
  /** 全局唯一 ID（带 dm: 前缀，与宝可梦数字 ID 永不冲突） */
  id: string;
  no: number;
  slug: string;
  name: string;
  en: string;
  level: DigimonLevelKey;
  levelCn: string;
  attr: DigimonAttrKey;
  attrCn: string;
  type: string;
  rar: Rarity;
  skills: string[];
  moves: PokemonMove[];
  desc: string;
  /** 真实官方进化前形态（来自 Digi-API） */
  prior: string[];
  /** 真实官方进化后形态（来自 Digi-API） */
  next: string[];
  /** 官方所属领域（龙之咆哮/病毒克星/金属帝国等） */
  fields: string[];
  year: string;
  xAntibody: boolean;
  /** 主展示图（有 3D 透明模型时优先 3D，否则万代 2D 画册） */
  imgUrl: string;
  /** 官方 3D 透明建模渲染图（若有） */
  img3d?: string;
  /** 万代官方 2D 画册原画 */
  art2dUrl: string;
  has3d: boolean;
  say: string[];
}

interface RawDigimonItem {
  no: number;
  slug: string;
  name: string;
  en: string;
  lv: string;
  lvCn: string;
  attr: string;
  attrCn: string;
  type: string;
  rar: string;
  skills: string[];
  desc: string;
  prior?: string[];
  next?: string[];
  fields?: string[];
  year?: string;
  x?: number;
  img3d?: string;
}

/** 根据数码宝贝必杀技中文名智能推断最贴合的 18 色属性与动作形态 */
function inferMoveVisual(skillName: string, attr: DigimonAttrKey, level: DigimonLevelKey): PokemonMove {
  let type: PokemonType =
    attr === "vaccine" ? "electric"
      : attr === "data" ? "water"
        : attr === "virus" ? "dark"
          : attr === "free" ? "dragon"
            : "fairy";

  if (/火|炎|焰|爆|太阳|熔|盖亚|焦|烧|赤/.test(skillName)) type = "fire";
  else if (/冰|冻|雪|寒|霜|零度/.test(skillName)) type = "ice";
  else if (/雷|电|闪|磁|高压|等离子/.test(skillName)) type = "electric";
  else if (/水|海|浪|泡|涛|潮|鱼雷/.test(skillName)) type = "water";
  else if (/风|岚|飓|翼|空|羽|龙卷/.test(skillName)) type = "flying";
  else if (/叶|花|藤|毒|木|森|刺|荆棘/.test(skillName)) type = "grass";
  else if (/暗|黑|影|死|冥|恶|狱|魔|血|诅咒|噩梦/.test(skillName)) type = "ghost";
  else if (/光|圣|天|星|辉|净化|神|天使|天堂/.test(skillName)) type = "fairy";
  else if (/剑|斩|刃|刀|钢|铁|枪|导弹|炮|机械|合金/.test(skillName)) type = "steel";
  else if (/龙|霸|帝|王|咆哮/.test(skillName)) type = "dragon";
  else if (/拳|踢|爪|撞|摔|击|咬|角/.test(skillName)) type = "fighting";
  else if (/岩|石|地|震|沙|土|山/.test(skillName)) type = "ground";

  let cat: MoveCategory = "special";
  if (/剑|斩|刃|刀|拳|踢|爪|撞|击|咬|刺|锤|扑|劈|突/.test(skillName)) cat = "physical";
  else if (/护|盾|愈|歌|舞|催眠|雾|阵|祝福|变身/.test(skillName)) cat = "status";

  const basePwr =
    level === "ultimate" ? 120
      : level === "perfect" || level === "hybrid" ? 95
        : level === "adult" || level === "armor" ? 75
          : level === "child" ? 55 : 40;

  return {
    id: Math.abs(skillName.split("").reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)),
    name: skillName,
    type,
    cat,
    power: cat === "status" ? 0 : basePwr,
    acc: 100,
    pp: 15,
    desc: `${skillName}（数码宝贝官方必杀技）`,
  };
}

const rawList = ((rawDigimon as unknown as { digimon?: RawDigimonItem[] }).digimon ?? []);

export const ALL_DIGIMON: Digimon[] = rawList.map((r) => {
  const level = (r.lv in DIGIMON_LEVELS ? r.lv : "unknown") as DigimonLevelKey;
  const attr = (r.attr in DIGIMON_ATTRS ? r.attr : "unknown") as DigimonAttrKey;
  const skills = r.skills?.length ? r.skills : ["数码冲击"];
  const moves = skills.slice(0, 4).map((s) => inferMoveVisual(s, attr, level));
  const shortDesc = r.desc.length > 36 ? `${r.desc.slice(0, 34)}…` : r.desc;
  return {
    id: `dm:${r.slug}`,
    no: r.no,
    slug: r.slug,
    name: r.name,
    en: r.en,
    level,
    levelCn: r.lvCn || DIGIMON_LEVELS[level].cn,
    attr,
    attrCn: r.attrCn || DIGIMON_ATTRS[attr].cn,
    type: r.type || "未知型",
    rar: r.rar as Rarity,
    skills,
    moves,
    desc: r.desc,
    prior: r.prior ?? [],
    next: r.next ?? [],
    fields: r.fields ?? [],
    year: r.year ?? "",
    xAntibody: Boolean(r.x),
    imgUrl: r.img3d || digimonArtUrl(r.slug),
    img3d: r.img3d,
    art2dUrl: digimonArtUrl(r.slug),
    has3d: Boolean(r.img3d),
    say: [
      shortDesc || `${r.name}，参上！`,
      `必杀技——${skills[0]}！`,
      `${r.lvCn} · ${r.type}（${r.attrCn}）`,
    ],
  };
});

export const DIGIMON_BY_ID: Record<string, Digimon> = Object.fromEntries(
  ALL_DIGIMON.map((d) => [d.id, d]),
);

export const DIGIMON_BY_SLUG: Record<string, Digimon> = Object.fromEntries(
  ALL_DIGIMON.map((d) => [d.slug, d]),
);

export function digimonById(id: string): Digimon | undefined {
  return DIGIMON_BY_ID[id];
}

export function isDigimonId(id: string): boolean {
  return id.startsWith("dm:");
}

export function formatDigimonNo(no: number): string {
  return `DM-${String(no).padStart(4, "0")}`;
}

/** 离线兜底：按数码宝贝系列卡包本地抽 4 张 */
export function drawDigimonLocally(series: DigimonSeriesId = "digi_all"): Array<{ spriteId: string; rarity: Rarity }> {
  const filtered = ALL_DIGIMON.filter((d) => {
    if (series === "digi_vaccine") return d.attr === "vaccine";
    if (series === "digi_data") return d.attr === "data";
    if (series === "digi_virus") return d.attr === "virus";
    if (series === "digi_free") return d.attr === "free" || d.attr === "variable";
    if (series === "digi_ultimate") return d.level === "perfect" || d.level === "ultimate";
    return true;
  });
  const pool = filtered.length ? filtered : ALL_DIGIMON;
  const used = new Set<string>();
  const picks: Array<{ spriteId: string; rarity: Rarity }> = [];
  for (let i = 0; i < 4 && pool.length > 0; i++) {
    const spare = pool.filter((d) => !used.has(d.id));
    const pick = (spare.length ? spare : pool)[Math.floor(Math.random() * (spare.length || pool.length))];
    used.add(pick.id);
    picks.push({ spriteId: pick.id, rarity: pick.rar });
  }
  return picks;
}
