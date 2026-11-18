import { useMemo } from "react";
import type { ReactNode } from "react";

import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetMood, type PetProps, type Season } from "./petkit";
import { STAGE_DEFS, type StageNo } from "@/lib/blindbag/evolution";
import type { BodyPlan, SpiritType } from "@/lib/blindbag/types";

/**
 * 批量开模生成器：原型 × 属性配色 × 变体部件 × 种子随机。
 *
 * 20 个高质量原型覆盖 7 体派；每只宠物的造型由 id 确定性生成
 * （同 id 永远同一张脸/配色/部件），三段进化自动生长：
 * 幼崽期缩小提亮无附件 → 成长期定型 → 成熟期放大加深 + 王者配件 + 光环。
 */

/* ================= 种子随机 ================= */

function rngOf(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

const pick = <T,>(rng: () => number, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
const chance = (rng: () => number, p: number) => rng() < p;

/* ================= 属性配色 ================= */

interface Palette {
  body: [string, string];
  belly: string;
  accent: string;
  ink: string;
}

const PALETTES: Record<SpiritType, Palette> = {
  grass: { body: ["#a5e06b", "#5fae3e"], belly: "#eaf7d8", accent: "#ff9d5c", ink: "#2e4a22" },
  water: { body: ["#7cc8f2", "#3a86cf"], belly: "#dff2ff", accent: "#ffd93d", ink: "#1e3c5e" },
  fire: { body: ["#ffb35f", "#ec6a30"], belly: "#ffe3c2", accent: "#ffd93d", ink: "#4a2418" },
  wind: { body: ["#6fd6bd", "#2f9e83"], belly: "#e2fbf4", accent: "#fff3c2", ink: "#1e4a40" },
  earth: { body: ["#d3b283", "#9c7a4a"], belly: "#f3e8d2", accent: "#8bc34a", ink: "#4a3820" },
  ice: { body: ["#a8e0f7", "#57aed8"], belly: "#eaf9ff", accent: "#d3f0ff", ink: "#1e4258" },
  thunder: { body: ["#ffe066", "#e0a800"], belly: "#fff7d1", accent: "#7a4bd6", ink: "#4a3800" },
  light: { body: ["#ffe89a", "#e8b445"], belly: "#fff9e0", accent: "#ffffff", ink: "#5a4010" },
  dark: { body: ["#9b6bff", "#5f34b8"], belly: "#e6dbff", accent: "#ffd93d", ink: "#2e1a5a" },
  super: { body: ["#ff9ec0", "#e8548f"], belly: "#ffe3ee", accent: "#ffd93d", ink: "#4e1a34" },
  time: { body: ["#e0b96a", "#a8781e"], belly: "#f7ecd4", accent: "#6fcf4b", ink: "#3e2c0a" },
  dream: { body: ["#c2a1ff", "#8a5ce8"], belly: "#efe6ff", accent: "#ff9ec0", ink: "#341a5e" },
  life: { body: ["#7de0a8", "#2fa06a"], belly: "#e2fbef", accent: "#ffd93d", ink: "#14432a" },
  machine: { body: ["#a8bcd4", "#5e7894"], belly: "#e8eef5", accent: "#ffd93d", ink: "#26344a" },
};

function mix(hex: string, target: string, amt: number): string {
  const n = hex.replace("#", "");
  const t = target.replace("#", "");
  const ch = (a: number, b: number) => Math.round(a + (b - a) * amt);
  const r = ch(parseInt(n.slice(0, 2), 16), parseInt(t.slice(0, 2), 16));
  const g = ch(parseInt(n.slice(2, 4), 16), parseInt(t.slice(4, 6), 16));
  const b = ch(parseInt(n.slice(4, 6), 16), parseInt(t.slice(6, 8), 16));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

/* ================= 变体部件 ================= */

type Ears = "none" | "round" | "pointy" | "long" | "fin" | "cat";
type Horn = "none" | "single" | "twin" | "antenna";
type Tail = "none" | "stub" | "puff" | "long" | "fin" | "flame";
type Back = "none" | "wings" | "leafy" | "spikes" | "shell";

interface Variants {
  ears: Ears;
  horn: Horn;
  tail: Tail;
  back: Back;
  pattern: "none" | "belly" | "spots" | "stripes";
  flip: boolean; // 细节镜像，增加差异感
}

function rollVariants(rng: () => number, plan: BodyPlan): Variants {
  const bio = plan !== "artifact" && plan !== "colony";
  const floaty = plan === "float";
  return {
    ears: bio ? pick(rng, ["none", "round", "pointy", "long", "fin", "cat"] as const) : "none",
    horn: bio && chance(rng, 0.4) ? pick(rng, ["single", "twin", "antenna"] as const) : chance(rng, 0.3) ? "antenna" : "none",
    tail: bio && !floaty ? pick(rng, ["none", "stub", "puff", "long", "fin", "flame"] as const) : "none",
    back: bio && chance(rng, 0.45) ? pick(rng, ["none", "wings", "leafy", "spikes", "shell"] as const) : "none",
    pattern: pick(rng, ["none", "belly", "spots", "stripes", "none", "belly"] as const),
    flip: chance(rng, 0.5),
  };
}

/** 部件绘制：以锚点为基准 */
function drawEars(kind: Ears, x: number, y: number, c: string, c2: string, ink: string, flip: boolean): ReactNode {
  const s = flip ? -1 : 1;
  switch (kind) {
    case "round":
      return (
        <g>
          <circle cx={x - 16 * s} cy={y - 6} r={8} fill={c} stroke={ink} strokeWidth={2.6} />
          <circle cx={x + 16 * s} cy={y - 6} r={8} fill={c} stroke={ink} strokeWidth={2.6} />
        </g>
      );
    case "pointy":
      return (
        <g>
          <path d={`M${x - 20 * s} ${y + 2}l-4 -16l13 8z`} fill={c} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
          <path d={`M${x + 20 * s} ${y + 2}l4 -16l-13 8z`} fill={c} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
        </g>
      );
    case "long":
      return (
        <g>
          <ellipse cx={x - 10 * s} cy={y - 22} rx={5.5} ry={17} fill={c} stroke={ink} strokeWidth={2.4} transform={`rotate(${-8 * s} ${x - 10 * s} ${y - 22})`} />
          <ellipse cx={x + 12 * s} cy={y - 24} rx={5.5} ry={18} fill={c2} stroke={ink} strokeWidth={2.4} transform={`rotate(${7 * s} ${x + 12 * s} ${y - 24})`} />
        </g>
      );
    case "fin":
      return (
        <g>
          <path d={`M${x - 18 * s} ${y - 2}q-13 3 -11 12q10 4 15 -6z`} fill={c2} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
          <path d={`M${x + 18 * s} ${y - 2}q13 3 11 12q-10 4 -15 -6z`} fill={c2} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
        </g>
      );
    case "cat":
      return (
        <g>
          <path d={`M${x - 18 * s} ${y - 2}q-8 -14 1 -18q8 4 8 16z`} fill={c} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
          <path d={`M${x + 18 * s} ${y - 2}q8 -14 -1 -18q-8 4 -8 16z`} fill={c} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
          <path d={`M${x - 15 * s} ${y - 8}q-3 -6 1 -8q3 2 3 8z`} fill="#ff9fb4" stroke="none" />
          <path d={`M${x + 15 * s} ${y - 8}q3 -6 -1 -8q-3 2 -3 8z`} fill="#ff9fb4" stroke="none" />
        </g>
      );
    default:
      return null;
  }
}

function drawHorn(kind: Horn, x: number, y: number, c: string, ink: string): ReactNode {
  switch (kind) {
    case "single":
      return <path d={`M${x} ${y + 2}l-4 -14l9 3z`} fill={c} stroke={ink} strokeWidth={2.3} strokeLinejoin="round" />;
    case "twin":
      return (
        <g>
          <path d={`M${x - 10} ${y + 3}q-7 -10 -3 -15q7 3 7 13z`} fill={c} stroke={ink} strokeWidth={2.3} strokeLinejoin="round" />
          <path d={`M${x + 10} ${y + 3}q7 -10 3 -15q-7 3 -7 13z`} fill={c} stroke={ink} strokeWidth={2.3} strokeLinejoin="round" />
        </g>
      );
    case "antenna":
      return (
        <g>
          <path d={`M${x} ${y + 4}v-14`} stroke={ink} strokeWidth={2.6} strokeLinecap="round" />
          <circle cx={x} cy={y - 14} r={4.5} fill={c} stroke={ink} strokeWidth={2.2} />
        </g>
      );
    default:
      return null;
  }
}

function drawTail(kind: Tail, x: number, y: number, c: string, c2: string, ink: string, flip: boolean): ReactNode {
  const s = flip ? -1 : 1;
  switch (kind) {
    case "stub":
      return <ellipse cx={x + 6 * s} cy={y} rx={7} ry={6} fill={c} stroke={ink} strokeWidth={2.5} />;
    case "puff":
      return (
        <g>
          <circle cx={x + 12 * s} cy={y - 4} r={9} fill={c2} stroke={ink} strokeWidth={2.5} />
          <circle cx={x + 8 * s} cy={y - 7} r={3} fill="#fff" opacity={0.7} stroke="none" />
        </g>
      );
    case "long":
      return (
        <path
          d={`M${x} ${y}q${16 * s} 2 ${20 * s} -10q${3 * s} -8 -${3 * s} -11`}
          fill="none"
          stroke={c}
          strokeWidth={7}
          strokeLinecap="round"
        />
      );
    case "fin":
      return (
        <path d={`M${x + 2 * s} ${y - 8}q${14 * s} -4 ${16 * s} 8q-${8 * s} 8 -${16 * s} 2z`} fill={c2} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
      );
    case "flame":
      return (
        <path
          d={`M${x + 4 * s} ${y + 2}c${3 * s} -8 ${10 * s} -10 ${9 * s} -16c${6 * s} 5 ${6 * s} 12 -${1 * s} 17q-${5 * s} 2 -${8 * s} -1z`}
          fill="#ffb03b"
          stroke={ink}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
      );
    default:
      return null;
  }
}

function drawBack(kind: Back, x: number, y: number, c: string, c2: string, ink: string): ReactNode {
  switch (kind) {
    case "wings":
      return (
        <g>
          <path d={`M${x - 22} ${y}q-20 -14 -28 -6q6 14 26 14z`} fill={c2} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
          <path d={`M${x + 22} ${y}q20 -14 28 -6q-6 14 -26 14z`} fill={c2} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
        </g>
      );
    case "leafy":
      return (
        <g>
          <path d={`M${x - 10} ${y - 4}q-12 -8 -20 -4q6 10 20 8z`} fill={c2} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
          <path d={`M${x + 10} ${y - 4}q12 -8 20 -4q-6 10 -20 8z`} fill={c2} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
        </g>
      );
    case "spikes":
      return (
        <g fill={c2} stroke={ink} strokeWidth={2.2} strokeLinejoin="round">
          <path d={`M${x - 14} ${y + 4}l-4 -10l8 3z`} />
          <path d={`M${x} ${y}l-4 -12l8 3z`} />
          <path d={`M${x + 14} ${y + 4}l-4 -10l8 3z`} />
        </g>
      );
    case "shell":
      return (
        <path d={`M${x - 20} ${y + 4}a20 15 0 0 1 40 0z`} fill={c2} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
      );
    default:
      return null;
  }
}

/* ================= 原型 ================= */

interface ArchCtx {
  uid: string;
  c1: string;
  c2: string;
  belly: string;
  accent: string;
  ink: string;
  v: Variants;
  stage: StageNo;
}

interface ArchResult {
  body: ReactNode;
  face: { cx: number; eyeY: number; eyeDX: number; eyeR: number; mouthY: number; mouthW: number };
  anchors: { headTop: [number, number]; headSide: [number, number]; tailBase: [number, number]; back: [number, number] };
  mouthBase?: "smile" | "fang" | "w" | "tongue";
  pupil?: "round" | "star" | "flame" | "ring";
  noShadow?: boolean;
  shadow?: { cx: number; cy: number; rx: number };
}

type Archetype = (o: ArchCtx) => ArchResult;

/** 统一的小短腿 */
const stubFeet = (ink: string, c: string, y = 103, dx = 12): ReactNode => (
  <g>
    <ellipse cx={60 - dx} cy={y} rx={8} ry={5} fill={c} stroke={ink} strokeWidth={2.6} />
    <ellipse cx={60 + dx} cy={y} rx={8} ry={5} fill={c} stroke={ink} strokeWidth={2.6} />
  </g>
);

const ARCHETYPES: Record<string, Archetype> = {
  /* ---------- 元素系 ---------- */
  orb: (o) => ({
    body: (
      <g>
        {stubFeet(o.ink, o.c2)}
        <circle cx={60} cy={80} r={30} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <ellipse cx={60} cy={92} rx={14} ry={10} fill={o.belly} opacity={0.9} />
      </g>
    ),
    face: { cx: 60, eyeY: 76, eyeDX: 10, eyeR: 7.2, mouthY: 88, mouthW: 13 },
    anchors: { headTop: [60, 48], headSide: [88, 66], tailBase: [88, 92], back: [60, 58] },
    shadow: { cx: 60, cy: 108, rx: 28 },
  }),
  drop: (o) => ({
    body: (
      <g>
        {stubFeet(o.ink, o.c2, 102, 11)}
        <path d="M60 36c14 16 27 27 27 39a27 21 0 0 1 -54 0c0-12 13-23 27-39z" fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <ellipse cx={60} cy={90} rx={13} ry={10} fill={o.belly} opacity={0.9} />
      </g>
    ),
    face: { cx: 60, eyeY: 78, eyeDX: 9.5, eyeR: 7, mouthY: 90, mouthW: 13 },
    anchors: { headTop: [60, 34], headSide: [86, 62], tailBase: [86, 90], back: [60, 52] },
  }),
  crystal: (o) => ({
    body: (
      <g>
        <path d="M60 42l24 16v34l-24 16l-24-16v-34z" fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} strokeLinejoin="round" />
        <path d="M60 46l16 12v28l-16 12z" fill="#fff" opacity={0.28} stroke="none" />
        {stubFeet(o.ink, o.c2, 106, 10)}
      </g>
    ),
    face: { cx: 60, eyeY: 78, eyeDX: 9.5, eyeR: 7, mouthY: 90, mouthW: 12 },
    anchors: { headTop: [60, 40], headSide: [84, 60], tailBase: [84, 90], back: [60, 52] },
  }),
  puff: (o) => ({
    body: (
      <g>
        <g fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3}>
          <circle cx={42} cy={82} r={18} />
          <circle cx={78} cy={82} r={18} />
          <circle cx={60} cy={72} r={22} />
        </g>
        <rect x="38" y="92" width="44" height="14" rx="7" fill={`url(#${o.uid}-b)`} stroke="none" />
        <path d="M38 100h44" stroke={o.ink} strokeWidth={2.4} fill="none" />
        {stubFeet(o.ink, o.c2, 104, 12)}
      </g>
    ),
    face: { cx: 60, eyeY: 78, eyeDX: 10.5, eyeR: 7, mouthY: 90, mouthW: 14 },
    anchors: { headTop: [60, 46], headSide: [86, 66], tailBase: [84, 96], back: [60, 50] },
    noShadow: true,
  }),
  /* ---------- 兽系 ---------- */
  quad: (o) => ({
    body: (
      <g>
        <ellipse cx={38} cy={99} rx={7} ry={8} fill={o.c2} stroke={o.ink} strokeWidth={2.5} />
        <ellipse cx={82} cy={99} rx={7} ry={8} fill={o.c2} stroke={o.ink} strokeWidth={2.5} />
        <ellipse cx={60} cy={80} rx={30} ry={22} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <circle cx={60} cy={54} r={21} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <g className="pt-limb-l">
          <ellipse cx={47} cy={100} rx={7.5} ry={6} fill={o.c1} stroke={o.ink} strokeWidth={2.5} />
        </g>
        <g className="pt-limb-r">
          <ellipse cx={73} cy={100} rx={7.5} ry={6} fill={o.c1} stroke={o.ink} strokeWidth={2.5} />
        </g>
        <ellipse cx={60} cy={88} rx={14} ry={10} fill={o.belly} opacity={0.9} />
      </g>
    ),
    face: { cx: 60, eyeY: 56, eyeDX: 9, eyeR: 6.6, mouthY: 68, mouthW: 12 },
    anchors: { headTop: [60, 31], headSide: [80, 48], tailBase: [88, 84], back: [60, 60] },
    mouthBase: "w",
  }),
  feline: (o) => ({
    body: (
      <g>
        <path d="M42 104q-8 -26 8 -34h20q16 8 8 34z" fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} strokeLinejoin="round" />
        <ellipse cx={60} cy={98} rx={12} ry={8} fill={o.belly} opacity={0.9} />
        <circle cx={60} cy={56} r={23} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        {stubFeet(o.ink, o.c2, 105, 14)}
      </g>
    ),
    face: { cx: 60, eyeY: 58, eyeDX: 9.5, eyeR: 7, mouthY: 70, mouthW: 12 },
    anchors: { headTop: [60, 31], headSide: [82, 48], tailBase: [78, 100], back: [60, 74] },
    mouthBase: "w",
    pupil: "round",
  }),
  canine: (o) => ({
    body: (
      <g>
        <ellipse cx={60} cy={84} rx={28} ry={21} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <circle cx={60} cy={52} r={22} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <ellipse cx={60} cy={64} rx={11} ry={8} fill={o.belly} stroke={o.ink} strokeWidth={2.2} />
        <circle cx={60} cy={60} r={3.2} fill={o.ink} stroke="none" />
        <ellipse cx={60} cy={92} rx={13} ry={9} fill={o.belly} opacity={0.9} />
        {stubFeet(o.ink, o.c2, 104, 14)}
      </g>
    ),
    face: { cx: 60, eyeY: 50, eyeDX: 9.5, eyeR: 6.8, mouthY: 66, mouthW: 11 },
    anchors: { headTop: [60, 28], headSide: [81, 44], tailBase: [86, 88], back: [60, 64] },
    mouthBase: "fang",
  }),
  rodent: (o) => ({
    body: (
      <g>
        {stubFeet(o.ink, o.c2, 104, 10)}
        <ellipse cx={60} cy={86} rx={26} ry={22} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <ellipse cx={60} cy={94} rx={14} ry={11} fill={o.belly} opacity={0.9} />
        <circle cx={60} cy={56} r={22} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
      </g>
    ),
    face: { cx: 60, eyeY: 60, eyeDX: 9, eyeR: 7, mouthY: 72, mouthW: 12 },
    anchors: { headTop: [60, 32], headSide: [81, 50], tailBase: [84, 94], back: [60, 66] },
    mouthBase: "tongue",
  }),
  avian: (o) => ({
    body: (
      <g>
        {stubFeet(o.ink, "#e8a84e", 104, 9)}
        <ellipse cx={60} cy={82} rx={25} ry={24} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <ellipse cx={60} cy={92} rx={12} ry={11} fill={o.belly} opacity={0.95} />
        <circle cx={60} cy={50} r={19} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <path d={`M40 84q-14 2 -18 12q12 6 24 -4z`} fill={o.c2} stroke={o.ink} strokeWidth={2.5} strokeLinejoin="round" />
        <path d={`M80 84q14 2 18 12q-12 6 -24 -4z`} fill={o.c2} stroke={o.ink} strokeWidth={2.5} strokeLinejoin="round" />
        <path d={`M56 74l4 5l4 -5l-4 -3z`} fill={o.accent} stroke={o.ink} strokeWidth={1.8} strokeLinejoin="round" />
      </g>
    ),
    face: { cx: 60, eyeY: 52, eyeDX: 8.5, eyeR: 6.4, mouthY: 74, mouthW: 10 },
    anchors: { headTop: [60, 29], headSide: [78, 44], tailBase: [60, 104], back: [60, 62] },
    noShadow: true,
  }),
  /* ---------- 类人系 ---------- */
  imp: (o) => ({
    body: (
      <g>
        {stubFeet(o.ink, o.c2, 104, 9)}
        <path d="M47 102v-20a13 13 0 0 1 26 0v20z" fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3} strokeLinejoin="round" />
        <ellipse cx={40} cy={82} rx={5} ry={8} fill={o.c1} stroke={o.ink} strokeWidth={2.4} transform="rotate(16 40 82)" />
        <ellipse cx={80} cy={82} rx={5} ry={8} fill={o.c1} stroke={o.ink} strokeWidth={2.4} transform="rotate(-16 80 82)" />
        <circle cx={60} cy={48} r={22} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
      </g>
    ),
    face: { cx: 60, eyeY: 52, eyeDX: 9, eyeR: 6.8, mouthY: 64, mouthW: 12 },
    anchors: { headTop: [60, 26], headSide: [81, 40], tailBase: [64, 100], back: [60, 62] },
    mouthBase: "fang",
  }),
  knight: (o) => ({
    body: (
      <g>
        {stubFeet(o.ink, o.c2, 104, 11)}
        <path d="M44 100v-22a16 16 0 0 1 32 0v22z" fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3} strokeLinejoin="round" />
        <path d="M44 92h32" stroke={o.ink} strokeWidth={2.2} opacity={0.5} />
        <ellipse cx={41} cy={80} rx={7} ry={9} fill={o.c2} stroke={o.ink} strokeWidth={2.4} />
        <ellipse cx={79} cy={80} rx={7} ry={9} fill={o.c2} stroke={o.ink} strokeWidth={2.4} />
        <circle cx={60} cy={46} r={22} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <path d="M42 42q18 -14 36 0" fill="none" stroke={o.ink} strokeWidth={2.6} />
      </g>
    ),
    face: { cx: 60, eyeY: 54, eyeDX: 9, eyeR: 6.6, mouthY: 66, mouthW: 12 },
    anchors: { headTop: [60, 24], headSide: [81, 38], tailBase: [70, 100], back: [60, 60] },
  }),
  sage: (o) => ({
    body: (
      <g>
        <path d="M40 106q-2 -34 20 -34t20 34z" fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} strokeLinejoin="round" />
        <path d="M42 96q18 6 36 0" fill="none" stroke={o.ink} strokeWidth={2} opacity={0.5} />
        <circle cx={60} cy={48} r={22} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <ellipse cx={40} cy={84} rx={5} ry={8} fill={o.c1} stroke={o.ink} strokeWidth={2.4} />
        <ellipse cx={80} cy={84} rx={5} ry={8} fill={o.c1} stroke={o.ink} strokeWidth={2.4} />
      </g>
    ),
    face: { cx: 60, eyeY: 52, eyeDX: 9, eyeR: 6.8, mouthY: 64, mouthW: 12 },
    anchors: { headTop: [60, 26], headSide: [81, 40], tailBase: [74, 102], back: [60, 60] },
  }),
  rogue: (o) => ({
    body: (
      <g>
        {stubFeet(o.ink, o.c2, 104, 9)}
        <path d="M46 102v-20a14 14 0 0 1 28 0v20z" fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3} strokeLinejoin="round" />
        <path d="M50 62q10 8 20 0" fill="none" stroke={o.ink} strokeWidth={2.2} opacity={0.5} />
        <circle cx={60} cy={46} r={22} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <path d="M38 44q0 -22 22 -22t22 22l-6 2q-2 -16 -16 -16t-16 16z" fill={o.c2} stroke={o.ink} strokeWidth={2.8} strokeLinejoin="round" />
      </g>
    ),
    face: { cx: 60, eyeY: 54, eyeDX: 9, eyeR: 6.6, mouthY: 66, mouthW: 12 },
    anchors: { headTop: [60, 22], headSide: [81, 38], tailBase: [66, 100], back: [60, 62] },
    pupil: "round",
  }),
  /* ---------- 器物系 ---------- */
  teapot: (o) => ({
    body: (
      <g>
        {stubFeet(o.ink, o.c2, 104, 12)}
        <ellipse cx={62} cy={82} rx={27} ry={22} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <path d="M36 76q-14 -2 -16 10q8 6 18 0z" fill={o.c2} stroke={o.ink} strokeWidth={2.6} strokeLinejoin="round" />
        <path d="M88 70q14 -2 14 10q-10 8 -18 2" fill="none" stroke={o.ink} strokeWidth={4.4} strokeLinecap="round" />
        <ellipse cx={62} cy={60} rx={17} ry={6} fill={o.c2} stroke={o.ink} strokeWidth={2.6} />
        <circle cx={62} cy={52} r={5} fill={o.accent} stroke={o.ink} strokeWidth={2.3} />
        <ellipse cx={62} cy={88} rx={12} ry={9} fill={o.belly} opacity={0.9} />
      </g>
    ),
    face: { cx: 62, eyeY: 78, eyeDX: 9.5, eyeR: 6.8, mouthY: 90, mouthW: 12 },
    anchors: { headTop: [62, 48], headSide: [90, 64], tailBase: [90, 80], back: [62, 58] },
  }),
  clock: (o) => ({
    body: (
      <g>
        {stubFeet(o.ink, o.c2, 104, 12)}
        <path d="M42 24q-10 -10 -4 -16q8 2 10 12z" fill={o.c2} stroke={o.ink} strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M78 24q10 -10 4 -16q-8 2 -10 12z" fill={o.c2} stroke={o.ink} strokeWidth={2.5} strokeLinejoin="round" />
        <rect x="30" y="26" width="60" height="72" rx={16} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <circle cx={60} cy={62} r={20} fill={o.belly} stroke={o.ink} strokeWidth={2.6} />
        <path d="M60 62v-10M60 62l7 5" stroke={o.ink} strokeWidth={2.2} strokeLinecap="round" />
      </g>
    ),
    face: { cx: 60, eyeY: 44, eyeDX: 9.5, eyeR: 6.4, mouthY: 88, mouthW: 12 },
    anchors: { headTop: [60, 22], headSide: [90, 44], tailBase: [90, 84], back: [60, 26] },
    mouthBase: "w",
  }),
  book: (o) => ({
    body: (
      <g>
        {stubFeet(o.ink, o.c2, 104, 10)}
        <path d="M34 36h52v62q-26 8 -52 0z" fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} strokeLinejoin="round" />
        <path d="M60 36v64" stroke={o.ink} strokeWidth={2.4} />
        <path d="M40 52h14M40 60h12M66 52h14M66 60h12" stroke={o.ink} strokeWidth={1.8} opacity={0.55} />
        <path d="M34 36q26 -10 52 0" fill="none" stroke={o.ink} strokeWidth={2.6} />
      </g>
    ),
    face: { cx: 60, eyeY: 76, eyeDX: 9.5, eyeR: 6.6, mouthY: 89, mouthW: 12 },
    anchors: { headTop: [60, 32], headSide: [88, 56], tailBase: [86, 96], back: [60, 40] },
  }),
  lantern: (o) => ({
    body: (
      <g>
        <path d="M60 12q10 4 0 10q-10 -6 0 -10z" fill="none" stroke={o.ink} strokeWidth={3} />
        <rect x="42" y="22" width="36" height="8" rx={4} fill={o.c2} stroke={o.ink} strokeWidth={2.5} />
        <rect x="38" y="30" width="44" height="66" rx={14} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <ellipse cx={60} cy={63} rx={15} ry={19} fill={o.belly} opacity={0.95} stroke={o.ink} strokeWidth={2.2} />
        <rect x="42" y="94" width="36" height="7" rx={3.5} fill={o.c2} stroke={o.ink} strokeWidth={2.5} />
      </g>
    ),
    face: { cx: 60, eyeY: 58, eyeDX: 9, eyeR: 6.6, mouthY: 74, mouthW: 12 },
    anchors: { headTop: [60, 20], headSide: [82, 44], tailBase: [80, 98], back: [60, 30] },
    mouthBase: "w",
  }),
  /* ---------- 飞浮系 ---------- */
  wisp: (o) => ({
    body: (
      <g>
        <path
          d="M60 34c-17 0 -27 13 -28 30c-1 15 10 27 28 27c10 0 17 -3 22 -8l-6 -3l7 -4l-6 -3q4 -4 5 -9c-1 -17 -11 -30 -22 -30z"
          fill={`url(#${o.uid}-b)`}
          stroke={o.ink}
          strokeWidth={3.1}
          strokeLinejoin="round"
        />
        <ellipse cx={58} cy={78} rx={12} ry={9} fill={o.belly} opacity={0.9} />
      </g>
    ),
    face: { cx: 60, eyeY: 64, eyeDX: 9.5, eyeR: 7, mouthY: 77, mouthW: 12 },
    anchors: { headTop: [60, 34], headSide: [86, 58], tailBase: [80, 88], back: [60, 52] },
    noShadow: true,
    mouthBase: "w",
  }),
  balloon: (o) => ({
    body: (
      <g>
        <path d="M60 96q-4 8 2 14M62 110q-6 4 -2 10" fill="none" stroke={o.ink} strokeWidth={2} strokeLinecap="round" />
        <ellipse cx={60} cy={68} rx={28} ry={32} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <path d="M54 100l6 -6l6 6z" fill={o.c2} stroke={o.ink} strokeWidth={2.4} strokeLinejoin="round" />
        <ellipse cx={48} cy={54} rx={8} ry={12} fill="#fff" opacity={0.4} stroke="none" transform="rotate(-18 48 54)" />
      </g>
    ),
    face: { cx: 60, eyeY: 66, eyeDX: 10, eyeR: 7.2, mouthY: 80, mouthW: 13 },
    anchors: { headTop: [60, 34], headSide: [86, 56], tailBase: [60, 96], back: [60, 44] },
    noShadow: true,
  }),
  /* ---------- 龙系 ---------- */
  serpent: (o) => ({
    body: (
      <g>
        <ellipse cx={60} cy={98} rx={26} ry={10} fill={o.c2} stroke={o.ink} strokeWidth={3} />
        <ellipse cx={60} cy={86} rx={20} ry={9} fill={o.c1} stroke={o.ink} strokeWidth={3} />
        <circle cx={60} cy={54} r={22} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <path d="M40 76q20 12 40 0" fill="none" stroke={o.ink} strokeWidth={2.4} opacity={0.6} />
      </g>
    ),
    face: { cx: 60, eyeY: 52, eyeDX: 9.5, eyeR: 7.2, mouthY: 65, mouthW: 13 },
    anchors: { headTop: [60, 30], headSide: [81, 46], tailBase: [84, 96], back: [60, 68] },
    mouthBase: "fang",
  }),
  wyrm: (o) => ({
    body: (
      <g>
        <ellipse cx={36} cy={99} rx={7} ry={8} fill={o.c2} stroke={o.ink} strokeWidth={2.5} />
        <ellipse cx={84} cy={99} rx={7} ry={8} fill={o.c2} stroke={o.ink} strokeWidth={2.5} />
        <ellipse cx={60} cy={82} rx={29} ry={21} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <circle cx={60} cy={52} r={21} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <path d="M52 44q8 -14 16 0q-8 6 -16 0z" fill={o.c2} stroke={o.ink} strokeWidth={2.3} strokeLinejoin="round" />
        <ellipse cx={47} cy={100} rx={7.5} ry={6} fill={o.c1} stroke={o.ink} strokeWidth={2.5} />
        <ellipse cx={73} cy={100} rx={7.5} ry={6} fill={o.c1} stroke={o.ink} strokeWidth={2.5} />
        <ellipse cx={60} cy={90} rx={13} ry={9} fill={o.belly} opacity={0.9} />
      </g>
    ),
    face: { cx: 60, eyeY: 54, eyeDX: 9, eyeR: 6.8, mouthY: 66, mouthW: 12 },
    anchors: { headTop: [60, 29], headSide: [80, 46], tailBase: [87, 86], back: [60, 62] },
    mouthBase: "fang",
  }),
  /* ---------- 群落系 ---------- */
  cluster: (o) => ({
    body: (
      <g>
        {stubFeet(o.ink, o.c2, 104, 14)}
        <circle cx={30} cy={86} r={13} fill={o.c2} stroke={o.ink} strokeWidth={2.6} />
        <circle cx={92} cy={88} r={11} fill={o.c2} stroke={o.ink} strokeWidth={2.6} />
        <circle cx={30} cy={82} r={3} fill={o.ink} stroke="none" />
        <circle cx={92} cy={84} r={3} fill={o.ink} stroke="none" />
        <circle cx={60} cy={80} r={27} fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} />
        <ellipse cx={60} cy={92} rx={13} ry={9} fill={o.belly} opacity={0.9} />
      </g>
    ),
    face: { cx: 60, eyeY: 76, eyeDX: 10, eyeR: 7, mouthY: 88, mouthW: 13 },
    anchors: { headTop: [60, 51], headSide: [86, 68], tailBase: [88, 92], back: [60, 56] },
  }),
  slime: (o) => ({
    body: (
      <g>
        <path d="M34 100q-4 -18 10 -18q13 0 10 18z" fill={o.c2} stroke={o.ink} strokeWidth={2.6} strokeLinejoin="round" />
        <circle cx={41} cy={90} r={2.2} fill={o.ink} stroke="none" />
        <path d="M86 100q-4 -18 10 -18q13 0 10 18z" fill={o.c2} stroke={o.ink} strokeWidth={2.6} strokeLinejoin="round" />
        <circle cx={93} cy={90} r={2.2} fill={o.ink} stroke="none" />
        <path d="M42 96q-6 -22 18 -22t18 22q-18 8 -36 0z" fill={`url(#${o.uid}-b)`} stroke={o.ink} strokeWidth={3.1} strokeLinejoin="round" />
        <ellipse cx={60} cy={90} rx={11} ry={7} fill={o.belly} opacity={0.9} />
      </g>
    ),
    face: { cx: 60, eyeY: 84, eyeDX: 9.5, eyeR: 7, mouthY: 96, mouthW: 12 },
    anchors: { headTop: [60, 72], headSide: [80, 82], tailBase: [84, 96], back: [60, 76] },
  }),
};

