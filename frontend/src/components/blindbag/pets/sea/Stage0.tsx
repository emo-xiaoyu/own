import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 水珠崽（sea · 幼崽期）：水系 · 海龙方向。
 * 小海龙崽：圆身子 + 刚长出的小脖颈 + 鳍耳，
 * 头顶水滴呆毛保留——身份标志，随进化升华为浪冠宝珠。
 */
export default function SeaStage0({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#1e3c5e";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8ed4f9" />
          <stop offset="1" stopColor="#3d90dd" />
        </linearGradient>
        <linearGradient id={`${uid}-fin`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5fb4ef" />
          <stop offset="1" stopColor="#2f7cc4" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={108} rx={28} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 水汽泡泡 */}
        <g className="pt-fx" fill="none" stroke="#8ed4f9" strokeWidth={1.6} opacity={0.7}>
          <circle cx={12} cy={52} r={3.2} />
          <circle cx={108} cy={44} r={2.4} />
          <circle cx={103} cy={68} r={1.8} />
        </g>

        <g className="pt-body">
          {/* 后腿（深色，画在身体后面） */}
          <g className="pt-limb-l">
            <ellipse cx={38} cy={99} rx={7} ry={8} fill="#2f7cc4" stroke={ink} strokeWidth={2.5} />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={82} cy={99} rx={7} ry={8} fill="#2f7cc4" stroke={ink} strokeWidth={2.5} />
          </g>
          {/* 小尾鳍 */}
          <g className="pt-tail">
            <path d="M84 88q12 -2 14 6q-7 8 -15 3z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
            <path d="M86 91q5 0 7 4" fill="none" stroke={ink} strokeWidth={1.3} opacity={0.6} />
          </g>

          {/* 刚长出的小脖颈 */}
          <path d="M58 76q-7 -8 -3 -14q4 -7 4 -12" fill="none" stroke="#5fb4ef" strokeWidth={12} strokeLinecap="round" />
          {/* 颈后小鳍芽 */}
          <path d="M51 62l-5 -7l7 1z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2} strokeLinejoin="round" />

          {/* 圆身子 */}
          <ellipse cx={60} cy={88} rx={21} ry={17} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3.1} />
          {/* 背鳍芽两枚（画在身前、藏在脊线后） */}
          <g fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.2} strokeLinejoin="round">
            <path d="M48 75l-5 -9l8 1z" />
            <path d="M72 75l5 -9l-8 1z" />
          </g>
          <ellipse cx={60} cy={92} rx={13} ry={11} fill="#dff2ff" opacity={0.95} />

          {/* 前腿小鳍掌 */}
          <g className="pt-limb-l">
            <ellipse cx={44} cy={101} rx={7.5} ry={6} fill="#6fc0ee" stroke={ink} strokeWidth={2.5} />
            <path d="M42 103v-2.6M46 103v-2.6" stroke={ink} strokeWidth={1.3} opacity={0.6} />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={76} cy={101} rx={7.5} ry={6} fill="#6fc0ee" stroke={ink} strokeWidth={2.5} />
            <path d="M74 103v-2.6M78 103v-2.6" stroke={ink} strokeWidth={1.3} opacity={0.6} />
          </g>

          <g className="pt-head">
            {/* 龙崽头 */}
            <circle cx={60} cy={43} r={18} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3} />
            {/* 身份标志：头顶水滴呆毛 */}
            <path
              d="M60 14c4 5.8 6.8 9 6.8 12.2a6.8 6 0 0 1 -13.6 0c0 -3.2 2.8 -6.4 6.8 -12.2z"
              fill="#bfe6ff"
              stroke={ink}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            <path d="M56.5 24q1 4 5 5" fill="none" stroke="#fff" strokeWidth={1.6} opacity={0.8} />
            {/* 鳍耳 */}
            <path d="M34 40q-11 2 -10 11q9 4 15 -5z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
            <path d="M86 40q11 2 10 11q-9 4 -15 -5z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
            <Seasonal season={season} x={86} y={36} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={46}
              eyeDX={9}
              eyeR={6.8}
              mouthY={56}
              mouthW={11.5}
              pupil="ring"
              ink={ink}
              mouthBase="w"
              cheek="#8fd0ff"
            />
            {/* 体侧鳃点 */}
            <g fill={ink} opacity={0.45}>
              <circle cx={44} cy={79} r={1.2} />
              <circle cx={42.5} cy={82.5} r={1.2} />
              <circle cx={76} cy={79} r={1.2} />
              <circle cx={77.5} cy={82.5} r={1.2} />
            </g>
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M13 30l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M106 24l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M104 94l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
