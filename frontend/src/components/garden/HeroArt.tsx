import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { animate, stagger, svg } from "animejs";

import { gsap, useGSAP } from "@/lib/gsap";
import { PlantSprite } from "@/components/garden/PlantSprite";
import { useSeason, type Season } from "@/lib/season";
import { useScenePhase, type ScenePhase } from "@/lib/scene";

/**
 * 首屏「活场景」插画：玻璃温室 + 花园 + 动物。
 * - 昼夜（ScenePhase，按访客时钟）：清晨朝霞 / 白天 / 黄昏低日 / 夜晚月星萤火+温室亮灯
 * - 四季（Season）：春樱花瓣·燕子 / 夏蜻蜓·光尘 / 秋大雁·南瓜·落叶 / 冬落雪·积雪·麻雀
 * - 转场：切换季节时刮一阵大风（全场猛摆）+ 新季节粒子横扫 + 新物件弹入
 * - 常驻：CSS 风场双层摆动、GSAP MotionPath 巡飞、滚动视差
 */

/* ---------- 场景配置 ---------- */

const SUN_SPEC: Record<ScenePhase, { cx: number; cy: number; r: number; fill: string; ray: string } | null> = {
  dawn: { cx: 92, cy: 118, r: 23, fill: "#ffb3a7", ray: "#ff9d8f" },
  day: { cx: 452, cy: 74, r: 27, fill: "var(--gh-gold)", ray: "var(--gh-gold)" },
  dusk: { cx: 460, cy: 152, r: 29, fill: "#ff9350", ray: "#ff9350" },
  night: null,
};

const TINT_SPEC: Record<ScenePhase, { fill: string; op: number }> = {
  dawn: { fill: "#ffd9c8", op: 0.16 },
  day: { fill: "#ffd9c8", op: 0 },
  dusk: { fill: "#ffbe8a", op: 0.16 },
  night: { fill: "#2b3a67", op: 0.15 },
};

const STARS: Array<[number, number, number]> = [
  [60, 50, 2.0], [130, 90, 1.6], [210, 40, 2.2], [290, 80, 1.7],
  [350, 45, 1.9], [520, 130, 1.7], [480, 60, 2.1], [170, 140, 1.5],
  [80, 190, 1.6], [380, 110, 1.8],
];

const FIREFLIES: Array<[number, number, number]> = [
  [150, 300, 0], [330, 345, 1.3], [452, 296, 2.4],
];

const AMBIENT_XS = [46, 118, 196, 268, 336, 412, 484, 156];

/** 季节转场的色幕一闪（配合 .gh-flash） */
const FLASH_FILL: Record<Season, string> = {
  spring: "#ffd7e2",
  summer: "#ffe9a8",
  autumn: "#ffcf9e",
  winter: "#dfe9f5",
};

/** 简化枫叶剪影（场景/转场共用） */
const MAPLE_D = "M0 -6 L1 -3.2 L3.6 -4.6 L2.5 -1.5 L5.4 -1.1 L3 0.9 L3.9 3.6 L0.9 2.4 L0 5.4 L-0.9 2.4 L-3.9 3.6 L-3 0.9 L-5.4 -1.1 L-2.5 -1.5 L-3.6 -4.6 L-1 -3.2 Z";
const MAPLE_FILL = ["#d9542f", "#c2622f", "#e2884f"];

/** 简易确定性伪随机（保证截图/重渲染稳定） */
const rnd = (i: number, k: number) => ((i * 37 + k * 101) % 97) / 97;

/** 各季节的一片环境粒子（花瓣/枫叶/雪/光尘）。外层 g 定位、内层 g 承接 CSS 动画，防止 CSS transform 覆盖定位 */
function SeasonalBit({ season, i }: { season: Season; i: number }) {
  const x = AMBIENT_XS[i % AMBIENT_XS.length];
  const y = -10 - rnd(i, 3) * 60;
  if (season === "spring")
    return (
      <g transform={`translate(${x} ${y})`}>
        <g className="gh-drift" style={{ "--drift-dur": `${8 + rnd(i, 1) * 5}s`, "--drift-delay": `${-rnd(i, 2) * 9}s`, "--drift-op": 0.8 } as React.CSSProperties}>
          <ellipse cx="0" cy="0" rx="3.2" ry="2.1" fill="#f4b8c8" opacity="0.85" />
        </g>
      </g>
    );
  if (season === "autumn")
    return (
      <g transform={`translate(${x} ${y})`}>
        <g className="gh-drift" style={{ "--drift-dur": `${9 + rnd(i, 1) * 5}s`, "--drift-delay": `${-rnd(i, 2) * 10}s`, "--drift-op": 0.85 } as React.CSSProperties}>
          <path d={MAPLE_D} fill={MAPLE_FILL[i % 3]} transform={`scale(${1.5 + rnd(i, 4) * 0.8})`} />
          <path d="M0 5.4 v2.8" stroke="#8a4a26" strokeWidth="1" strokeLinecap="round" />
        </g>
      </g>
    );
  if (season === "winter")
    return (
      <g transform={`translate(${x} ${y})`}>
        <g className="gh-drift" style={{ "--drift-dur": `${7 + rnd(i, 1) * 5}s`, "--drift-delay": `${-rnd(i, 2) * 8}s`, "--drift-op": 0.98 } as React.CSSProperties}>
          <circle cx="0" cy="0" r={2.8 + rnd(i, 4) * 1.8} fill="#ffffff" opacity="0.98" />
        </g>
      </g>
    );
  // summer：向上的金色光尘
  return (
    <g transform={`translate(${x + rnd(i, 5) * 40} ${120 + rnd(i, 6) * 220})`}>
      <path className="gh-sparkle" d="M0 -3 V3 M-3 0 H3" stroke="var(--gh-gold)" strokeWidth={1.3} strokeLinecap="round"
        style={{ "--drift-dur": `${3.6 + rnd(i, 1) * 2.4}s`, "--drift-delay": `${-rnd(i, 2) * 4}s` } as React.CSSProperties} />
    </g>
  );
}

