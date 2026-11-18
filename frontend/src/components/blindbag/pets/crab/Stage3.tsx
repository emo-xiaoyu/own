import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 蟹皇（crab · 究极期）：人形觉醒——
 * 蟹壳化作胸甲 + 金浪纹章，左巨钳举过头顶（钳口张开吐水光），
 * 右手小钳拄一杆水矛，浪花披风三段浪边，脚下水之法阵 + 环绕水珠。
 */

/** 张开的巨钳：钳口朝上、掌根在下（glowUrl 为钳口水光渐变） */
function BigClawOpen({ x, y, s = 1, rot = 0, fill, ink, glowUrl }: {
  x: number;
  y: number;
  s?: number;
  rot?: number;
  fill: string;
  ink: string;
  glowUrl: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s} ${s})`}>
      {/* 钳口水光 */}
      <ellipse cx={0} cy={-16} rx={7.5} ry={10} fill={`url(#${glowUrl})`} stroke="none" />
      {/* 掌根 + 金冠环（身份锚点升华：S2 眼柄金环 → 掌上金环） */}
      <ellipse cx={0} cy={3} rx={9.5} ry={7.5} fill={fill} stroke={ink} strokeWidth={2.4} />
      <path d="M-8.5 -1.5q8.5 5 17 0" fill="none" stroke="#ffd93d" strokeWidth={2.2} strokeLinecap="round" />
      {/* 左指 */}
      <path
        d="M-8 -1C-13 -9 -13 -18 -7 -26C-4.5 -20 -3.5 -14 -2 -9C-1.5 -5 -4.5 -1.5 -8 -1Z"
        fill={fill}
        stroke={ink}
        strokeWidth={2.3}
        strokeLinejoin="round"
      />
      {/* 右指 */}
      <path
        d="M8 -1C13 -9 13 -18 7 -26C4.5 -20 3.5 -14 2 -9C1.5 -5 4.5 -1.5 8 -1Z"
        fill={fill}
        stroke={ink}
        strokeWidth={2.3}
        strokeLinejoin="round"
      />
      {/* 内侧锯齿 */}
      <g stroke={ink} strokeWidth={1.2} strokeLinecap="round" opacity={0.7}>
        <path d="M-4.8 -13l2.6 -1" />
        <path d="M-5.8 -17.5l2.6 -1" />
        <path d="M4.8 -13l-2.6 -1" />
        <path d="M5.8 -17.5l-2.6 -1" />
      </g>
    </g>
  );
}

const ACCENT = "#ffd93d";

