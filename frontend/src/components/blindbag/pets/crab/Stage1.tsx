import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 小蟹兽（crab · 成长期）：壳变厚重甲壳（双沿甲线 + 十字板缝），
 * 左钳巨化——第一份不对称的力量；背刺三枚，眼柄跟着长高。
 */

/** 蟹钳部件：朝 -x 开口，flip 后朝 +x；serr 锯齿 */
function Claw({ x, y, s = 1, rot = 0, flip = false, fill, ink, serr = false }: {
  x: number;
  y: number;
  s?: number;
  rot?: number;
  flip?: boolean;
  fill: string;
  ink: string;
  serr?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})`}>
      <path
        d="M7 -9C1 -12 -5 -10 -8 -6L-2 0L-8 6C-5 10 1 12 7 9C12 6 12 -6 7 -9Z"
        fill={fill}
        stroke={ink}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <path d="M3 -4q3.5 4 0 8" fill="none" stroke={ink} strokeWidth={1.4} opacity={0.4} strokeLinecap="round" />
      <path d="M-6.8 -5l-1.8 -0.9M-6.8 5l-1.8 0.9" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" opacity={0.9} />
      {serr && (
        <g stroke={ink} strokeWidth={1.4} strokeLinecap="round" opacity={0.7}>
          <path d="M-6.5 -4.5l2.5 -2" />
          <path d="M-5 1.5l2.5 -2" />
          <path d="M-4.5 6.5l2.5 -1.5" />
        </g>
      )}
    </g>
  );
}

export default function CrabStage1({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#1e3c5e";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-shell`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7cc8f2" />
          <stop offset="1" stopColor="#3a86cf" />
        </linearGradient>
        <linearGradient id={`${uid}-claw`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8dcf8" />
          <stop offset="1" stopColor="#5ea6e0" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={107} rx={29} ry={5.5} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 水泡 */}
        <g className="pt-fx" fill="#aad9f5" opacity={0.75} stroke="none">
          <circle cx={12} cy={44} r={2.2} />
          <circle cx={107} cy={52} r={2.8} />
          <circle cx={102} cy={28} r={1.8} />
          <circle cx={16} cy={76} r={1.5} />
        </g>

        <g className="pt-body">
          {/* 变粗的四腿 */}
          <g className="pt-limb-l">
            <ellipse cx={34} cy={99} rx={10} ry={5} fill="#3a86cf" stroke={ink} strokeWidth={2.5} transform="rotate(26 34 99)" />
            <ellipse cx={44} cy={103} rx={10} ry={5} fill="#3a86cf" stroke={ink} strokeWidth={2.5} transform="rotate(8 44 103)" />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={86} cy={99} rx={10} ry={5} fill="#3a86cf" stroke={ink} strokeWidth={2.5} transform="rotate(-26 86 99)" />
            <ellipse cx={76} cy={103} rx={10} ry={5} fill="#3a86cf" stroke={ink} strokeWidth={2.5} transform="rotate(-8 76 103)" />
          </g>

          {/* 小臂 + 右侧常规钳 */}
          <path d="M82 80Q90 79 95 78" fill="none" stroke={ink} strokeWidth={7.5} strokeLinecap="round" />
          <path d="M82 80Q90 79 95 78" fill="none" stroke="#3a86cf" strokeWidth={4.5} strokeLinecap="round" />
          <Claw x={99} y={78} s={1} rot={-12} flip serr fill={`url(#${uid}-claw)`} ink={ink} />

          {/* 左臂粗壮 + 巨化左钳（不对称的力量） */}
          <path d="M38 80Q28 79 22 77" fill="none" stroke={ink} strokeWidth={10} strokeLinecap="round" />
          <path d="M38 80Q28 79 22 77" fill="none" stroke="#3a86cf" strokeWidth={6.5} strokeLinecap="round" />
          <Claw x={17} y={74} s={1.45} rot={12} serr fill={`url(#${uid}-claw)`} ink={ink} />

          {/* 三枚背刺（画在壳后面） */}
          <g fill="#3a86cf" stroke={ink} strokeWidth={2.4} strokeLinejoin="round">
            <path d="M40 56L46 40L53 54Z" />
            <path d="M55 52L61 34L67 52Z" />
            <path d="M69 53L76 40L81 56Z" />
          </g>

          {/* 厚重的壳：双沿甲线 */}
          <ellipse cx={60} cy={75} rx={30} ry={23} fill={`url(#${uid}-shell)`} stroke={ink} strokeWidth={3.2} />
          <path d="M32 70q28 10 56 0" fill="none" stroke={ink} strokeWidth={2.2} opacity={0.35} strokeLinecap="round" />
          <path d="M35 82q25 8 50 0" fill="none" stroke={ink} strokeWidth={2.4} opacity={0.3} strokeLinecap="round" />
          {/* 十字板缝 */}
          <path d="M60 55v38" fill="none" stroke={ink} strokeWidth={1.8} opacity={0.25} strokeLinecap="round" />
          <circle cx={44} cy={64} r={3.8} fill="#fff" opacity={0.5} />
          <circle cx={72} cy={60} r={2.3} fill="#fff" opacity={0.45} />
          {/* 浪斑（长大了一点） */}
          <path d="M46 88q3.5 -3.5 7 0q3.5 3.5 7 0" fill="none" stroke="#fff" strokeWidth={2} opacity={0.5} strokeLinecap="round" />
          {/* 肚皮 */}
          <ellipse cx={60} cy={88} rx={16} ry={8} fill="#dff2ff" opacity={0.9} />

          {/* 长高的眼柄 + 脸 */}
          <g className="pt-head">
            <path d="M49 56q-1.5 -8 0 -13" fill="none" stroke={ink} strokeWidth={6} strokeLinecap="round" />
            <path d="M49 56q-1.5 -8 0 -13" fill="none" stroke="#7cc8f2" strokeWidth={3.2} strokeLinecap="round" />
            <path d="M71 56q1.5 -8 0 -13" fill="none" stroke={ink} strokeWidth={6} strokeLinecap="round" />
            <path d="M71 56q1.5 -8 0 -13" fill="none" stroke="#7cc8f2" strokeWidth={3.2} strokeLinecap="round" />
            <Seasonal season={season} x={94} y={58} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={41}
              eyeDX={11}
              eyeR={6.4}
              mouthY={64}
              mouthW={14}
              pupil="ring"
              ink={ink}
              mouthBase="w"
              cheek="#ff9d9d"
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M11 30l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M108 24l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M109 94l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
