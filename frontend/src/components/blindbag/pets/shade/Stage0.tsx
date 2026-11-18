import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 暗甲虫（shade · 幼崽期）：暗系 · 兽型 —— 巨颚甲虫原型致敬的起点。
 * 圆滚滚的小黑甲虫：金色小独角、鞘翅中线、腮边夜露点是记忆点。
 * 身份锚点（贯穿四阶）：金角（将来长成巨颚）/ 鞘翅缝 / 夜露。
 */
export default function ShadeStage0({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#2e1a5a";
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
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={106} rx={25} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 夜尘 */}
        <g className="pt-fx" fill="#b48aff" opacity={0.7} stroke="none">
          <circle cx={14} cy={40} r={2} />
          <circle cx={106} cy={48} r={2.4} />
          <circle cx={101} cy={26} r={1.6} />
          <circle cx={17} cy={72} r={1.4} />
        </g>

        <g className="pt-body">
          {/* 小短足（带爪尖） */}
          <g className="pt-limb-l">
            <ellipse cx={46} cy={101} rx={7.5} ry={4.5} fill="#462688" stroke={ink} strokeWidth={2.5} />
            <path d="M40.5 103l-2 1.2" stroke="#dcd0ff" strokeWidth={1.3} strokeLinecap="round" />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={74} cy={101} rx={7.5} ry={4.5} fill="#462688" stroke={ink} strokeWidth={2.5} />
            <path d="M79.5 103l2 1.2" stroke="#dcd0ff" strokeWidth={1.3} strokeLinecap="round" />
          </g>
          <g className="pt-limb-l">
            <ellipse cx={36} cy={93} rx={5} ry={6.5} fill="#462688" stroke={ink} strokeWidth={2.4} transform="rotate(24 36 93)" />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={84} cy={93} rx={5} ry={6.5} fill="#462688" stroke={ink} strokeWidth={2.4} transform="rotate(-24 84 93)" />
          </g>

          {/* 圆鞘翅身子 */}
          <ellipse cx={60} cy={85} rx={24} ry={20} fill={`url(#${uid}-shell)`} stroke={ink} strokeWidth={3} strokeLinejoin="round" />
          <ellipse cx={60} cy={97} rx={9} ry={6} fill="#e6dbff" opacity={0.5} />
          {/* 鞘翅中线（身份锚点） */}
          <path d="M60 66v37" fill="none" stroke={ink} strokeWidth={2} opacity={0.5} strokeLinecap="round" />
          <path d="M47 73q-4 12 1 24M73 73q4 12 -1 24" fill="none" stroke={ink} strokeWidth={1.4} opacity={0.3} />
          <path d="M44 74q-6 8 -5 16" fill="none" stroke="#e6dbff" strokeWidth={1.8} opacity={0.5} strokeLinecap="round" />

          {/* 头 */}
          <g className="pt-head">
            <circle cx={60} cy={55} r={22} fill={`url(#${uid}-head)`} stroke={ink} strokeWidth={3} />
            {/* 金色小独角（身份锚点——巨颚的芽） */}
            <path d="M54 35q-3 -12 3 -18q7 5 6 18z" fill="#ffd93d" stroke={ink} strokeWidth={2.3} strokeLinejoin="round" />
            <path d="M57.5 27q0.5 -4 2 -7" fill="none" stroke="#fff" strokeWidth={1.3} opacity={0.75} strokeLinecap="round" />
            {/* 触角 */}
            <path d="M46 37q-8 -4 -9 -12" fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round" />
            <circle cx={36.5} cy={23.5} r={1.8} fill="#ffd93d" stroke={ink} strokeWidth={1.2} />
            <path d="M74 37q8 -4 9 -12" fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round" />
            <circle cx={83.5} cy={23.5} r={1.8} fill="#ffd93d" stroke={ink} strokeWidth={1.2} />
            {/* 腮边夜露点 */}
            <g stroke={ink} strokeWidth={1.3}>
              <path d="M33 65q-2.5 4.5 0 7q2.5 -2.5 0 -7z" fill="#dcd0ff" />
              <path d="M87 65q2.5 4.5 0 7q-2.5 -2.5 0 -7z" fill="#dcd0ff" />
              <circle cx={31} cy={77} r={1.3} fill="#dcd0ff" stroke="none" />
              <circle cx={89} cy={77} r={1.3} fill="#dcd0ff" stroke="none" />
            </g>
            <Seasonal season={season} x={88} y={42} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={57}
              eyeDX={9}
              eyeR={6.5}
              mouthY={69}
              mouthW={12}
              pupil="round"
              ink={ink}
              mouthBase="fang"
              cheek="#c9a2f4"
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M14 30l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M106 24l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M107 94l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