/** 樱花小簇：五瓣 + 金芯，春天长在枝头 */
function Blossom({ x, y, s = 1, tone = 0 }: { x: number; y: number; s?: number; tone?: number }) {
  const petal = tone % 2 ? "#f7cdd8" : "#f4b8c8";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-3.4" rx="2.4" ry="3.2" fill={petal} transform={`rotate(${a})`} opacity="0.95" />
      ))}
      <circle r="1.6" fill="var(--gh-gold)" />
    </g>
  );
}

/** 季节专属场景物件 */
function SeasonProps({ season, phase }: { season: Season; phase: ScenePhase }) {
  if (season === "spring")
    return (
      <g className="gh-season-props">
        {/* 左上角伸进画面的樱花枝 */}
        <path
          d="M-8 46 C 26 32 74 24 118 30 C 142 33 160 28 172 18 C 180 11 192 8 202 9"
          stroke="#8a5a44" strokeWidth="3.4" fill="none" strokeLinecap="round"
        />
        <path d="M60 29 C 58 18 62 10 70 4 M104 28 C 110 20 120 16 130 16 M150 26 C 156 20 166 18 174 19"
          stroke="#8a5a44" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.9" />
        <Blossom x={14} y={38} s={1.15} />
        <Blossom x={58} y={27} s={0.95} tone={1} />
        <Blossom x={92} y={27} s={1.2} />
        <Blossom x={70} y={6} s={0.8} tone={1} />
        <Blossom x={130} y={16} s={1.05} />
        <Blossom x={152} y={24} s={0.85} tone={1} />
        <Blossom x={176} y={17} s={1.1} />
        <Blossom x={202} y={8} s={0.9} tone={1} />
        <circle cx={118} cy={31} r="2" fill="#e58fae" />
        <circle cx={188} cy={12} r="1.8" fill="#e58fae" />
        {/* 屋脊上歇脚的燕子 */}
        <g transform="translate(236 76)">
          <ellipse cx="0" cy="0" rx="5.5" ry="4.4" fill="var(--foreground)" />
          <circle cx="4.6" cy="-3.6" r="3" fill="var(--foreground)" />
          <path d="M7.4 -3.6 l2.4 0.9 l-2.4 0.9 Z" fill="var(--destructive)" />
          <path d="M-4.6 1.2 l-5.4 3.4 M-4.6 1.2 l-6 -0.6" stroke="var(--foreground)" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="5.4" cy="-4.2" r="0.6" fill="var(--background)" />
          <path d="M-2 4 v1.6 M2 4 v1.6" stroke="var(--foreground)" strokeWidth="0.9" />
        </g>
        {/* 地上的落瓣 */}
        {[[88, 379], [164, 383], [298, 380], [452, 382], [512, 378]].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx={3.4} ry={1.9} fill="#f4b8c8" opacity={0.55 + rnd(i, 9) * 0.3} />
        ))}
      </g>
    );
  if (season === "summer")
    return (
      <g className="gh-season-props">
        {/* 蜻蜓（悬停） */}
        <g transform="translate(112 186)">
          <g className="gh-pollen" style={{ animationDuration: "5.5s" }}>
            <path d="M0 0 L18 -7" stroke="#3f7d8c" strokeWidth="2" strokeLinecap="round" />
            <g transform="translate(4 -1.6)">
              <ellipse className="gh-bee-wing" cx="-4" cy="-2" rx="6" ry="1.8" fill="var(--gh-sky-soft)" transform="rotate(-24 -4 -2)" />
              <ellipse className="gh-bee-wing" cx="-4" cy="2" rx="6" ry="1.8" fill="var(--gh-sky-soft)" transform="rotate(24 -4 2)" />
            </g>
            <circle cx="19" cy="-7.4" r="2.2" fill="#3f7d8c" />
          </g>
        </g>
        {/* 白天的斜光束：从太阳劈进园子 */}
        {phase === "day" && (
          <g className="gh-lightbeam">
            <path d="M446 86 L104 306 L156 330 L466 102 Z" fill="var(--gh-gold)" opacity="0.13" />
            <path d="M462 94 L196 332 L224 346 L476 112 Z" fill="var(--gh-gold)" opacity="0.08" style={{ animationDelay: "-3.5s" }} />
          </g>
        )}
        {/* 趴在温室左柱上打盹的蝉 */}
        <g transform="translate(66 234) rotate(8)">
          <ellipse cx="0" cy="0" rx="5.2" ry="3.4" fill="#6f7d4a" stroke="#556038" strokeWidth="0.8" />
          <ellipse cx="-2.6" cy="-2.8" rx="3.6" ry="1.6" fill="var(--gh-sky-soft)" opacity="0.8" transform="rotate(-14 -2.6 -2.8)" />
          <ellipse cx="2.6" cy="-2.9" rx="3.6" ry="1.6" fill="var(--gh-sky-soft)" opacity="0.8" transform="rotate(14 2.6 -2.9)" />
          <circle cx="3.4" cy="-0.6" r="0.9" fill="#2f3620" />
          <path d="M-3 2.6 l-1.4 1.8 M0 3.2 l0 2 M2.6 2.8 l1.2 1.8" stroke="#556038" strokeWidth="0.8" strokeLinecap="round" />
        </g>
        {/* 门口乘凉的老爷爷：竹凳 + 蒲扇（放大到与向日葵同高，别让特色道具变成小点） */}
        <g transform="translate(30 381.5) scale(1.35)">
          {/* 竹凳 */}
          <path d="M-10 -10 h20 M-8 -10 v10 M8 -10 v10" stroke="#a9805a" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          {/* 盘着的腿 */}
          <path d="M-12 -4 q12 8 24 0" fill="none" stroke="#4f6480" strokeWidth="6" strokeLinecap="round" />
          {/* 身体：白背心 */}
          <path d="M-9 -6 q-1 -13 9 -13 q10 0 9 13 z" fill="#f6f1e2" stroke="#c9bd9e" strokeWidth="1.2" />
          {/* 左臂搭膝 */}
          <path d="M-8 -13 q-5 4 -3 8" stroke="#eec39a" strokeWidth="3" fill="none" strokeLinecap="round" />
          {/* 右臂执扇 */}
          <path d="M8 -13 q6 0 9 6" stroke="#eec39a" strokeWidth="3" fill="none" strokeLinecap="round" />
          {/* 蒲扇（慢悠悠地摇） */}
          <g className="gh-grandpa-fan">
            <path d="M17 -7 l3.5 4.5" stroke="#b89a5e" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M20.5 -2.5 c 6.5 -1.5 10 -7 9.5 -14.5 c -7.5 -0.5 -13 4 -13.5 10 c -0.2 2.4 1.4 4 4 5 z" fill="#dbc78e" stroke="#b89a5e" strokeWidth="1.2" />
          </g>
          {/* 头 + 白胡子 + 笑眼 */}
          <circle cx="0" cy="-25" r="6.4" fill="#eec39a" stroke="#c98d5e" strokeWidth="0.7" />
          <path d="M-4.2 -22.5 q4.2 6.5 8.4 0" fill="#f5f2ea" stroke="#d5cfbd" strokeWidth="0.7" />
          <path d="M-3.4 -26 q1.6 1.5 3.2 0 M0.4 -26 q1.6 1.5 3.2 0" stroke="#7a5a3a" strokeWidth="0.9" fill="none" strokeLinecap="round" />
          {/* 草帽 */}
          <path d="M-10.5 -28.5 q10.5 -6.5 21 0 z" fill="#e6c983" stroke="#b8955a" strokeWidth="1" />
          <ellipse cx="0" cy="-30.2" rx="5" ry="2.3" fill="#efdaa0" stroke="#b8955a" strokeWidth="1" />
        </g>
        {/* 西瓜：一整颗 + 切开的一牙 */}
        <g transform="translate(64 381) scale(1.35)">
          <ellipse cx="0" cy="-4.2" rx="6.6" ry="5.2" fill="#3f7d4a" stroke="#2f5e39" strokeWidth="1" />
          <path d="M-4.4 -7.6 q1.2 3.4 0 6.8 M0 -9.4 v10.4 M4.4 -7.6 q-1.2 3.4 0 6.8" stroke="#2f5e39" strokeWidth="1" fill="none" />
        </g>
        <g transform="translate(86 382) scale(1.35)">
          <path d="M-6.5 0 a 6.5 6.5 0 0 1 13 0 z" fill="#e5685f" />
          <path d="M-6.5 0 a 6.5 6.5 0 0 1 13 0" fill="none" stroke="#3f7d4a" strokeWidth="2.2" />
          <circle cx="-2.8" cy="-2.8" r="0.8" fill="#3a2a24" />
          <circle cx="0.8" cy="-4.6" r="0.8" fill="#3a2a24" />
          <circle cx="3.2" cy="-2.2" r="0.8" fill="#3a2a24" />
        </g>
      </g>
    );
  if (season === "autumn")
    return (
      <g className="gh-season-props">
        {/* 门口的南瓜（收获季） */}
        <g transform="translate(338 374)">
          <ellipse cx="0" cy="0" rx="11" ry="9" fill="#d07033" stroke="#a5541f" strokeWidth="1" />
          <ellipse cx="0" cy="0" rx="5" ry="9" fill="none" stroke="#a5541f" strokeWidth="0.8" opacity="0.7" />
          <path d="M0 -9 C -1 -13 1 -15 3 -16" stroke="#4c6b38" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
        <g transform="translate(360 378) scale(0.62)">
          <ellipse cx="0" cy="0" rx="11" ry="9" fill="#dd8140" stroke="#a5541f" strokeWidth="1" />
          <path d="M0 -9 C -1 -13 1 -15 3 -16" stroke="#4c6b38" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </g>
        {/* 门边的麦捆 */}
        <g transform="translate(452 378)">
          {[-9, -5, 0, 5, 9].map((dx, i) => (
            <g key={i}>
              <path d={`M0 0 L${dx} ${-24 - (i === 2 ? 6 : 0)}`} stroke="var(--gh-gold)" strokeWidth="1.8" strokeLinecap="round" />
              <ellipse cx={dx} cy={-24 - (i === 2 ? 6 : 0)} rx="2.2" ry="3.4" fill="var(--gh-gold)" stroke="color-mix(in srgb, var(--gh-gold) 55%, black)" strokeWidth="0.6" />
            </g>
          ))}
          <rect x="-5.5" y="-12" width="11" height="4.6" rx="2" fill="var(--gh-terra)" stroke="color-mix(in srgb, var(--gh-terra) 60%, black)" strokeWidth="0.8" />
        </g>
        {/* 屋旁一棵红枫，叶子簌簌往下落 */}
        <g transform="translate(38 382) scale(1.15)">
          <path d="M0 0 v-24 M0 -13 l-7 -7 M0 -17 l7 -6" stroke="#7a4a2e" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <g className="gh-maple-crown">
            <circle cx="-8" cy="-25" r="7.5" fill="#d9542f" opacity="0.95" />
            <circle cx="6" cy="-29" r="9" fill="#c2622f" opacity="0.95" />
            <circle cx="-1" cy="-35" r="6.5" fill="#e2884f" opacity="0.95" />
          </g>
        </g>
        {/* 屋顶坡面上停着的枫叶 */}
        {[[128, 136, -30], [252, 118, 30], [300, 148, -30]].map(([x, y, a], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
            <path d={MAPLE_D} fill={MAPLE_FILL[i % 3]} opacity="0.9" transform="scale(0.85)" />
          </g>
        ))}
        {/* 地面的落叶毯（枫叶形） */}
        {[[92, 380, 24], [150, 384, -40], [222, 379, 12], [268, 383, -18], [394, 381, 32], [494, 384, -28], [516, 380, 8]].map(([x, y, a], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${a}) scale(0.95)`}>
            <path d={MAPLE_D} fill={MAPLE_FILL[i % 3]} opacity="0.85" />
            <path d="M0 5.4 v2.6" stroke="#8a4a26" strokeWidth="0.9" strokeLinecap="round" />
          </g>
        ))}
      </g>
    );
  // winter
  return (
    <g className="gh-season-props">
      {/* 屋顶积雪 */}
      <path d="M64 178 L206 86" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" opacity="0.95" />
      <path d="M214 86 L356 178" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" opacity="0.95" />
      {/* 檐口冰凌 */}
      {[[68, 185, 9], [76, 186, 13], [84, 185, 7], [338, 185, 8], [346, 186, 12], [354, 185, 6]].map(([x, y, len], i) => (
        <path key={i} d={`M${x - 2.4} ${y} L${x + 2.4} ${y} L${x} ${y + len} Z`} fill="#dbe9f5" stroke="#b9d2e8" strokeWidth="0.6" opacity="0.95" />
      ))}
      {/* 向日葵花盘的雪帽 */}
      <g transform="translate(408 316)">
        <ellipse cx="0" cy="-4" rx="13" ry="4.5" fill="#ffffff" stroke="color-mix(in srgb, var(--gh-sky) 45%, white)" strokeWidth="0.8" opacity="0.98" />
      </g>
      {/* 地面雪线 */}
      <path d="M22 378 Q 140 373 268 378 T 518 376" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.85" />
      {/* 屋脊上的胖麻雀（呼吸动画放内层，避免 CSS transform 覆盖定位） */}
      <g transform="translate(206 78) scale(1.3)">
        <g className="gh-sun">
          <ellipse cx="0" cy="0" rx="6.5" ry="5.5" fill="var(--foreground)" opacity="0.85" />
          <circle cx="5" cy="-4" r="3.4" fill="var(--foreground)" opacity="0.85" />
          <path d="M8.2 -4 l2.6 1 l-2.6 1 Z" fill="var(--gh-gold)" />
          <circle cx="6" cy="-4.6" r="0.7" fill="var(--background)" />
          <path d="M-2 5 v2 M2 5 v2" stroke="var(--foreground)" strokeWidth="1" opacity="0.85" />
        </g>
      </g>
      {/* 温室左侧空地的小雪人（红围巾 + 陶盆帽，加大到一眼可见） */}
      <g transform="translate(34 371) scale(1.5)">
        <circle cx="0" cy="0" r="7.4" fill="#ffffff" stroke="color-mix(in srgb, var(--gh-sky) 62%, white)" strokeWidth="1.1" />
        <circle cx="0" cy="-9.4" r="5.2" fill="#ffffff" stroke="color-mix(in srgb, var(--gh-sky) 62%, white)" strokeWidth="1.1" />
        {/* 围巾 */}
        <path d="M-4.6 -5.6 q4.6 2.6 9.2 0" stroke="#bf4236" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M1.2 -4.4 l0.8 4" stroke="#bf4236" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="-1.8" cy="-10.4" r="0.8" fill="var(--foreground)" />
        <circle cx="1.8" cy="-10.4" r="0.8" fill="var(--foreground)" />
        <path d="M0 -9.2 l3.4 1.1 l-3.4 1.1 Z" fill="var(--gh-terra)" />
        <path d="M-7 -1 l-5 -4 M7 -1 l5 -4" stroke="#8a5a44" strokeWidth="1.2" strokeLinecap="round" />
        <ellipse cx="0" cy="-14.6" rx="4.6" ry="1.7" fill="var(--gh-terra)" />
      </g>
    </g>
  );
}

function Butterfly({ fill = "var(--gh-bloom)" }: { fill?: string }) {
  return (
    <>
      <ellipse className="gh-wing-l" cx="-7" cy="-3" rx="9" ry="6" fill={fill} transform="rotate(-18)" />
      <ellipse className="gh-wing-r" cx="7" cy="-3" rx="9" ry="6" fill={fill} opacity=".85" transform="rotate(18)" />
      <path d="M0 -6 V6" stroke="var(--foreground)" strokeWidth="1.6" strokeLinecap="round" />
    </>
  );
}

function Bird() {
  return (
    <>
      <path d="M-7 0 C -4 -3.2 4 -3.2 7 0 C 4 1.6 -4 1.6 -7 0 Z" fill="var(--foreground)" />
      <path d="M-7 0 l-3.4 -1.6 l1 2.4 Z" fill="var(--foreground)" />
      <path d="M7 -0.2 l2.6 -1.2 l-.4 1.6 Z" fill="var(--foreground)" />
      <path className="gh-bird-wing" d="M-1.5 -1 C 0.5 -6.5 5 -7.5 7.2 -5.4 C 4.4 -4.4 2.2 -2.4 1 -0.6 Z" fill="var(--foreground)" opacity=".9" />
    </>
  );
}

/** 燕子：剪刀尾 + 红喉，春天归来 */
function Swallow() {
  return (
    <>
      <path d="M0 0 C 3.4 -2.4 8.6 -2.4 12 0 C 8.6 1.8 3.4 1.8 0 0 Z" fill="var(--foreground)" />
      {/* 剪刀尾 */}
      <path d="M0 0 L-7.4 -4.4 M0 0 L-7.4 4.4" stroke="var(--foreground)" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M0 0 L-6.2 0" stroke="var(--foreground)" strokeWidth="1.2" strokeLinecap="round" opacity=".8" />
      {/* 红喉 */}
      <path d="M8.6 -0.6 C 9.6 0.8 8.8 2 7.2 1.8 C 6.6 0.6 7.2 -0.4 8.6 -0.6 Z" fill="var(--destructive)" />
      <path className="gh-bird-wing" d="M1.6 -0.8 C 3 -6.8 7.6 -8.4 10.2 -6.2 C 7.4 -4.8 4.6 -2.6 3 -0.6 Z" fill="var(--foreground)" opacity=".92" />
    </>
  );
}

/* ---------- 主组件 ---------- */

export function HeroArt() {
  const rootRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const season = useSeason((s) => s.season);
  const phase = useScenePhase();

  const [burst, setBurst] = useState<{ key: number; season: Season } | null>(null);
  const prevSeason = useRef(season);

  const isNight = phase === "night";
  const cold = season === "winter";
  const showButterflies = !isNight && !cold;
  const showBee = phase === "day" && !cold;
  const showSwallows = season === "spring" && !isNight; // 春归燕
  const showBirds = season === "summer" && !isNight; // 夏日常驻小鸟
  const showGeese = season === "autumn" && !isNight;

  /* 季节切换转场：四季各自的风（CSS 摆幅不同）+ 粒子 + 色幕一闪 + 新物件弹入 */
  useEffect(() => {
    if (prevSeason.current === season) return;
    prevSeason.current = season;
    if (prefersReduced) return;
    const root = rootRef.current;
    if (!root) return;
    root.classList.add("gh-gusty", `gh-gusty-${season}`);
    const t = window.setTimeout(() => {
      root.classList.remove("gh-gusty", `gh-gusty-${season}`);
    }, 1600);
    setBurst({ key: Date.now(), season });
    // 固定延时收尾，绝不能靠时间轴 onComplete：它会在新物件弹出动画结束前
    // 触发 setBurst(null) → useGSAP 清理把弹出动画中途杀掉，物件永远卡在小尺度
    const t2 = window.setTimeout(() => setBurst(null), 3600);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(t2);
    };
  }, [season, prefersReduced]);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      // 转场：色幕一闪 + 四季各自的粒子动效
      if (burst) {
        const bits = root.querySelectorAll(".gh-burst-particle");
        const flash = root.querySelector(".gh-flash");
        if (flash) {
          gsap.fromTo(
            flash,
            { opacity: 0 },
            { opacity: 0.3, duration: 0.32, ease: "power1.out", yoyo: true, repeat: 1, repeatDelay: 0.18 },
          );
        }
        if (bits.length) {
          const S = burst.season;
          const tl = gsap.timeline();
          if (S === "winter") {
            // 落雪帘：从天而降缓缓铺满
            bits.forEach((el, i) => gsap.set(el, { x: 30 + rnd(i, 7) * 480, y: -24, rotate: 0 }));
            tl.to(bits, { opacity: 0.95, duration: 0.2, stagger: 0.06 })
              .to(bits, { y: 440, x: (i: number) => 30 + rnd(i, 7) * 480 + (i % 2 ? 26 : -26), duration: 2.1, ease: "sine.inOut", stagger: 0.07 }, "<")
              .to(bits, { opacity: 0, duration: 0.3, stagger: 0.07 }, ">-0.5");
          } else if (S === "summer") {
            // 金色光斑：原地点亮再炸开
            bits.forEach((el, i) => gsap.set(el, { x: 56 + rnd(i, 5) * 430, y: 36 + rnd(i, 7) * 340 }));
            tl.to(bits, { opacity: 1, scale: 1.5, duration: 0.34, ease: "power2.out", stagger: { each: 0.045, from: "random" } })
              .to(bits, { opacity: 0, scale: 0.3, duration: 0.42, ease: "power1.in", stagger: { each: 0.04, from: "random" } });
          } else {
            // 春：花瓣自左下向上飘散 / 秋：落叶挟风横扫
            const spring = S === "spring";
            const cfg = spring
              ? { x0: -36, dur: 1.8, ease: "sine.inOut", wave: (i: number) => -(34 + rnd(i, 6) * 54), rot: 240 }
              : { x0: -60, dur: 1.5, ease: "power1.out", wave: (i: number) => (i % 2 ? -62 : 62), rot: 460 };
            bits.forEach((el, i) => gsap.set(el, { x: cfg.x0, y: spring ? 290 + rnd(i, 7) * 116 : 26 + rnd(i, 7) * 336, rotate: 0 }));
            tl.to(bits, { opacity: 1, duration: 0.16, stagger: 0.05 })
              .to(bits, { x: `+=${spring ? 640 : 700}`, y: cfg.wave, rotate: (i: number) => (i % 2 ? -1 : 1) * cfg.rot, duration: cfg.dur, ease: cfg.ease, stagger: 0.05 }, "<")
              .to(bits, { opacity: 0, duration: 0.3, stagger: 0.05 }, ">-0.42");
          }
        } else {
          setBurst(null);
        }
        // 新季节物件弹入（各道具以脚底为局部原点，默认 origin 即可；显式 origin 会被 GSAP 平滑测量带偏）
        const props = root.querySelectorAll(".gh-season-props > g");
        if (props.length) gsap.from(props, { scale: 0, opacity: 0, duration: 0.6, stagger: 0.12, ease: "back.out(2)" });
        return; // 转场期间不重复入场动画
      }

      if (prefersReduced) return; // 不跑动画，元素保持静态可见

      // --- anime.js：先画线 ---
      try {
        const frame = svg.createDrawable(root.querySelectorAll<SVGPathElement>(".gh-frame"));
        const panes = svg.createDrawable(root.querySelectorAll<SVGPathElement>(".gh-pane"));
        animate(frame, { draw: "0 1", duration: 900, ease: "inOut(2)" });
        animate(panes, { draw: "0 1", duration: 700, delay: stagger(60, { start: 350 }), ease: "inOut(2)" });
      } catch {
        /* 描边失败不影响展示 */
      }

      // --- GSAP：玻璃着色 + 元素弹出 ---
      const tl = gsap.timeline({ delay: 0.35 });
      tl.fromTo(
        root.querySelectorAll(".gh-glass"),
        { fillOpacity: 0 },
        { fillOpacity: (i, el) => Number(el.dataset.fo ?? 0.35), duration: 0.9, ease: "power2.out" },
        0.3,
      )
        .from(root.querySelector(".gh-pop-sun"), { scale: 0, opacity: 0, duration: 0.8, ease: "back.out(2)" }, 0.1)
        .from(root.querySelector(".gh-pop-can"), { y: 14, opacity: 0, duration: 0.6, ease: "back.out(1.6)" }, 1.05)
        .from(root.querySelector(".gh-pop-fly"), { scale: 0, opacity: 0, duration: 0.5, ease: "back.out(2.2)" }, 1.2)
        .from(
          root.querySelectorAll(".gh-pop-plant"),
          { scale: 0, y: 10, opacity: 0, stagger: 0.1, duration: 0.7, ease: "back.out(1.7)" },
          0.75,
        );

      // --- 动物巡飞（MotionPath） ---
      const fly = (sel: string, path: Array<{ x: number; y: number }>, dur: number) => {
        const el = root.querySelector(sel);
        if (!el) return;
        gsap.to(el, { motionPath: { path }, duration: dur, repeat: -1, ease: "sine.inOut" });
      };
      fly(".gh-bee", [{ x: 0, y: 0 }, { x: 26, y: -22 }, { x: 58, y: 0 }, { x: 26, y: 18 }, { x: 0, y: 0 }], 6);
      fly(".gh-fly-1", [{ x: 0, y: 0 }, { x: 46, y: 26 }, { x: 96, y: 6 }, { x: 44, y: -22 }, { x: 0, y: 0 }], 14);
      fly(".gh-fly-2", [{ x: 0, y: 0 }, { x: -34, y: -18 }, { x: -70, y: 8 }, { x: -28, y: 24 }, { x: 0, y: 0 }], 11);
      if (season === "spring") {
        fly(".gh-fly-3", [{ x: 0, y: 0 }, { x: 40, y: -20 }, { x: 78, y: 12 }, { x: 30, y: 26 }, { x: 0, y: 0 }], 9);
      }

      const birdFly = (sel: string, yJitter: number, dur: number, delay: number) => {
        const b = root.querySelector(sel);
        if (!b) return;
        gsap.to(b, {
          motionPath: { path: [{ x: 0, y: 0 }, { x: 170, y: yJitter }, { x: 340, y: -yJitter * 0.6 }, { x: 520, y: yJitter * 0.8 }, { x: 680, y: -yJitter * 0.5 }] },
          duration: dur, repeat: -1, repeatDelay: 6, delay, ease: "none",
        });
      };
      if (showBirds || showSwallows) {
        birdFly(".gh-bird-1", -16, 12, 0);
        birdFly(".gh-bird-2", 14, 13.5, 2.2);
      }
      // 秋天：大雁 V 字编队掠过
      if (showGeese) {
        const geese = root.querySelector(".gh-geese");
        if (geese) {
          gsap.to(geese, {
            motionPath: { path: [{ x: 0, y: 0 }, { x: 200, y: 26 }, { x: 420, y: -8 }, { x: 640, y: 22 }, { x: 760, y: 6 }] },
            duration: 26, repeat: -1, repeatDelay: 5, ease: "none",
          });
        }
      }

      // 滚动视差
      gsap.to(root.querySelector("svg"), {
        yPercent: -7,
        ease: "none",
        scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: 0.6 },
      });
    },
    { scope: rootRef, dependencies: [prefersReduced, burst, phase, season, showBirds, showSwallows, showGeese] },
  );

  const popStyle = { transformBox: "fill-box", transformOrigin: "50% 100%" } as const;
  const sunPop = { transformBox: "fill-box", transformOrigin: "center" } as const;
  const sun = SUN_SPEC[phase];
  const tint = TINT_SPEC[phase];

  const P = ({ x, y, species, delay, scale = 1 }: { x: number; y: number; species: Parameters<typeof PlantSprite>[0]["species"]; delay: string; scale?: number }) => (
    <g className="gh-pop-plant" style={popStyle}>
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        <PlantSprite state="bloom" species={species} windDelay={delay} />
      </g>
    </g>
  );

  return (
    <div ref={rootRef} aria-hidden className="select-none">
      <svg viewBox="0 0 540 430" className="h-auto w-full" role="img" aria-label="玻璃温室与花园插画">
        {/* 季节转场色幕（GSAP 驱动一闪而过） */}
        <rect className="gh-flash" x="0" y="0" width="540" height="430" fill={FLASH_FILL[season]} />
        {/* 昼夜光罩 */}
        {tint.op > 0 && <rect x="0" y="0" width="540" height="430" fill={tint.fill} opacity={tint.op} style={{ transition: "opacity 1.2s ease" }} />}

        {/* 夜空：星与月 */}
        {isNight && (
          <g>
            {STARS.map(([x, y, r], i) => (
              <circle key={i} className="gh-star" cx={x} cy={y} r={r} fill="#f4ecd4" style={{ animationDelay: `${-i * 0.4}s` }} />
            ))}
            <g className="gh-pop-sun" style={sunPop}>
              <circle cx="452" cy="74" r="21" fill="#f2ead0" />
              <circle cx="461" cy="67" r="18" fill="var(--background)" />
            </g>
          </g>
        )}

        {/* 星尘 / 花粉（四季常驻漂浮层） */}
        <ellipse className="gh-pollen" cx="80" cy="90" r="3" fill="var(--gh-gold)" opacity=".6" />
        <ellipse className="gh-pollen" cx="480" cy="200" r="2.4" fill="var(--gh-bloom)" opacity=".5" style={{ animationDelay: "-3s" }} />
        <ellipse className="gh-pollen" cx="420" cy="60" r="2.6" fill="var(--gh-gold)" opacity=".55" style={{ animationDelay: "-5s" }} />
        <ellipse className="gh-pollen" cx="60" cy="260" r="2.2" fill="var(--gh-sky)" opacity=".5" style={{ animationDelay: "-7s" }} />

        {/* 日/昼天体（夜空隐藏） */}
        {sun && (
          <g transform={`translate(${sun.cx} ${sun.cy})`} className="gh-pop-sun" style={sunPop}>
            <g className="gh-sun">
              <circle r={sun.r} fill={sun.fill} opacity={phase === "day" ? 0.92 : 0.96} />
              <g stroke={sun.ray} strokeWidth="3" strokeLinecap="round">
                <path d="M0 -34 V-44 M0 34 V44 M-34 0 H-44 M34 0 H44 M-25 -25 l-7 -7 M25 -25 l7 -7 M-25 25 l-7 7 M25 25 l7 7" transform={`scale(${sun.r / 27})`} />
              </g>
            </g>
          </g>
        )}

        {/* 云（夜里更淡） */}
        <g className="gh-cloud" opacity={isNight ? 0.5 : 1}>
          <ellipse cx="120" cy="70" rx="34" ry="12" fill="var(--gh-sky-soft)" />
          <ellipse cx="150" cy="62" rx="22" ry="10" fill="var(--gh-sky-soft)" />
        </g>

        {/* 春归燕 / 夏小鸟 / 秋大雁编队 */}
        {(showBirds || showSwallows) && (
          <>
            <g transform="translate(-70 52)"><g className="gh-bird-1" opacity=".8">{showSwallows ? <Swallow /> : <Bird />}</g></g>
            <g transform="translate(-70 96)"><g className="gh-bird-2" opacity=".65" transform="scale(.78)">{showSwallows ? <Swallow /> : <Bird />}</g></g>
          </>
        )}
        {showGeese && (
          <g transform="translate(-80 70)">
            <g className="gh-geese" opacity="0.85">
              {[[0, 0, 1.15], [-20, 11, 1], [-40, 22, 0.9], [20, 11, 1], [40, 22, 0.9]].map(([x, y, s], i) => (
                <g key={i} transform={`translate(${x} ${y}) scale(${s}) rotate(${x < 0 ? -8 : 8})`}>
                  <Bird />
                </g>
              ))}
            </g>
          </g>
        )}

        {/* 地面 */}
        <path d="M20 382 H520" stroke="var(--gh-soil)" strokeWidth="3" strokeLinecap="round" />

        {/* 温室主体 */}
        <g>
          <path className="gh-frame" d="M60 182 L210 82 L360 182" fill="none" stroke="var(--gh-leaf-deep)" strokeWidth="3.5" strokeLinejoin="round" />
          <rect className="gh-glass" data-fo="0.4" x="60" y="182" width="300" height="200" fill="var(--gh-sky-soft)" fillOpacity="0" stroke="var(--gh-leaf-deep)" strokeWidth="3.5" />
          <g stroke="var(--gh-leaf)" strokeWidth="1.6" opacity=".8" fill="none">
            <path className="gh-pane" d="M135 182 V382" />
            <path className="gh-pane" d="M210 182 V382" />
            <path className="gh-pane" d="M285 182 V382" />
            <path className="gh-pane" d="M60 248 H360" />
            <path className="gh-pane" d="M60 314 H360" />
            <path className="gh-pane" d="M135 145 L210 106 M285 145 L210 106" />
          </g>
          <rect className="gh-glass" data-fo="0.8" x="182" y="300" width="56" height="82" fill="var(--background)" fillOpacity="0" stroke="var(--gh-leaf-deep)" strokeWidth="2.6" />
          <path className="gh-frame" d="M120 262 H300 M120 322 H300" stroke="var(--gh-terra)" strokeWidth="4" strokeLinecap="round" fill="none" />

          {/* 夜晚：温室亮灯 */}
          {isNight && (
            <g>
              <rect x="70" y="192" width="55" height="52" rx="3" fill="#ffcf7d" opacity="0.5" />
              <rect x="232" y="192" width="52" height="52" rx="3" fill="#ffcf7d" opacity="0.5" />
              <rect x="70" y="326" width="100" height="46" rx="3" fill="#ffcf7d" opacity="0.42" />
              <ellipse cx="210" cy="290" rx="120" ry="80" fill="#ffcf7d" opacity="0.08" />
            </g>
          )}

          {/* 架上与地面的住户植物 */}
          <g className="gh-pop-plant" style={popStyle}>
            <g transform="translate(150 262)">
              <PlantSprite state="sprout" windDelay="-0.4s" />
            </g>
          </g>
          <P x={252} y={262} species="tulip" delay="-1.1s" scale={0.9} />
          <P x={180} y={322} species="lavender" delay="-1.8s" scale={0.85} />
          <P x={292} y={322} species="daisy" delay="-2.4s" scale={0.8} />
          <P x={96} y={378} species="fern" delay="-0.8s" scale={0.85} />
        </g>

        {/* 门外主角：向日葵 + 虞美人 */}
        <P x={408} y={382} species="sunflower" delay="-1.5s" scale={1.02} />
        <P x={374} y={382} species="poppy" delay="-2.1s" scale={0.8} />

        {/* 门口两丛狗尾草 */}
        <g className="gh-pop-plant" style={popStyle}>
          <g transform="translate(96 382) scale(.8)">
            <PlantSprite state="bloom" species="grass" windDelay="-0.3s" />
          </g>
        </g>
        <g className="gh-pop-plant" style={popStyle}>
          <g transform="translate(348 382) scale(.62)">
            <PlantSprite state="bloom" species="grass" windDelay="-2.7s" />
          </g>
        </g>

        {/* 季节专属物件 */}
        <SeasonProps season={season} phase={phase} />

        {/* 蜜蜂：春夏秋的白天绕向日葵跳 8 字舞 */}
        {showBee && (
          <g className="gh-pop-can" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
            <g transform="translate(428 300)">
              <g className="gh-bee">
                <ellipse cx="0" cy="0" rx="4.6" ry="3.2" fill="var(--gh-gold)" />
                <path d="M-1.6 -3.1 V3.1 M1 -3.2 V3.2" stroke="rgba(0,0,0,.45)" strokeWidth="1.1" />
                <circle cx="-4.9" cy="-0.4" r="1.7" fill="var(--foreground)" />
                <path d="M4.6 0 L6.4 -0.7 V0.7 Z" fill="var(--foreground)" />
                <g transform="translate(-0.4 -2.6)">
                  <ellipse className="gh-bee-wing" cx="-3" cy="0" rx="3.2" ry="1.9" fill="var(--gh-sky-soft)" transform="rotate(-18)" />
                </g>
              </g>
            </g>
          </g>
        )}

        {/* 洒水壶 */}
        <g className="gh-pop-can" style={popStyle}>
          <path
            d="M470 356 h44 a6 6 0 0 1 6 6 v14 a8 8 0 0 1 -8 8 h-40 a8 8 0 0 1 -8 -8 v-14 a6 6 0 0 1 6 -6 Z"
            fill="var(--gh-terra)"
            stroke="color-mix(in srgb, var(--gh-terra) 70%, black)"
            strokeWidth="2"
          />
          <path d="M468 356 L448 336" stroke="color-mix(in srgb, var(--gh-terra) 70%, black)" strokeWidth="4" strokeLinecap="round" />
          <path d="M480 356 a16 16 0 0 1 24 0" fill="none" stroke="color-mix(in srgb, var(--gh-terra) 70%, black)" strokeWidth="3" />
          <circle className="gh-drip" cx="446" cy="344" r="2.6" fill="var(--gh-sky)" />
          <circle className="gh-drip" cx="444" cy="342" r="2" fill="var(--gh-sky)" style={{ animationDelay: "-1.2s" }} />
        </g>

        {/* 蝴蝶：春夏秋白天出没；春多一只小的 */}
        {showButterflies && (
          <>
            <g transform="translate(150 130)">
              <g className="gh-fly-1 gh-pop-fly" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
                <Butterfly />
              </g>
            </g>
            <g transform="translate(430 190)">
              <g className="gh-fly-2" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
                <g transform="scale(.8)">
                  <Butterfly fill="var(--gh-sky)" />
                </g>
              </g>
            </g>
            {season === "spring" && (
              <g transform="translate(330 150)">
                <g className="gh-fly-3 gh-pop-fly" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
                  <g transform="scale(.6)">
                    <Butterfly fill="#f4b8c8" />
                  </g>
                </g>
              </g>
            )}
          </>
        )}

        {/* 夜晚萤火虫 */}
        {isNight && !cold && FIREFLIES.map(([x, y, d], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <circle className="gh-firefly" r="2.2" fill="#d9e86a" style={{ animationDelay: `${-d}s` }} />
            <circle className="gh-firefly" r="4.5" fill="#d9e86a" opacity="0.25" style={{ animationDelay: `${-d}s` }} />
          </g>
        ))}

        {/* 四季环境粒子 */}
        <g>
          {Array.from({ length: 8 }, (_, i) => (
            <SeasonalBit key={`${season}-${i}`} season={season} i={i} />
          ))}
        </g>

        {/* 转场粒子（切换季节瞬间出现，位置由 GSAP 按季节摆放） */}
        {burst && (
          <g>
            {Array.from({ length: 12 }, (_, i) => (
              <g key={`${burst.key}-${i}`} className="gh-burst-particle">
                {burst.season === "spring" && <ellipse cx="0" cy="0" rx="4" ry="2.6" fill="#f4b8c8" />}
                {burst.season === "autumn" && (
                  <g>
                    <path d={MAPLE_D} fill={MAPLE_FILL[i % 3]} transform="scale(1.25)" />
                    <path d="M0 5.4 v2.6" stroke="#8a4a26" strokeWidth="1" strokeLinecap="round" />
                  </g>
                )}
                {burst.season === "winter" && <circle r={2.6 + rnd(i, 4) * 1.6} fill="#ffffff" />}
                {burst.season === "summer" && <path d="M0 -4 V4 M-4 0 H4" stroke="var(--gh-gold)" strokeWidth="1.6" strokeLinecap="round" />}
              </g>
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}
