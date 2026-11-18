import { useId } from "react";
import type { ReactNode } from "react";

/**
 * 开模宠物共用表情部件库。
 *
 * React 只负责「脸」（表情状态机），GSAP 只负责「动」（actions.ts），
 * 二者分离避免 CSS transform 覆盖 SVG transform 属性的老坑。
 *
 * 所有宠物组件遵循部件命名契约：
 *   .pt-root .pt-body .pt-head .pt-eye-l/r .pt-pupil-l/r .pt-brow-l/r
 *   .pt-mouth .pt-tail .pt-limb-l/r .pt-fx .pt-seasonal
 */

export type PetMood =
  | "normal"
  | "blink"
  | "happy"
  | "shock"
  | "dizzy"
  | "sleepy"
  | "angry"
  | "wink";

export type PupilStyle = "round" | "star" | "flame" | "ring";
export type Season = "spring" | "summer" | "autumn" | "winter";

export const PET_VIEWBOX = "0 0 120 120";

/** 每只宠物组件统一接收的 props */
export interface PetProps {
  mood?: PetMood;
  /** 异色闪光：整体色相偏移 + 星光 */
  shiny?: boolean;
  /** 季节形态图层 */
  season?: Season;
}

export function usePetId(): string {
  return useId().replace(/[^a-zA-Z0-9]/g, "");
}

/* ================= 瞳形 ================= */

function pupilPath(kind: PupilStyle, x: number, y: number, r: number, ink: string): ReactNode {
  if (kind === "star") {
    const s = r * 0.72;
    return (
      <g>
        <path
          d={`M${x} ${y - s}l${s * 0.32} ${s * 0.62}l${s * 0.68} ${s * 0.1}l-${s * 0.48} ${s * 0.46}l${s * 0.14} ${s * 0.66}l-${s * 0.66} -${s * 0.38}l-${s * 0.66} ${s * 0.38}l${s * 0.14} -${s * 0.66}l-${s * 0.48} -${s * 0.46}l${s * 0.68} -${s * 0.1}z`}
          fill={ink}
        />
        <circle cx={x - s * 0.18} cy={y - s * 0.3} r={s * 0.14} fill="#fff" opacity={0.95} />
      </g>
    );
  }
  if (kind === "flame") {
    // 火苗瞳：圆头尖底的水滴倒置
    const w = r * 0.62;
    return (
      <g>
        <path
          d={`M${x} ${y + w * 1.5}c-${w} -${w * 0.9} -${w} -${w * 1.7} 0 -${w * 2.4}c${w} ${w * 0.7} ${w} ${w * 1.5} 0 ${w * 2.4}z`}
          fill={ink}
        />
        <circle cx={x - w * 0.24} cy={y - w * 0.5} r={w * 0.18} fill="#fff" opacity={0.9} />
      </g>
    );
  }
  if (kind === "ring") {
    return (
      <g>
        <circle cx={x} cy={y} r={r * 0.55} fill="none" stroke={ink} strokeWidth={r * 0.3} />
        <circle cx={x} cy={y} r={r * 0.13} fill={ink} />
        <circle cx={x - r * 0.2} cy={y - r * 0.26} r={r * 0.14} fill="#fff" opacity={0.9} />
      </g>
    );
  }
  return (
    <g>
      <circle cx={x} cy={y} r={r * 0.52} fill={ink} />
      <circle cx={x - r * 0.18} cy={y - r * 0.2} r={r * 0.18} fill="#fff" />
      <circle cx={x + r * 0.2} cy={y + r * 0.22} r={r * 0.1} fill="#fff" opacity={0.85} />
    </g>
  );
}

/* ================= 单只眼睛 ================= */

