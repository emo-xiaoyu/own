import type { CSSProperties, ReactNode } from "react";

import type { PlantState, Species } from "@/lib/botany";

/**
 * 植物精灵：按「物种 × 状态」渲染一株 SVG 植物（必须放在 <svg> 内）。
 *
 * 风摆结构：茎（.sway-base）与花头（.sway-head）分层各转各的，
 * 花头相位滞后 → 风吹过时有“甩鞭”般的真实滞后感；
 * --wind-delay 由调用方按横坐标给值，风会从左往右掠过整片畦。
 */
export function PlantSprite({
  state,
  species = "daisy",
  className = "",
  style,
  windDelay,
  windDur,
}: {
  state: PlantState;
  species?: Species;
  className?: string;
  style?: CSSProperties;
  /** 风相位（秒，通常传负值实现从左到右的行波） */
  windDelay?: string;
  windDur?: string;
}) {
  const vars: Record<string, string> = {};
  if (windDelay !== undefined) vars["--wind-delay"] = windDelay;
  if (windDur !== undefined) vars["--wind-dur"] = windDur;

  const merged: CSSProperties = { ...style, ...vars };

  return (
    <g className={`plant species-${species} state-${state} ${className}`} style={merged}>
      {renderState(state, species)}
    </g>
  );
}

/* ============ 各物种株高（茎顶到花托的距离） ============ */
const NECK: Record<Species, number> = {
  daisy: 46,
  tulip: 44,
  sunflower: 62,
  lavender: 40,
  poppy: 46,
  rose: 42,
  bellflower: 40,
  hydrangea: 38,
  grass: 0,
  fern: 0,
};

function stem(h: number, extra = "") {
  return <path className={`stem ${extra}`} d={`M0 0 C 0.8 ${-h * 0.4} -0.8 ${-h * 0.72} 0 ${-h}`} fill="none" />;
}

function leaf(x: number, y: number, flip = false) {
  const s = flip ? -1 : 1;
  return (
    <path
      className="leafpath"
      d={`M0 ${-y} C ${8 * s} ${-y - 1} ${13 * s} ${-y - 6} ${14 * s} ${-y - 12} C ${7 * s} ${-y - 10} ${1 * s} ${-y - 5} 0 ${-y} Z`}
    />
  );
}

/* ============ 株型（茎叶，从基部长到 -NECK） ============ */
const GREEN: Record<Species, ReactNode> = {
  daisy: <>{stem(46)}{leaf(0, 20)}{leaf(0, 28, true)}</>,
  tulip: (
    <>
      {stem(44)}
      <path className="blade" style={{ strokeWidth: 3.4 }} d="M0 0 C -6 -12 -9 -26 -15 -37" />
      <path className="blade" style={{ strokeWidth: 3.4 }} d="M0 0 C 5 -10 7 -20 9 -28" />
    </>
  ),
  sunflower: <>{stem(62, "stem-thick")}{leaf(0, 22)}{leaf(0, 34, true)}</>,
  lavender: (
    <>
      {stem(40)}
      <path className="stem" d="M0 -8 C -3 -18 -5 -26 -7 -32" fill="none" />
      <path className="stem" d="M0 -6 C 3 -14 5 -20 7 -26" fill="none" />
      {leaf(0, 14)}
    </>
  ),
  poppy: (
    <>
      <path className="stem" d="M0 0 C 1.5 -16 -2 -32 0 -46" fill="none" />
      {leaf(0, 18)}
      <path className="stem" d="M0 -30 C 5 -32 8 -35 10 -38" fill="none" />
    </>
  ),
  rose: <>{stem(42)}{leaf(0, 16)}{leaf(0, 24, true)}<path className="petal-dark" d="M2 -34 l3 -2 l-1 3 Z" /></>,
  bellflower: (
    <>
      {stem(40)}
      <path className="stem" d="M0 -26 C 4 -28 7 -30 10 -33" fill="none" />
      {leaf(0, 14)}
      {leaf(0, 22, true)}
    </>
  ),
  hydrangea: <>{stem(38)}{leaf(0, 14)}{leaf(0, 14, true)}{leaf(0, 22)}</>,
  grass: (
    <>
      <path className="blade" d="M0 0 C 2 -12 -3 -24 -8 -34" />
      <path className="blade" d="M0 0 C -1 -14 1 -26 3 -40" />
      <path className="blade" d="M0 0 C 1 -10 4 -20 10 -28" />
      <path className="blade" d="M0 0 C -2 -8 -6 -14 -12 -18" />
      <path className="blade" d="M0 0 C 0.8 -16 -0.8 -32 2 -48" />
      {/* 最高的那根结穗 */}
      <g transform="translate(2 -48)">
        {[0, -5, -10, -15, -19.5].map((y, i) => (
          <ellipse
            key={i}
            className="foxtail"
            cx={i % 2 ? -2.1 : 2.1}
            cy={y}
            rx={3.9 - i * 0.3}
            ry={6.2}
            transform={`rotate(${i % 2 ? -15 : 15} ${i % 2 ? -2.1 : 2.1} ${y})`}
          />
        ))}
        <path className="blade" style={{ strokeWidth: 1 }} d="M0 -19.5 L1.5 -27" />
      </g>
    </>
  ),
  fern: (
    <>
      {/* 三条羽叶，各自相位错开地摆 */}
      <g className="sway-base" style={{ animationDelay: "calc(var(--wind-delay, 0s) - 0.5s)" }}>
        <g transform="rotate(-26)">{frond(30)}</g>
      </g>
      <g className="sway-base" style={{ animationDelay: "calc(var(--wind-delay, 0s) - 1.3s)" }}>
        <g transform="rotate(26)">{frond(26)}</g>
      </g>
      <g className="sway-base">
        {frond(36)}
        {/* 孢子囊：蕨的“开花” */}
        {[-24, -27.5, -31, -34].map((y, i) => (
          <circle key={i} className="spore" cx={i % 2 ? 2.4 : -2.4} cy={y} r={1.2} />
        ))}
      </g>
    </>
  ),
};