/* ================= 组装 ================= */

export interface GeneratedPetProps extends PetProps {
  genId: string;
  type: SpiritType;
  plan: BodyPlan;
  stage?: StageNo;
}

export function GeneratedPet({ genId, type, plan, stage = 0, mood = "normal", shiny = false, season }: GeneratedPetProps) {
  const uid = usePetId();

  const built = useMemo(() => {
    const rng = rngOf(genId);
    const v = rollVariants(rng, plan);
    const pal = PALETTES[type];
    const stageShift = stage === 0 ? 1 : stage === 2 ? -1 : 0;
    const c1 = stageShift > 0 ? mix(pal.body[0], "#ffffff", 0.14) : stageShift < 0 ? mix(pal.body[0], "#000000", 0.1) : pal.body[0];
    const c2 = stageShift > 0 ? mix(pal.body[1], "#ffffff", 0.1) : stageShift < 0 ? mix(pal.body[1], "#000000", 0.12) : pal.body[1];
    const archFn = ARCHETYPES[archetypeOf(genId, plan)];
    const ctx: ArchCtx = { uid, c1, c2, belly: pal.belly, accent: pal.accent, ink: pal.ink, v, stage };
    const res = archFn(ctx);
    return { res, v, c1, c2, pal };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [genId, type, plan, stage, uid]);

  const { res, v, c1, c2, pal } = built;
  const ink = pal.ink;
  const isUlt = stage === 3;
  const isMature = stage >= 2;
  const scale = stage === 0 ? 0.88 : stage === 2 ? 1.05 : 1;
  const face = isUlt
    ? { cx: 60, eyeY: 42, eyeDX: 9.5, eyeR: 7, mouthY: 56, mouthW: 13 }
    : res.face;
  const headAnchor = isUlt
    ? { top: [60, 15] as [number, number], side: [86, 24] as [number, number] }
    : { top: res.anchors.headTop, side: res.anchors.headSide };
  const mouthBase = res.mouthBase ?? "smile";
  const pupil = res.pupil ?? "round";
  const moodOverride = mood;
  const glowColor = `${pal.accent}99`;

  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c1} />
          <stop offset="1" stopColor={c2} />
        </linearGradient>
        <linearGradient id={`${uid}-cape`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(c2, "#000000", 0.25)} />
          <stop offset="1" stopColor={mix(c2, "#000000", 0.45)} />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      {!res.noShadow && !isUlt && <PetShadow cx={res.shadow?.cx ?? 60} cy={res.shadow?.cy ?? 108} rx={res.shadow?.rx ?? 28} />}

      <g
        className="pt-root"
        filter={isUlt ? `drop-shadow(0 0 9px ${glowColor})` : shiny ? `url(#${uid}-hue)` : undefined}
        transform={isUlt ? undefined : `translate(60 108) scale(${scale}) translate(-60 -108)`}
      >
        {/* 究极期：地面法阵 */}
        {isUlt && (
          <g className="pt-fx-rune" stroke={pal.accent} fill="none" opacity={0.6}>
            <ellipse cx={60} cy={110} rx={36} ry={8.5} strokeWidth={2} strokeDasharray="6 7" />
            <ellipse cx={60} cy={110} rx={24} ry={5.5} strokeWidth={1.4} strokeDasharray="3 5" />
          </g>
        )}
        {/* 究极期：环绕光粒 */}
        {isUlt && (
          <g className="pt-fx-orbit" fill={pal.accent} stroke="none">
            <circle cx={18} cy={64} r={3} opacity={0.9} />
            <circle cx={102} cy={52} r={2.4} opacity={0.75} />
            <circle cx={96} cy={86} r={2} opacity={0.6} />
            <circle cx={24} cy={40} r={1.8} opacity={0.5} />
          </g>
        )}

        {/* 尾巴（身后） */}
        {!isUlt && (
          <g className="pt-tail">
            {v.tail !== "none" && drawTail(v.tail, res.anchors.tailBase[0], res.anchors.tailBase[1], c1, c2, ink, v.flip)}
          </g>
        )}
        {isUlt && (
          <g className="pt-tail">
            {v.tail !== "none" && drawTail(v.tail, 86, 96, c1, c2, ink, v.flip)}
          </g>
        )}

        <g className="pt-body">
          {/* 究极期：披风 */}
          {isUlt && (
            <g className="pt-cape">
              <path
                d="M42 62l-11 40q6 5 13 2l3 6l6 -4l4 5l5 -6q8 3 14 -2l-11 -41z"
                fill={`url(#${uid}-cape)`}
                stroke={ink}
                strokeWidth={2.8}
                strokeLinejoin="round"
              />
              <g fill={pal.accent} stroke="none" opacity={0.85}>
                <circle cx={36} cy={94} r={1.6} />
                <circle cx={56} cy={102} r={1.4} />
                <circle cx={78} cy={96} r={1.6} />
              </g>
            </g>
          )}

          {/* 背部部件（幼崽期不显，究极期由披风取代） */}
          {stage >= 1 && !isUlt && v.back !== "none" && (
            <g className="pt-back">{drawBack(v.back, res.anchors.back[0], res.anchors.back[1], c1, c2, ink)}</g>
          )}

          {/* 究极期：人形觉醒之躯 */}
          {isUlt ? (
            <g className="pt-hero">
              {/* 双腿 */}
              <path d="M53 94v14" stroke={c2} strokeWidth={7.5} strokeLinecap="round" fill="none" />
              <path d="M67 94v14" stroke={c2} strokeWidth={7.5} strokeLinecap="round" fill="none" />
              <ellipse cx={51} cy={110} rx={7} ry={4.5} fill={c1} stroke={ink} strokeWidth={2.5} />
              <ellipse cx={69} cy={110} rx={7} ry={4.5} fill={c1} stroke={ink} strokeWidth={2.5} />
              {/* 躯干铠 */}
              <path
                d="M46 98v-24a14 14 0 0 1 28 0v24z"
                fill={`url(#${uid}-b)`}
                stroke={ink}
                strokeWidth={3.1}
                strokeLinejoin="round"
              />
              {/* 胸口纹章 */}
              <path
                d="M60 68l5.5 7.5-2 9-3.5 3.5-3.5-3.5-2-9z"
                fill={pal.accent}
                stroke={ink}
                strokeWidth={2.3}
                strokeLinejoin="round"
              />
              <circle cx={60} cy={78} r={2} fill="#fff" opacity={0.9} stroke="none" />
              {/* 肩甲 */}
              <ellipse cx={41} cy={70} rx={8} ry={6.5} fill={c2} stroke={ink} strokeWidth={2.7} />
              <ellipse cx={79} cy={70} rx={8} ry={6.5} fill={c2} stroke={ink} strokeWidth={2.7} />
              {/* 左臂垂拳 */}
              <path d="M45 66q-10 6 -11 18" fill="none" stroke={c2} strokeWidth={7} strokeLinecap="round" />
              <circle cx={33} cy={90} r={6.5} fill={c1} stroke={ink} strokeWidth={2.5} />
              {/* 右臂举拳（力量姿态） */}
              <path d="M75 64q13 -5 17 -19" fill="none" stroke={c2} strokeWidth={7} strokeLinecap="round" />
              <circle cx={93} cy={41} r={7.5} fill={c1} stroke={ink} strokeWidth={2.5} />
              <circle cx={93} cy={41} r={11} fill="none" stroke={pal.accent} strokeWidth={2} opacity={0.7} />
            </g>
          ) : (
            res.body
          )}

          <g className="pt-head">
            {/* 耳朵 */}
            {drawEars(v.ears, face.cx, headAnchor.side[1] - (isUlt ? 8 : 14), c1, c2, ink, v.flip)}
            {/* 角（成熟期加王冠弧，究极期全冠） */}
            {drawHorn(v.horn, headAnchor.top[0], headAnchor.top[1], pal.accent, ink)}
            {stage === 2 && v.horn !== "none" && (
              <path
                d={`M${face.cx - 16} ${headAnchor.top[1] + 2}q16 -10 32 0l-3 4q-13 -8 -26 0z`}
                fill={pal.accent}
                stroke={ink}
                strokeWidth={2}
                opacity={0.85}
                strokeLinejoin="round"
              />
            )}
            {isUlt && (
              <path
                d={`M${face.cx - 22} ${headAnchor.top[1] + 6}q22 -16 44 0l-4 5q-18 -12 -36 0z`}
                fill={pal.accent}
                stroke={ink}
                strokeWidth={2.4}
                opacity={0.9}
                strokeLinejoin="round"
              />
            )}
            {/* 纹样（究极期由铠甲取代） */}
            {v.pattern === "spots" && !isUlt && (
              <g fill={c2} opacity={0.5} stroke="none">
                <circle cx={face.cx - 17} cy={face.mouthY + 12} r={3.4} />
                <circle cx={face.cx + 15} cy={face.mouthY + 9} r={2.6} />
              </g>
            )}
            {v.pattern === "stripes" && !isUlt && (
              <g stroke={c2} strokeWidth={2.6} opacity={0.45} fill="none">
                <path d={`M${face.cx - 22} ${face.mouthY + 10}h9`} />
                <path d={`M${face.cx + 14} ${face.mouthY + 10}h9`} />
              </g>
            )}
            {/* 成熟期战损 */}
            {stage === 2 && (
              <g stroke={ink} strokeWidth={1.8} strokeLinecap="round" opacity={0.7}>
                <path d={`M${face.cx + 18} ${face.eyeY - 9}l5 -4`} />
                <path d={`M${face.cx + 20} ${face.eyeY - 6}l5 -4`} />
              </g>
            )}
            <Seasonal season={season} x={headAnchor.side[0]} y={headAnchor.side[1] - 10} />
            <Face
              uid={uid}
              mood={moodOverride}
              cx={face.cx}
              eyeY={face.eyeY}
              eyeDX={face.eyeDX}
              eyeR={face.eyeR}
              mouthY={face.mouthY}
              mouthW={face.mouthW}
              pupil={isUlt ? "star" : pupil}
              ink={ink}
              mouthBase={mouthBase}
              cheek={mix(c2, "#ff8fa3", 0.55)}
              freckles={v.flip}
            />
          </g>
        </g>

        {/* 成熟期光环 */}
        {stage === 2 && (
          <circle className="pt-fx-orbit" cx={60} cy={84} r={46} fill="none" stroke={pal.accent} strokeWidth={1.8} strokeDasharray="4 10" opacity={0.4} />
        )}
        {/* 幼崽头顶小星 */}
        {stage === 0 && (
          <path
            d={`M${headAnchor.top[0] + 16} ${headAnchor.top[1] - 6}l1.6 3.8 3.8 1.6-3.8 1.6-1.6 3.8-1.6-3.8-3.8-1.6 3.8-1.6z`}
            fill={pal.accent}
            opacity={0.9}
            stroke="none"
          />
        )}
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M13 30l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M106 26l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M106 94l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}


/* ================= 原型分配（由目录脚本回填） ================= */

/** id → 原型名；由 species-gen 目录回填，缺省按体派挑 */
const ARCH_OF: Record<string, string> = {};

export function registerArchetype(id: string, arch: string) {
  ARCH_OF[id] = arch;
}

export function archetypeOf(id: string, plan: BodyPlan): string {
  if (ARCH_OF[id]) return ARCH_OF[id];
  const byPlan: Record<BodyPlan, string> = {
    elemental: "orb",
    beast: "quad",
    humanoid: "imp",
    artifact: "clock",
    float: "wisp",
    dragon: "wyrm",
    colony: "cluster",
  };
  return byPlan[plan];
}

/** 生成器是否接管该 id */
const GEN_IDS = new Set<string>();
export function registerGenerated(id: string, arch: string) {
  GEN_IDS.add(id);
  ARCH_OF[id] = arch;
}
export function isGenerated(id: string): boolean {
  return GEN_IDS.has(id);
}

export type { PetMood, Season };