function Eye({
  cx,
  cy,
  r,
  mood,
  pupil,
  ink,
  closedHappy,
}: {
  cx: number;
  cy: number;
  r: number;
  mood: PetMood;
  pupil: PupilStyle;
  ink: string;
  closedHappy?: boolean;
}) {
  // 弯月笑眼 / 眨眼：不画眼球，只画眼缝线
  if (closedHappy || mood === "happy") {
    return (
      <path
        className="pt-eye"
        d={`M${cx - r} ${cy + r * 0.28}q${r} -${r * 1.35} ${r * 2} 0`}
        fill="none"
        stroke={ink}
        strokeWidth={2.7}
        strokeLinecap="round"
      />
    );
  }
  if (mood === "blink") {
    return (
      <path
        className="pt-eye"
        d={`M${cx - r} ${cy}q${r} ${r * 0.72} ${r * 2} 0`}
        fill="none"
        stroke={ink}
        strokeWidth={2.7}
        strokeLinecap="round"
      />
    );
  }
  if (mood === "dizzy") {
    // 螺旋晕瞳
    return (
      <path
        className="pt-eye"
        d={`M${cx + r * 0.95} ${cy}a${r * 0.95} ${r * 0.95} 0 1 1 -${r * 1.9} 0a${r * 0.62} ${r * 0.62} 0 1 1 ${r * 1.24} 0a${r * 0.3} ${r * 0.3} 0 1 1 -${r * 0.6} 0`}
        fill="none"
        stroke={ink}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    );
  }
  const scalePupil = mood === "shock" ? 0.5 : 1;
  const dy = mood === "sleepy" ? r * 0.22 : 0;
  return (
    <g className="pt-eye">
      <ellipse cx={cx} cy={cy} rx={r} ry={r * 1.08} fill="#fff" stroke={ink} strokeWidth={2.2} />
      <g transform={`translate(${cx} ${cy + dy}) scale(${scalePupil})`}>
        {pupilPath(pupil, 0, 0, r, ink)}
      </g>
      {/* 困倦：上半眼皮 */}
      {mood === "sleepy" && (
        <path
          d={`M${cx - r} ${cy - r * 0.2}q${r} ${r * 0.62} ${r * 2} 0`}
          fill="none"
          stroke={ink}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

/* ================= 眉毛 ================= */

function Brow({ cx, cy, w, side, mood, ink }: { cx: number; cy: number; w: number; side: -1 | 1; mood: PetMood; ink: string }) {
  if (mood === "angry") {
    // 内侧压低
    const inner = cx - side * w * 0.5;
    const outer = cx + side * w * 0.5;
    return (
      <path
        className={`pt-brow-${side < 0 ? "l" : "r"}`}
        d={`M${outer} ${cy - 3}L${inner} ${cy + 3.5}`}
        stroke={ink}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
    );
  }
  if (mood === "shock") {
    return (
      <path
        className={`pt-brow-${side < 0 ? "l" : "r"}`}
        d={`M${cx - w / 2} ${cy - 2}q${w / 2} -${3.4} ${w} 0`}
        fill="none"
        stroke={ink}
        strokeWidth={2.2}
        strokeLinecap="round"
        opacity={0.9}
      />
    );
  }
  return null;
}

/* ================= 嘴 ================= */

function Mouth({
  cx,
  cy,
  w,
  mood,
  base,
  ink,
}: {
  cx: number;
  cy: number;
  w: number;
  mood: PetMood;
  base: "smile" | "fang" | "w" | "tongue";
  ink: string;
}) {
  const sw = 2.6;
  const half = w / 2;
  if (mood === "shock") {
    return (
      <g className="pt-mouth">
        <ellipse cx={cx} cy={cy + 1.5} rx={w * 0.3} ry={w * 0.38} fill="#5a3040" stroke={ink} strokeWidth={2} />
        <ellipse cx={cx} cy={cy + 3.4} rx={w * 0.16} ry={w * 0.14} fill="#ff8fa3" />
      </g>
    );
  }
  if (mood === "happy") {
    return (
      <g className="pt-mouth">
        <path d={`M${cx - half} ${cy}q${half} ${w * 0.62} ${w} 0`} fill="#5a3040" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
        <path d={`M${cx - half * 0.55} ${cy + w * 0.32}q${half * 0.55} ${w * 0.34} ${half * 1.1} 0z`} fill="#ff8fa3" />
      </g>
    );
  }
  if (mood === "angry") {
    return (
      <g className="pt-mouth">
        <path d={`M${cx - half} ${cy + 2}q${half * 0.6} -${w * 0.3} ${half} 0q${half * 0.4} ${w * 0.24} ${half} 0`} fill="none" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
        <path d={`M${cx - half * 0.5} ${cy + 1.2}l${half * 0.42} ${w * 0.2}l${half * 0.42} -${w * 0.2}z`} fill="#fff" stroke={ink} strokeWidth={1.4} strokeLinejoin="round" />
      </g>
    );
  }
  if (mood === "dizzy" || mood === "sleepy") {
    return (
      <path
        className="pt-mouth"
        d={`M${cx - half * 0.8} ${cy}q${half * 0.4} ${w * 0.22} ${half * 0.8} 0q${half * 0.4} -${w * 0.22} ${half * 0.8} 0`}
        fill="none"
        stroke={ink}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    );
  }
  if (base === "w") {
    return (
      <path
        className="pt-mouth"
        d={`M${cx - half} ${cy}q${half * 0.5} ${w * 0.34} ${half} 0q${half * 0.5} ${w * 0.34} ${half} 0`}
        fill="none"
        stroke={ink}
        strokeWidth={sw}
        strokeLinecap="round"
      />
    );
  }
  if (base === "tongue") {
    return (
      <g className="pt-mouth">
        <path d={`M${cx - half} ${cy}q${half} ${w * 0.4} ${w} 0`} fill="none" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
        <path d={`M${cx + half * 0.3} ${cy + w * 0.16}q${half * 0.5} ${w * 0.4} ${half * 0.7} -${w * 0.02}l-${half * 0.1} -${w * 0.14}z`} fill="#ff8fa3" />
      </g>
    );
  }
  // smile / fang
  const fang = base === "fang";
  return (
    <g className="pt-mouth">
      <path d={`M${cx - half} ${cy}q${half} ${w * 0.44} ${w} 0`} fill="none" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
      {fang && (
        <path d={`M${cx - half * 0.28} ${cy + w * 0.2}l${half * 0.3} ${w * 0.34}l${half * 0.3} -${w * 0.34}z`} fill="#fff" stroke={ink} strokeWidth={1.3} strokeLinejoin="round" />
      )}
    </g>
  );
}

/* ================= 整张脸 ================= */

export interface FaceProps {
  uid: string;
  mood: PetMood;
  /** 脸中心 x */
  cx: number;
  /** 眼睛中心 y */
  eyeY: number;
  /** 两眼间距的一半 */
  eyeDX: number;
  /** 眼白半径 */
  eyeR: number;
  /** 嘴中心 y */
  mouthY: number;
  mouthW: number;
  /** 瞳形 */
  pupil: PupilStyle;
  /** 描墨色 */
  ink: string;
  /** 常驻嘴形（normal/wink/blink 时显示） */
  mouthBase?: "smile" | "fang" | "w" | "tongue";
  /** 腮红 */
  cheek?: string;
  /** 嘴角雀斑点 */
  freckles?: boolean;
}

export function Face({
  mood,
  cx,
  eyeY,
  eyeDX,
  eyeR,
  mouthY,
  mouthW,
  pupil,
  ink,
  mouthBase = "smile",
  cheek,
  freckles,
}: FaceProps) {
  const wR = mood === "shock" ? eyeR * 1.12 : eyeR;
  const showBrow = mood === "angry" || mood === "shock";
  const winkR = mood === "wink";
  return (
    <g className="pt-face">
      {showBrow && (
        <>
          <Brow cx={cx - eyeDX} cy={eyeY - eyeR - 5} w={eyeR * 1.5} side={-1} mood={mood} ink={ink} />
          <Brow cx={cx + eyeDX} cy={eyeY - eyeR - 5} w={eyeR * 1.5} side={1} mood={mood} ink={ink} />
        </>
      )}
      <g className="pt-eye-l">
        <Eye cx={cx - eyeDX} cy={eyeY} r={wR} mood={mood} pupil={pupil} ink={ink} />
      </g>
      <g className="pt-eye-r">
        <Eye cx={cx + eyeDX} cy={eyeY} r={wR} mood={mood} pupil={pupil} ink={ink} closedHappy={winkR} />
      </g>
      <g className="pt-mouth-holder">
        <Mouth cx={cx} cy={mouthY} w={mouthW} mood={mood} base={mouthBase} ink={ink} />
      </g>
      {cheek && mood !== "angry" && (
        <>
          <ellipse cx={cx - eyeDX - eyeR - 3.5} cy={mouthY - 5.5} rx={4.6} ry={3} fill={cheek} opacity={0.85} />
          <ellipse cx={cx + eyeDX + eyeR + 3.5} cy={mouthY - 5.5} rx={4.6} ry={3} fill={cheek} opacity={0.85} />
        </>
      )}
      {freckles && (
        <g fill={ink} opacity={0.5}>
          <circle cx={cx - eyeDX - eyeR - 1.5} cy={mouthY - 1.5} r={0.9} />
          <circle cx={cx - eyeDX - eyeR - 4} cy={mouthY + 0.5} r={0.9} />
          <circle cx={cx + eyeDX + eyeR + 1.5} cy={mouthY - 1.5} r={0.9} />
          <circle cx={cx + eyeDX + eyeR + 4} cy={mouthY + 0.5} r={0.9} />
        </g>
      )}
    </g>
  );
}

/* ================= 季节形态图层 ================= */

/** 小饰件：春樱花 / 夏凉叶 / 秋枫叶 / 冬围巾，由各宠物放在合适锚点 */
export function Seasonal({ season, x, y, accent }: { season?: Season; x: number; y: number; accent?: string }) {
  if (!season) return null;
  if (season === "spring") {
    return (
      <g className="pt-seasonal" transform={`translate(${x} ${y})`}>
        <path d="M0 0q2 -6 7 -7q-1 6 -7 7z" fill="#ff9db8" stroke="#d95f85" strokeWidth={1.4} />
        <circle cx={3.2} cy={-4.6} r={1} fill="#ffd7e2" />
      </g>
    );
  }
  if (season === "summer") {
    return (
      <g className="pt-seasonal" transform={`translate(${x} ${y})`}>
        <path d="M-6 0q6 -8 12 -1q-6 5 -12 1z" fill="#5fc98a" stroke="#2f9e5f" strokeWidth={1.4} />
        <path d="M-4 -1q4 -3 8 0" fill="none" stroke="#2f9e5f" strokeWidth={1} />
      </g>
    );
  }
  if (season === "autumn") {
    return (
      <g className="pt-seasonal" transform={`translate(${x} ${y})`}>
        <path
          d="M0 -6l3.4 2.6 4 -0.6 -1.6 3.8 1.6 3.6 -4 -0.6 -3.4 2.8 -3.4 -2.8 -4 0.6 1.6 -3.6 -1.6 -3.8 4 0.6z"
          fill="#e8703b"
          stroke="#b34d1e"
          strokeWidth={1.2}
        />
        <path d="M0 -1.5v4" stroke="#b34d1e" strokeWidth={1} />
      </g>
    );
  }
  // winter：小围巾
  return (
    <g className="pt-seasonal" transform={`translate(${x} ${y})`}>
      <path
        d={`M-9 0q9 5 18 0l-1.4 4.4q-7.6 4 -15.2 0z`}
        fill={accent ?? "#d95f85"}
        stroke="#a84467"
        strokeWidth={1.3}
      />
      <path d={`M6.5 3.4l3.5 6.5-3.4 0.6-2.2 -5.6z`} fill={accent ?? "#d95f85"} stroke="#a84467" strokeWidth={1.2} />
    </g>
  );
}

/* ================= 影子 ================= */

/** 统一椭圆地影，各宠物按体型传宽高 */
export function PetShadow({ cx = 60, cy = 110, rx = 30, ry = 5.5 }: { cx?: number; cy?: number; rx?: number; ry?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#3a2c1a" opacity={0.12} stroke="none" />;
}
