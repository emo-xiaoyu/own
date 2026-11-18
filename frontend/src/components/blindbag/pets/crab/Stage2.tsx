import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 小蟹王（crab · 成熟期）：双钳皆巨化带锯齿，左钳带战损缺口；
 * 壳上装甲脊线 + 板缝铆点；眼柄戴上金环带纹——王者之气初显。
 */

/** 蟹钳部件：朝 -x 开口，flip 后朝 +x；serr 锯齿 / chip 战损 / plates 甲片线 */
function Claw({ x, y, s = 1, rot = 0, flip = false, fill, ink, serr = false, chip = false, plates = false }: {
  x: number;
  y: number;
  s?: number;
  rot?: number;
  flip?: boolean;
  fill: string;
  ink: string;
  serr?: boolean;
  chip?: boolean;
  plates?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})`}>
      <path
        d={
          chip
            ? "M7 -9C1 -12 -5 -10 -8 -6L-2 0L-7 5L-4 8L-1 6.5C3 10 7 9.5 7.5 6L7.5 -6C8 -7 7.5 -8 7 -9Z"
            : "M7 -9C1 -12 -5 -10 -8 -6L-2 0L-8 6C-5 10 1 12 7 9C12 6 12 -6 7 -9Z"
        }
        fill={fill}
        stroke={ink}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {plates && (
        <g fill="none" stroke={ink} strokeWidth={1.5} opacity={0.45} strokeLinecap="round">
          <path d="M2 -6q3 4 2.5 8" />
          <path d="M-2 -7q2.5 4 2 8" />
        </g>
      )}
      {serr && (
        <g stroke={ink} strokeWidth={1.4} strokeLinecap="round" opacity={0.7}>
          <path d="M-6.5 -4.5l2.5 -2" />
          <path d="M-5 1.5l2.5 -2" />
          <path d="M-4.5 6.5l2.5 -1.5" />
        </g>
      )}
      {chip && (
        <g stroke={ink} strokeWidth={1.6} strokeLinecap="round" opacity={0.75}>
          <path d="M-2.5 9.5l1 2.5" />
          <path d="M0.5 8.5l1.5 2.5" />
        </g>
      )}
      <path d="M-6.8 -5l-1.8 -0.9M-6.8 5l-1.8 0.9" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" opacity={0.9} />
    </g>
  );
}

export default function CrabStage2({ mood = "normal", shiny = false, season }: PetProps) {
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

      <PetShadow cx={60} cy={107} rx={32} ry={5.5} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 水泡 */}
        <g className="pt-fx" fill="#aad9f5" opacity={0.75} stroke="none">
          <circle cx={10} cy={40} r={2.4} />
          <circle cx={110} cy={48} r={3} />
          <circle cx={104} cy={24} r={1.9} />
          <circle cx={14} cy={80} r={1.7} />
        </g>

        <g className="pt-body">
          {/* 铠装粗腿 */}
          <g className="pt-limb-l">
            <ellipse cx={32} cy={99} rx={11} ry={5.5} fill="#3a86cf" stroke={ink} strokeWidth={2.6} transform="rotate(26 32 99)" />
            <ellipse cx={42} cy={103} rx={11} ry={5.5} fill="#3a86cf" stroke={ink} strokeWidth={2.6} transform="rotate(8 42 103)" />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={88} cy={99} rx={11} ry={5.5} fill="#3a86cf" stroke={ink} strokeWidth={2.6} transform="rotate(-26 88 99)" />
            <ellipse cx={78} cy={103} rx={11} ry={5.5} fill="#3a86cf" stroke={ink} strokeWidth={2.6} transform="rotate(-8 78 103)" />
          </g>

          {/* 粗臂 + 双巨钳（左钳战损） */}
          <path d="M36 78Q27 77 22 75" fill="none" stroke={ink} strokeWidth={10} strokeLinecap="round" />
          <path d="M36 78Q27 77 22 75" fill="none" stroke="#3a86cf" strokeWidth={6.5} strokeLinecap="round" />
          <Claw x={17} y={71} s={1.3} rot={12} serr chip fill={`url(#${uid}-claw)`} ink={ink} />
          <path d="M84 78Q93 77 98 75" fill="none" stroke={ink} strokeWidth={10} strokeLinecap="round" />
          <path d="M84 78Q93 77 98 75" fill="none" stroke="#3a86cf" strokeWidth={6.5} strokeLinecap="round" />
          <Claw x={103} y={71} s={1.3} rot={-12} flip serr plates fill={`url(#${uid}-claw)`} ink={ink} />

          {/* 中央脊刺三枚（画在铠壳后面） */}
          <g fill="#3a86cf" strokeLinejoin="round" stroke={ink}>
            <path d="M36 58L43 42L50 56Z" strokeWidth={2.4} />
            <path d="M50 53L60 28L70 53Z" strokeWidth={2.6} />
            <path d="M70 56L77 43L84 58Z" strokeWidth={2.4} />
          </g>

          {/* 铠壳 + 装甲脊线 */}
          <ellipse cx={60} cy={73} rx={32} ry={24} fill={`url(#${uid}-shell)`} stroke={ink} strokeWidth={3.2} />
          {/* 装甲板缝线 */}
          <g fill="none" stroke={ink} strokeLinecap="round">
            <path d="M32 66q28 10 56 0" strokeWidth={2} opacity={0.4} />
            <path d="M34 80q26 9 52 0" strokeWidth={2} opacity={0.35} />
            <path d="M60 50v46" strokeWidth={2} opacity={0.3} />
          </g>
          {/* 壳顶小脊刺（长在壳沿上） */}
          <g fill="#3a86cf" stroke={ink} strokeWidth={2} strokeLinejoin="round">
            <path d="M44 53l3.5 -9 4.5 9z" />
            <path d="M68 53l4.5 -9 3.5 9z" />
          </g>
          {/* 铆点 */}
          <g fill={ink} opacity={0.45}>
            <circle cx={40} cy={72} r={1.3} />
            <circle cx={80} cy={72} r={1.3} />
          </g>
          <circle cx={43} cy={62} r={4} fill="#fff" opacity={0.5} />
          <circle cx={73} cy={58} r={2.4} fill="#fff" opacity={0.45} />
          {/* 浪斑（王的纹样雏形） */}
          <path d="M45 87q3.5 -3.5 7 0q3.5 3.5 7 0" fill="none" stroke="#fff" strokeWidth={2.1} opacity={0.5} strokeLinecap="round" />
          {/* 肚甲 */}
          <ellipse cx={60} cy={87} rx={17} ry={8.5} fill="#dff2ff" opacity={0.9} />

          {/* 眼柄 + 脸（王者眼柄带纹：金环两道） */}
          <g className="pt-head">
            <path d="M48.5 54q-1.5 -9 0 -14" fill="none" stroke={ink} strokeWidth={6.5} strokeLinecap="round" />
            <path d="M48.5 54q-1.5 -9 0 -14" fill="none" stroke="#7cc8f2" strokeWidth={3.4} strokeLinecap="round" />
            <rect x={44.5} y={45} width={8} height={2.6} rx={1.3} fill="#ffd93d" stroke={ink} strokeWidth={1.1} />
            <rect x={44.5} y={39.5} width={8} height={2.6} rx={1.3} fill="#ffd93d" stroke={ink} strokeWidth={1.1} />
            <path d="M46.5 37.5l2 -3.5 2 3.5z" fill="#ffd93d" stroke={ink} strokeWidth={1.1} strokeLinejoin="round" />
            <path d="M71.5 54q1.5 -9 0 -14" fill="none" stroke={ink} strokeWidth={6.5} strokeLinecap="round" />
            <path d="M71.5 54q1.5 -9 0 -14" fill="none" stroke="#7cc8f2" strokeWidth={3.4} strokeLinecap="round" />
            <rect x={67.5} y={45} width={8} height={2.6} rx={1.3} fill="#ffd93d" stroke={ink} strokeWidth={1.1} />
            <rect x={67.5} y={39.5} width={8} height={2.6} rx={1.3} fill="#ffd93d" stroke={ink} strokeWidth={1.1} />
            <path d="M69.5 37.5l2 -3.5 2 3.5z" fill="#ffd93d" stroke={ink} strokeWidth={1.1} strokeLinejoin="round" />
            <Seasonal season={season} x={96} y={58} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={40}
              eyeDX={11.5}
              eyeR={6.8}
              mouthY={62}
              mouthW={15}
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
          <path d="M9 26l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 22l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M111 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
