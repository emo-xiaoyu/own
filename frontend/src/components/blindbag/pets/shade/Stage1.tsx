import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 暗甲虫兽（shade · 成长期）：巨颚甲虫的魂在这一阶点亮——
 * 头前顶出两枚小钳角（左右各一、带内齿痕），鞘翅分开露出紫光缝，六足显形。
 */

/** 小钳角部件：从 (0,0) 根部向上外弯的獠牙，flip 后镜像 */
function Mandible({ x, y, flip = false, fill, ink }: {
  x: number;
  y: number;
  flip?: boolean;
  fill: string;
  ink: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <path
        d="M0 0C-5 -2 -8 -8 -9 -15C-9.5 -19 -8 -21 -6.5 -20C-7 -15 -6 -9 -3 -4C-1.5 -1.5 -0.5 -0.5 0 0Z"
        fill={fill}
        stroke={ink}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      {/* 内齿痕 */}
      <g stroke={ink} strokeWidth={1.1} strokeLinecap="round" opacity={0.7}>
        <path d="M-6.2 -14.5l-2.4 -0.6" />
        <path d="M-4.6 -9l-2.4 -0.4" />
      </g>
    </g>
  );
}

export default function ShadeStage1({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#2e1a5a";
  const elytron = (
    <g>
      <path
        d="M55 67C40 68 28 76 27 87C26 98 34 105 45 104C53 103 56 97 55 88L55 67Z"
        fill={`url(#${uid}-shell)`}
        stroke={ink}
        strokeWidth={2.9}
        strokeLinejoin="round"
      />
      {/* 鞘翅高光与刻点 */}
      <path d="M33 76q10 -6 19 -6" fill="none" stroke="#e6dbff" strokeWidth={1.6} opacity={0.55} strokeLinecap="round" />
      <circle cx={38} cy={92} r={1.6} fill="#e6dbff" opacity={0.7} />
      <circle cx={45} cy={97} r={1.2} fill="#e6dbff" opacity={0.6} />
    </g>
  );
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-shell`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9b6bff" />
          <stop offset="1" stopColor="#5f34b8" />
        </linearGradient>
        <linearGradient id={`${uid}-head`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b48aff" />
          <stop offset="1" stopColor="#6a3cc8" />
        </linearGradient>
        <radialGradient id={`${uid}-seam`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#c9a2f4" />
          <stop offset="1" stopColor="#9b6bff" stopOpacity={0} />
        </radialGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={108} rx={31} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        <g className="pt-fx" fill="#b48aff" opacity={0.75} stroke="none">
          <circle cx={12} cy={36} r={2.2} />
          <circle cx={108} cy={44} r={2.6} />
          <circle cx={104} cy={20} r={1.7} />
          <circle cx={14} cy={78} r={1.6} />
        </g>

        <g className="pt-body">
          {/* 六足显形（画在身子后面，从体侧伸出） */}
          <g className="pt-limb-l" fill="none" stroke="#3a2370" strokeWidth={3.4} strokeLinecap="round">
            <path d="M41 88q-15 1 -19 12" />
            <path d="M38 94q-12 3 -12 13" />
            <path d="M47 101q-6 3 -5 8" />
          </g>
          <g className="pt-limb-r" fill="none" stroke="#3a2370" strokeWidth={3.4} strokeLinecap="round">
            <path d="M79 88q15 1 19 12" />
            <path d="M82 94q12 3 12 13" />
            <path d="M73 101q6 3 5 8" />
          </g>
          <g fill="#3a2370" stroke="none">
            <ellipse cx={22} cy={101} rx={3.2} ry={2.4} />
            <ellipse cx={26} cy={107.5} rx={3.2} ry={2.4} />
            <ellipse cx={42} cy={109} rx={2.8} ry={2.2} />
            <ellipse cx={98} cy={101} rx={3.2} ry={2.4} />
            <ellipse cx={94} cy={107.5} rx={3.2} ry={2.4} />
            <ellipse cx={78} cy={109} rx={2.8} ry={2.2} />
          </g>

          {/* 身体基底（鞘翅下的暗腹） */}
          <ellipse cx={60} cy={87} rx={26} ry={19} fill="#3a2370" stroke={ink} strokeWidth={3} />

          {/* 鞘翅中缝紫光（成长期新部件） */}
          <ellipse cx={60} cy={87} rx={5.5} ry={20.5} fill={`url(#${uid}-seam)`} />
          <ellipse cx={60} cy={87} rx={2} ry={15} fill="#fff" opacity={0.75} />

          {/* 分开的鞘翅（左右对称） */}
          <g className="pt-tail">
            {elytron}
            <g transform="translate(120 0) scale(-1 1)">{elytron}</g>
          </g>

          {/* 头 + 两枚小钳角（巨颚甲虫的灵魂） */}
          <g className="pt-head">
            <circle cx={60} cy={50} r={22} fill={`url(#${uid}-head)`} stroke={ink} strokeWidth={3} />
            <Mandible x={52} y={33} fill="#ffd93d" ink={ink} />
            <Mandible x={68} y={33} flip fill="#ffd93d" ink={ink} />
            {/* 钳角根部甲节 */}
            <path d="M50 33q10 4 20 0" fill="none" stroke={ink} strokeWidth={2} opacity={0.5} strokeLinecap="round" />
            <Seasonal season={season} x={90} y={44} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={52}
              eyeDX={10}
              eyeR={7}
              mouthY={64}
              mouthW={13}
              pupil="round"
              ink={ink}
              mouthBase="fang"
              cheek="#c9a2f4"
              freckles
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M12 26l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M108 30l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M108 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
