import type { Note, Post } from "./api";

/**
 * 植物学工具：把笔记/文章的数据映射成花园里的植物。
 * 状态机（由真实数据驱动）：
 *   幼苗 sprout  —— 创建 ≤ 3 天
 *   生长 bud     —— 7 天内编辑过
 *   开花 bloom   —— 已公开（笔记）或已发布（文章）
 *   打蔫 wilted  —— 荒了 > 14 天（无论开没开花，都先救活再说）
 */
export type PlantState = "sprout" | "bud" | "bloom" | "wilted";
/** 花色 = PlantSprite 的 class 名（c-bloom 花瓣粉 / c-sky 天空蓝 / c-gold 花蕊金） */
export type FlowerColor = "c-bloom" | "c-sky" | "c-gold";

/** 园中物种：每种有自己的花型/株型/体型 */
export const SPECIES = [
  "daisy", "tulip", "sunflower", "lavender", "poppy",
  "rose", "bellflower", "hydrangea", "grass", "fern",
] as const;
export type Species = (typeof SPECIES)[number];

export const SPECIES_META: Record<Species, { label: string; scale: number }> = {
  daisy: { label: "雏菊", scale: 1 },
  tulip: { label: "郁金香", scale: 1 },
  sunflower: { label: "向日葵", scale: 0.88 },
  lavender: { label: "鼠尾草", scale: 1 },
  poppy: { label: "虞美人", scale: 0.95 },
  rose: { label: "玫瑰", scale: 0.95 },
  bellflower: { label: "风铃草", scale: 1 },
  hydrangea: { label: "绣球", scale: 0.92 },
  grass: { label: "狗尾草", scale: 1.05 },
  fern: { label: "蕨", scale: 1.05 },
};

export interface PlantInfo {
  id: number;
  title: string;
  state: PlantState;
  species: Species;
  /** 悬停/无障碍提示文案 */
  tip: string;
  href: string;
}

export interface Bed {
  name: string;
  plants: PlantInfo[];
}

const DAY = 86_400_000;

export function daysSince(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / DAY));
}

export function notePlantState(n: Note): PlantState {
  const idle = daysSince(n.updated_at);
  if (idle > 14) return "wilted";
  if (n.is_public) return "bloom";
  if (daysSince(n.created_at) <= 3) return "sprout";
  return "bud";
}

/** 字符串 → 稳定哈希（同标签永远同花色） */
function hashCode(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function flowerColorFor(seed: string): FlowerColor {
  return (["c-bloom", "c-sky", "c-gold"] as const)[hashCode(seed) % 3];
}

/** 同一粒种子永远长成同一种植物 */
export function speciesFor(seed: string): Species {
  return SPECIES[hashCode(`sp:${seed}`) % SPECIES.length];
}

/** 中文标题的伪拉丁属名池 */
const CJK_GENUS = ["Notaea", "Scripta", "Codexia", "Ideae", "Memora", "Silvatia"];
const GENUS_SUFFIX = ["ia", "us", "opsis"];
const SPECIES_EPITHETS = [
  "hortensis", "vernalis", "edulis", "minor", "sylvestris",
  "culta", "eximia", "gracilis", "profunda", "serotina",
];

/** 确定性伪拉丁学名：同标题永远同名 */
export function latinName(seed: string): string {
  const h = hashCode(seed);
  const ascii = seed.toLowerCase().replace(/[^a-z]/g, "");
  let genus: string;
  if (ascii.length >= 4) {
    genus = ascii[0].toUpperCase() + ascii.slice(1, 5) + GENUS_SUFFIX[h % GENUS_SUFFIX.length];
  } else {
    genus = CJK_GENUS[h % CJK_GENUS.length];
  }
  return `${genus} ${SPECIES_EPITHETS[(h >>> 3) % SPECIES_EPITHETS.length]}`;
}

/** 把公开笔记分畦：按首个标签聚合，取最大的几畦；hrefFor 可自定义点击去向 */
export function buildBeds(
  notes: Note[],
  maxBeds = 3,
  perBed = 5,
  hrefFor?: (n: Note) => string,
): Bed[] {
  const groups = new Map<string, Note[]>();
  for (const n of notes) {
    const bed = n.tags[0]?.trim() || "未分畦";
    const list = groups.get(bed) ?? [];
    list.push(n);
    groups.set(bed, list);
  }
  const sorted = [...groups.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, maxBeds);
  return sorted.map(([name, list]) => {
    // 畦内排序：打蔫的排前面（等人救），其余按更新时间倒序
    const ranked = [...list].sort((a, b) => {
      const sa = notePlantState(a) === "wilted" ? -1 : 0;
      const sb = notePlantState(b) === "wilted" ? -1 : 0;
      if (sa !== sb) return sa - sb;
      return b.updated_at.localeCompare(a.updated_at);
    });
    return {
      name,
      plants: ranked.slice(0, perBed).map<PlantInfo>((n) => {
        const state = notePlantState(n);
        const idle = daysSince(n.updated_at);
        const species = speciesFor(`${n.id}:${n.title}`);
        const tip =
          state === "wilted"
            ? `《${n.title}》 · ${SPECIES_META[species].label} · 缺水 ${idle} 天`
            : state === "bloom"
              ? `《${n.title}》 · ${SPECIES_META[species].label} · 已开花`
              : state === "sprout"
                ? `《${n.title}》 · 刚播种`
                : `《${n.title}》 · 生长中`;
        return {
          id: n.id,
          title: n.title,
          state,
          species,
          tip,
          href: hrefFor ? hrefFor(n) : `/notes/${n.id}`,
        };
      }),
    };
  });
}

/** 首页统计：在种 N 株 / 开花 N 次 / 待浇 N 畦 */
export function gardenStats(notes: Note[], posts: Post[]) {
  const wilted = notes.filter((n) => notePlantState(n) === "wilted").length;
  return {
    planted: notes.length,
    bloomed: posts.filter((p) => p.status === "published").length,
    thirsty: wilted,
  };
}
