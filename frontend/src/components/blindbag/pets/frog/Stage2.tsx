import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 豆苗王（frog · 成熟期）：荷叶斗篷铺成三片大叶（叶脉锐化 + 边缘光），
 * 头顶嫩芽开成三朵花冠（王者的记号），脸上多了成长的纹点。
 */

/** 小黄花部件 */
function Bloom({ x, y, s = 1, ink }: { x: number; y: number; s?: number; ink: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g fill="#ffd93d" stroke={ink} strokeWidth={1.6} strokeLinejoin="round">
        <ellipse cx={0} cy={-4.6} rx={3} ry={4.4} />
        <ellipse cx={0} cy={-4.6} rx={3} ry={4.4} transform="rotate(72)" />
        <ellipse cx={0} cy={-4.6} rx={3} ry={4.4} transform="rotate(144)" />
        <ellipse cx={0} cy={-4.6} rx={3} ry={4.4} transform="rotate(216)" />
        <ellipse cx={0} cy={-4.6} rx={3} ry={4.4} transform="rotate(288)" />
      </g>
      <circle r={2.2} fill="#e8a20a" stroke={ink} strokeWidth={1.3} />
    </g>
  );
}

export default function FrogStage2({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#14432a";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7de0a8" />
          <stop offset="1" stopColor="#2fa06a" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={107} rx={32} ry={5.5} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 生命光点 */}
        <g className="pt-fx" fill="#8fe6b4" opacity={0.8} stroke="none">
          <circle cx={11} cy={38} r={2.4} />
          <circle cx={109} cy={46} r={3} />
          <circle cx={105} cy={20} r={1.9} />
          <circle cx={12} cy={82} r={1.8} />
          <path d="M18 56l0.8 1.8 1.8 0.8-1.8 0.8-0.8 1.8-0.8-1.8-1.8-0.8 1.8-0.8z" fill="#ffd93d" opacity={0.9} />
        </g>

        <g className="pt-body">
          {/* 加大的荷叶斗篷：左右大叶 + 领口叶（画在身后，叶脉锐化） */}
          <g strokeLinejoin="round">
            <path d="M44 60Q22 56 14 76Q26 70 30 79Q37 70 45 75Z" fill="#3fae74" stroke={ink} strokeWidth={2.6} />
            <path d="M76 60Q98 56 106 76Q94 70 90 79Q83 70 75 75Z" fill="#3fae74" stroke={ink} strokeWidth={2.6} />
            <path d="M44 60Q60 44 76 60Q68 66 60 64Q52 66 44 60Z" fill="#4db87e" stroke={ink} strokeWidth={2.4} />
            {/* 叶脉与边缘光 */}
            <g fill="none" strokeLinecap="round">
              <path d="M22 70q8 -1 15 4M24 74q7 -0.5 13 3.5" stroke={ink} strokeWidth={1.2} opacity={0.45} />
              <path d="M98 70q-8 -1 -15 4M96 74q-7 -0.5 -13 3.5" stroke={ink} strokeWidth={1.2} opacity={0.45} />
              <path d="M17 73.5Q27 66.5 40 70.5" stroke="#bfe9d2" strokeWidth={1.4} opacity={0.6} />
              <path d="M103 73.5Q93 66.5 80 70.5" stroke="#bfe9d2" strokeWidth={1.4} opacity={0.6} />
              <path d="M50 57Q60 50.5 70 57" stroke="#bfe9d2" strokeWidth={1.3} opacity={0.6} />
            </g>
          </g>

          {/* 蹲踞蛙腿 */}
          <g className="pt-limb-l">
            <ellipse cx={34} cy={90} rx={13} ry={10} fill="#5ec896" stroke={ink} strokeWidth={2.9} />
            <path d="M28 84q-3.5 3 -4 7" fill="none" stroke="#a5ecc7" strokeWidth={1.9} strokeLinecap="round" opacity={0.85} />
            <ellipse cx={32} cy={103} rx={11} ry={4.8} fill="#7de0a8" stroke={ink} strokeWidth={2.6} />
            <path d="M28 104.5v-3M32 105v-3M36 104.5v-3" stroke={ink} strokeWidth={1.3} opacity={0.55} strokeLinecap="round" fill="none" />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={86} cy={90} rx={13} ry={10} fill="#5ec896" stroke={ink} strokeWidth={2.9} />
            <path d="M92 84q3.5 3 4 7" fill="none" stroke="#a5ecc7" strokeWidth={1.9} strokeLinecap="round" opacity={0.85} />
            <ellipse cx={88} cy={103} rx={11} ry={4.8} fill="#7de0a8" stroke={ink} strokeWidth={2.6} />
            <path d="M84 104.5v-3M88 105v-3M92 104.5v-3" stroke={ink} strokeWidth={1.3} opacity={0.55} strokeLinecap="round" fill="none" />
          </g>

          {/* 王者身躯 */}
          <ellipse cx={60} cy={74} rx={28} ry={23} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3.2} />
          <ellipse cx={60} cy={85} rx={16} ry={11.5} fill="#e2fbef" opacity={0.95} />
          <path d="M52 89q8 4.5 16 0" fill="none" stroke="#bfe9d2" strokeWidth={1.5} strokeLinecap="round" opacity={0.9} />
          {/* 成长纹点 */}
          <g fill="#2fa06a" opacity={0.5}>
            <circle cx={40} cy={62} r={1.7} />
            <circle cx={80} cy={62} r={1.7} />
            <circle cx={44} cy={70} r={1.3} />
            <circle cx={76} cy={70} r={1.3} />
          </g>

          {/* 撑地前肢 */}
          <g className="pt-limb-l">
            <ellipse cx={42} cy={91} rx={5.5} ry={7.5} fill="#7de0a8" stroke={ink} strokeWidth={2.4} transform="rotate(15 42 91)" />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={78} cy={91} rx={5.5} ry={7.5} fill="#7de0a8" stroke={ink} strokeWidth={2.4} transform="rotate(-15 78 91)" />
          </g>

          {/* 头顶三朵花冠（王者记号） */}
          <g className="pt-head">
            <path d="M60 48v-6" fill="none" stroke={ink} strokeWidth={2.6} strokeLinecap="round" />
            <Bloom x={60} y={35} s={1.12} ink={ink} />
            <Bloom x={50} y={38.5} s={0.82} ink={ink} />
            <Bloom x={70} y={38.5} s={0.82} ink={ink} />
            {/* 冠下叶托 */}
            <path d="M54 43q-5 -1.5 -7 -5.5q5.5 0.5 7.5 3.5z" fill="#4db87e" stroke={ink} strokeWidth={1.6} strokeLinejoin="round" />
            <path d="M66 43q5 -1.5 7 -5.5q-5.5 0.5 -7.5 3.5z" fill="#6fce96" stroke={ink} strokeWidth={1.6} strokeLinejoin="round" />
            <Seasonal season={season} x={92} y={40} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={46}
              eyeDX={15}
              eyeR={6.5}
              mouthY={70}
              mouthW={26}
              pupil="round"
              ink={ink}
              mouthBase="smile"
              cheek="#ff9d9d"
              freckles
            />
            <g fill={ink} opacity={0.6}>
              <circle cx={56} cy={60} r={0.9} />
              <circle cx={64} cy={60} r={0.9} />
            </g>
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M9 24l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 22l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M111 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