export default function CrabStage3({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#1e3c5e";
  const glow = `drop-shadow(0 0 9px ${ACCENT}99)`;
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-shell`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7cc8f2" />
          <stop offset="1" stopColor="#3a86cf" />
        </linearGradient>
        <linearGradient id={`${uid}-cape`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a9dcf8" />
          <stop offset="1" stopColor="#4a90d6" />
        </linearGradient>
        <linearGradient id={`${uid}-torso`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dff2ff" />
          <stop offset="1" stopColor="#bfe4fa" />
        </linearGradient>
        <linearGradient id={`${uid}-claw`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8dcf8" />
          <stop offset="1" stopColor="#5ea6e0" />
        </linearGradient>
        <linearGradient id={`${uid}-spear`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e6f6ff" />
          <stop offset="1" stopColor="#5ea6e0" />
        </linearGradient>
        <radialGradient id={`${uid}-wglow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#9fd8ff" />
          <stop offset="1" stopColor="#5ea6e0" stopOpacity={0} />
        </radialGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      {/* 水之法阵 */}
      <g className="pt-fx-rune" stroke="#6fb6e8" fill="none" opacity={0.65}>
        <ellipse cx={60} cy={110} rx={38} ry={9} strokeWidth={2} strokeDasharray="6 7" />
        <ellipse cx={60} cy={110} rx={25} ry={6} strokeWidth={1.4} strokeDasharray="3 5" />
        <path d="M56 106q2 -2.5 4 0q2 2.5 4 0M56 114q2 -2.5 4 0q2 2.5 4 0" strokeWidth={1.4} strokeLinecap="round" />
      </g>
      <PetShadow cx={60} cy={110} rx={28} ry={5} />

      <g className="pt-root" style={{ filter: shiny ? `url(#${uid}-hue) ${glow}` : glow }}>
        {/* 环绕水珠 */}
        <g className="pt-fx-orbit" fill="#9fd8ff" stroke="none">
          <circle cx={14} cy={56} r={2.6} opacity={0.85} />
          <circle cx={106} cy={42} r={2.2} opacity={0.7} />
          <circle cx={104} cy={84} r={1.8} opacity={0.6} />
          <circle cx={16} cy={30} r={1.6} opacity={0.5} />
          <circle cx={112} cy={64} r={1.4} opacity={0.5} />
        </g>

        <g className="pt-body">
          {/* 浪花披风：三段波浪边（画在最底） */}
          <path
            d="M42 58C30 62 21 76 21 91Q34 101 47 91Q60 101 73 91Q86 101 99 91C99 76 90 62 78 58C70 54 50 54 42 58Z"
            fill={`url(#${uid}-cape)`}
            stroke={ink}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <g fill="#fff" opacity={0.7} stroke="none">
            <circle cx={34} cy={97.5} r={1.8} />
            <circle cx={60} cy={98} r={2} />
            <circle cx={86} cy={97.5} r={1.8} />
            <circle cx={46} cy={93} r={1.2} />
            <circle cx={75} cy={93} r={1.2} />
          </g>

          {/* 双腿站立 */}
          <g className="pt-limb-l">
            <path d="M52 86v16" stroke="#3a86cf" strokeWidth={8} strokeLinecap="round" fill="none" />
            <ellipse cx={50} cy={106} rx={7.5} ry={4.5} fill="#dff2ff" stroke={ink} strokeWidth={2.5} />
            <path d="M45.5 107.5l3 -3.5M49.5 108l3 -3.5" stroke={ink} strokeWidth={1.3} strokeLinecap="round" opacity={0.55} />
          </g>
          <g className="pt-limb-r">
            <path d="M68 86v16" stroke="#3a86cf" strokeWidth={8} strokeLinecap="round" fill="none" />
            <ellipse cx={70} cy={106} rx={7.5} ry={4.5} fill="#dff2ff" stroke={ink} strokeWidth={2.5} />
            <path d="M65.5 107.5l3 -3.5M69.5 108l3 -3.5" stroke={ink} strokeWidth={1.3} strokeLinecap="round" opacity={0.55} />
          </g>

          {/* 左臂上举（画在躯干后面） */}
          <g className="pt-limb-l">
            <path d="M43 62Q36 54 33 44" fill="none" stroke="#3a86cf" strokeWidth={7} strokeLinecap="round" />
            <BigClawOpen x={29} y={30} s={1.5} rot={-14} fill={`url(#${uid}-claw)`} ink={ink} glowUrl={`${uid}-wglow`} />
          </g>

          {/* 躯干 */}
          <path d="M44 88L42 64Q42 54 60 54Q78 54 78 64L76 88Z" fill={`url(#${uid}-torso)`} stroke={ink} strokeWidth={3.1} strokeLinejoin="round" />
          {/* 板缝 */}
          <path d="M45 80q15 5 30 0" fill="none" stroke={ink} strokeWidth={1.8} opacity={0.3} strokeLinecap="round" />

          {/* 胸前蟹壳巨甲 + 金浪纹章 */}
          <path d="M39 76Q39 57 60 57Q81 57 81 76Q81 81 60 82Q39 81 39 76Z" fill={`url(#${uid}-shell)`} stroke={ink} strokeWidth={3} strokeLinejoin="round" />
          <path d="M45 66q15 6 30 0" fill="none" stroke={ink} strokeWidth={1.8} opacity={0.35} strokeLinecap="round" />
          <g fill="#3a86cf" strokeLinejoin="round" stroke={ink}>
            <path d="M49 58l3 -8 4 8z" strokeWidth={2} />
            <path d="M67 58l4 -8 3 8z" strokeWidth={2} />
          </g>
          <circle cx={48} cy={63} r={2.6} fill="#fff" opacity={0.5} />
          <circle cx={71} cy={61} r={1.8} fill="#fff" opacity={0.45} />
          {/* 金浪纹章（胸纹章） */}
          <path d="M53 66h14v6q0 6 -7 8.5q-7 -2.5 -7 -8.5z" fill={ACCENT} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
          <path d="M55.5 72q2.25 -2.5 4.5 0q2.25 2.5 4.5 0" fill="none" stroke={ink} strokeWidth={1.5} strokeLinecap="round" />
          <path d="M60 68.5v2.5" stroke={ink} strokeWidth={1.5} strokeLinecap="round" />

          {/* 右臂 + 水矛（矛画在臂下，钳扣在矛杆上） */}
          <g className="pt-limb-r">
            {/* 矛杆 */}
            <path d="M84 102L106 46" fill="none" stroke={ink} strokeWidth={4} strokeLinecap="round" />
            <path d="M84 102L106 46" fill="none" stroke="#7cc8f2" strokeWidth={2.2} strokeLinecap="round" />
            <path d="M84 102l-1.5 3.5" stroke={ink} strokeWidth={2.4} strokeLinecap="round" />
            {/* 水刃矛头 */}
            <path d="M103 50C99 42 102 31 110 25C113 33 109 44 105 51Z" fill={`url(#${uid}-spear)`} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
            <path d="M105 46C104.5 39 106.5 32 109.5 28" fill="none" stroke="#fff" strokeWidth={1.4} opacity={0.8} strokeLinecap="round" />
            <path d="M100 53q5.5 3.5 10 -1.5" fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round" />
            {/* 小臂 + 握矛小钳 */}
            <path d="M77 62Q86 66 92 74" fill="none" stroke="#3a86cf" strokeWidth={7} strokeLinecap="round" />
            <g transform="translate(94 77) rotate(42) scale(-0.85 0.85)">
              <path d="M7 -9C1 -12 -5 -10 -8 -6L-2 0L-8 6C-5 10 1 12 7 9C12 6 12 -6 7 -9Z" fill={`url(#${uid}-claw)`} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
              <path d="M3 -4q3.5 4 0 8" fill="none" stroke={ink} strokeWidth={1.4} opacity={0.4} strokeLinecap="round" />
            </g>
          </g>

          {/* 头 + 浪冠 + 金环短眼柄 */}
          <g className="pt-head">
            <path
              d="M50 19Q54 8 60 12Q66 8 70 19Q66 22.5 60 22Q54 22.5 50 19Z"
              fill="#bfe4fa"
              stroke={ink}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
            <path d="M54.5 12.5q2 -2 4 -1M61.5 11.5q2 -1 4 1" fill="none" stroke="#fff" strokeWidth={1.2} opacity={0.7} strokeLinecap="round" />
            <circle cx={60} cy={38} r={16} fill={`url(#${uid}-shell)`} stroke={ink} strokeWidth={3} />
            <path d="M51.5 30q-1.5 -6 0 -8" fill="none" stroke={ink} strokeWidth={5} strokeLinecap="round" />
            <path d="M51.5 30q-1.5 -6 0 -8" fill="none" stroke="#7cc8f2" strokeWidth={2.8} strokeLinecap="round" />
            <rect x={47.5} y={24.5} width={7} height={2.6} rx={1.3} fill={ACCENT} stroke={ink} strokeWidth={1.1} />
            <path d="M68.5 30q1.5 -6 0 -8" fill="none" stroke={ink} strokeWidth={5} strokeLinecap="round" />
            <path d="M68.5 30q1.5 -6 0 -8" fill="none" stroke="#7cc8f2" strokeWidth={2.8} strokeLinecap="round" />
            <rect x={64.5} y={24.5} width={7} height={2.6} rx={1.3} fill={ACCENT} stroke={ink} strokeWidth={1.1} />
            {/* 战痕（从蟹王一路带上来的） */}
            <g stroke={ink} strokeWidth={1.6} strokeLinecap="round" opacity={0.75}>
              <path d="M71.5 44l4.5 -3.5" />
              <path d="M73.5 46.5l4.5 -3.5" />
            </g>
            <Seasonal season={season} x={84} y={30} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={27}
              eyeDX={8.5}
              eyeR={5.2}
              mouthY={39}
              mouthW={10}
              pupil="ring"
              ink={ink}
              mouthBase="w"
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 22l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 26l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M111 98l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