/** 一条蕨叶：主脉 + 对生小羽片 */
function frond(h: number) {
  const leaflets: ReactNode[] = [];
  for (let i = 1; i <= 6; i++) {
    const t = i / 7;
    const y = -h * t;
    const len = 7 * (1 - t * 0.5);
    leaflets.push(
      <g key={i}>
        <path className="blade" style={{ strokeWidth: 1.6 }} d={`M0 ${y} C ${-len * 0.6} ${y - 1.5} ${-len} ${y - 3} ${-len} ${y - 5}`} />
        <path className="blade" style={{ strokeWidth: 1.6 }} d={`M0 ${y} C ${len * 0.6} ${y - 1.5} ${len} ${y - 3} ${len} ${y - 5}`} />
      </g>,
    );
  }
  return (
    <>
      <path className="blade" d={`M0 0 C ${-1} ${-h * 0.4} 1 ${-h * 0.75} 0 ${-h}`} />
      {leaflets}
    </>
  );
}

/* ============ 花头（以花托为原点） ============ */
const HEAD: Record<Species, ReactNode> = {
  daisy: (
    <>
      {Array.from({ length: 12 }, (_, i) => (
        <ellipse key={i} className="petal" cx={0} cy={-8.5} rx={2.4} ry={8.5} transform={`rotate(${i * 30})`} />
      ))}
      <circle className="petal-center" r={5} />
    </>
  ),
  tulip: (
    <>
      <path
        className="petal"
        d="M-8.5 2 C -10 -8 -6.5 -16 -3.5 -18 C -1.5 -13 1.5 -13 3.5 -18 C 6.5 -16 10 -8 8.5 2 C 5 6 -5 6 -8.5 2 Z"
      />
      <path className="blade" style={{ strokeWidth: 1.2, opacity: 0.6 }} d="M0 4 L0 -12" />
    </>
  ),
  sunflower: (
    <>
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          className="petal"
          d="M0 -6 C 3.4 -10 4 -16 0 -22 C -4 -16 -3.4 -10 0 -6 Z"
          transform={`rotate(${i * 22.5})`}
        />
      ))}
      <circle className="petal-dark" r={8.5} />
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} className="petal-center" r={1.2} cx={3 * Math.cos((a * Math.PI) / 180)} cy={3 * Math.sin((a * Math.PI) / 180)} />
      ))}
    </>
  ),
  lavender: (
    <>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <circle key={i} className="petal" cx={i % 2 ? -1.9 : 1.9} cy={-i * 3.4} r={2.7 - i * 0.15} />
      ))}
      <circle className="petal" cx={0} cy={-23} r={1.8} />
    </>
  ),
  poppy: (
    <>
      {[45, 135, 225, 315].map((a) => (
        <ellipse key={a} className="petal" cx={0} cy={-5} rx={8} ry={8.5} transform={`rotate(${a})`} />
      ))}
      <circle className="petal-dark" r={3.4} />
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} className="petal-center" r={0.8} cx={5.5 * Math.cos((a * Math.PI) / 180)} cy={5.5 * Math.sin((a * Math.PI) / 180)} />
      ))}
    </>
  ),
  rose: (
    <>
      {[90, 162, 234, 306, 18].map((a) => (
        <circle
          key={a}
          className="petal"
          r={5.4}
          cx={6.8 * Math.cos((a * Math.PI) / 180)}
          cy={6.8 * Math.sin((a * Math.PI) / 180)}
        />
      ))}
      {[30, 150, 270].map((a) => (
        <circle
          key={a}
          className="petal"
          r={3.6}
          cx={3.4 * Math.cos((a * Math.PI) / 180)}
          cy={3.4 * Math.sin((a * Math.PI) / 180)}
        />
      ))}
      <circle className="petal-dark" r={2.6} />
    </>
  ),
  bellflower: (
    <>
      <path
        className="petal"
        d="M0 1 C -6 1 -7.6 7.5 -6 12 C -4.4 15.2 -1.8 16.6 0 16.6 C 1.8 16.6 4.4 15.2 6 12 C 7.6 7.5 6 1 0 1 Z"
      />
      <path className="blade" style={{ strokeWidth: 1.1, opacity: 0.55 }} d="M-6 12 q1.5 2.2 3 0.2 q1.5 2 3 0 q1.5 2 3 -0.2" />
      <path className="petal-center" d="M0 16.6 l-1 2.4 h2 Z" />
    </>
  ),
  hydrangea: (
    <>
      {(
        [
          [0, -9, 0],
          [-8, -4, 1],
          [8, -4, 0],
          [-4.5, 3.5, 0],
          [4.5, 3.5, 1],
          [0, -1, 1],
        ] as const
      ).map(([x, y, alt], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <ellipse className={alt ? "petal-2" : "petal"} rx={2.5} ry={3.5} />
          <ellipse className={alt ? "petal-2" : "petal"} rx={2.5} ry={3.5} transform="rotate(90)" />
          <circle className="petal-center" r={1.3} />
        </g>
      ))}
    </>
  ),
  grass: null, // 穗在株型里
  fern: null, // 孢子在株型里
};

/* ============ 状态组装 ============ */

function bloomBody(species: Species): ReactNode {
  if (species === "grass" || species === "fern") {
    return <g className="sway-base">{GREEN[species]}</g>;
  }
  const h = NECK[species];
  return (
    <>
      <g className="sway-base">{GREEN[species]}</g>
      <g className="sway-head" transform={`translate(0 ${-h})`}>
        {HEAD[species]}
        {/* 风铃草的第二只小铃铛挂在侧枝上 */}
        {species === "bellflower" && (
          <g transform="translate(10 7) scale(0.68) rotate(24)">{HEAD.bellflower}</g>
        )}
      </g>
    </>
  );
}

function budBody(species: Species): ReactNode {
  if (species === "grass" || species === "fern") {
    return (
      <g className="sway-base">
        <path className="blade" d="M0 0 C 1 -8 -1 -16 0 -24" />
        <path className="blade" d="M0 0 C -1 -6 -3 -12 -6 -17" />
        {species === "fern" && <path className="blade" style={{ strokeWidth: 1.6 }} d="M0 -10 C 3 -13 4 -17 2 -20 C 1 -18 0 -15 -1 -12" />}
      </g>
    );
  }
  const h = NECK[species] * 0.78;
  return (
    <>
      <g className="sway-base" transform="scale(0.78)">
        {GREEN[species]}
      </g>
      <g className="sway-head" transform={`translate(0 ${-h})`}>
        <ellipse className="petal" cx={0} cy={-4} rx={4.6} ry={7} />
      </g>
    </>
  );
}

function renderState(state: PlantState, species: Species): ReactNode {
  switch (state) {
    case "sprout":
      return (
        <g className="sway-base">
          <path className="stem" d="M0 0 C 0.6 -6 -0.6 -12 0 -17" fill="none" />
          <path className="leafpath" d="M0 -11 C -7 -12 -11 -17 -12 -23 C -5 -21 -1 -16 0 -11 Z" />
          <path className="leafpath" d="M0 -13 C 7 -14 11 -19 12 -25 C 5 -23 1 -18 0 -13 Z" />
        </g>
      );
    case "bud":
      return budBody(species);
    case "bloom":
      return bloomBody(species);
    case "wilted": {
      if (species === "grass" || species === "fern") {
        return (
          <g className="droop">
            <path className="blade" d="M0 0 C 2 -8 6 -13 12 -16" />
            <path className="blade" d="M0 0 C 1 -6 4 -10 9 -12" />
            <path className="blade" d="M0 0 C -1 -5 -3 -8 -7 -10" />
          </g>
        );
      }
      return (
        <>
          <g className="droop">
            <path className="stem" d="M0 0 C 1 -8 5 -14 12 -19" fill="none" />
            {leaf(0, 10)}
            <g transform="translate(12 -19) rotate(58) scale(0.85)">{HEAD[species]}</g>
          </g>
          <g className="perk">
            <g className="sway-base">{GREEN[species]}</g>
            <g className="sway-head" transform={`translate(0 ${-NECK[species] * 0.92}) scale(0.9)`}>
              {HEAD[species]}
            </g>
          </g>
        </>
      );
    }
  }
}
