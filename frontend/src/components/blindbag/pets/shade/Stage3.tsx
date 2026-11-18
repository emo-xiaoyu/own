import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 暗甲虫皇形态（shade · 究极期）：人形觉醒的暗夜骑士——
 * 巨颚升上头顶作大钳角（左右开合、齿向内），黑翼紫光缘保留，
 * 双手共握一柄影之巨刃举向夜空，金甲虫纹章护胸，脚下月蚀法阵。
 */
export default function ShadeStage3({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#2e1a5a";
  const accent = "#ffd93d";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-armor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5f34b8" />
          <stop offset="1" stopColor="#32205e" />
        </linearGradient>
        <linearGradient id={`${uid}-head`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d8c4ff" />
          <stop offset="1" stopColor="#9b6bff" />
        </linearGradient>
        <linearGradient id={`${uid}-blade`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#32205e" />
          <stop offset="1" stopColor="#8a5cd8" />
        </linearGradient>
        <radialGradient id={`${uid}-orb`} cx="0.35" cy="0.3" r="1">
          <stop offset="0" stopColor="#f2e8ff" />
          <stop offset="1" stopColor="#b48aff" />
        </radialGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      {/* 月蚀法阵 */}
      <g className="pt-fx-rune" stroke={accent} fill="none" opacity={0.65}>
        <ellipse cx={60} cy={110} rx={38} ry={9} strokeWidth={2} strokeDasharray="6 7" />
        <ellipse cx={60} cy={110} rx={25} ry={6} strokeWidth={1.4} strokeDasharray="3 5" />
        <path d="M60 102a4.2 4.2 0 1 0 0 8.4a5.8 5.8 0 0 1 0 -8.4z" fill={accent} stroke="none" opacity={0.9} />
      </g>
      <PetShadow cx={60} cy={110} rx={30} />

      <g className="pt-root" filter={shiny ? `url(#${uid}-hue) drop-shadow(0 0 9px ${accent}99)` : `drop-shadow(0 0 9px ${accent}99)`}>
        {/* 环绕幽光粒 */}
        <g className="pt-fx-orbit" fill="#b48aff" stroke="none">
          <circle cx={16} cy={58} r={2.6} opacity={0.85} />
          <circle cx={104} cy={44} r={2.2} opacity={0.7} />
          <circle cx={102} cy={84} r={1.8} opacity={0.6} />
          <circle cx={18} cy={32} r={1.6} opacity={0.5} />
        </g>

        <g className="pt-body">
          {/* 背后黑翼一对（翼缘紫光） */}
          <g className="pt-tail">
            <path
              d="M52 62Q36 36 14 28Q24 44 34 54Q20 50 8 52Q22 64 38 68L52 66z"
              fill="#241246"
              stroke="#9b6bff"
              strokeWidth={2}
              strokeLinejoin="round"
            />
            <path d="M46 58Q34 44 24 38" fill="none" stroke="#462688" strokeWidth={1.6} opacity={0.9} />
            <g transform="translate(120 0) scale(-1 1)">
              <path
                d="M52 62Q36 36 14 28Q24 44 34 54Q20 50 8 52Q22 64 38 68L52 66z"
                fill="#241246"
                stroke="#9b6bff"
                strokeWidth={2}
                strokeLinejoin="round"
              />
              <path d="M46 58Q34 44 24 38" fill="none" stroke="#462688" strokeWidth={1.6} opacity={0.9} />
            </g>
          </g>

          {/* 双手影巨刃（刃身向上，画在躯干后面、手臂前面） */}
          <g className="pt-limb-r">
            {/* 刃身 */}
            <path
              d="M86 62C90 44 96 26 106 10C108 7 111 8 110 12C106 30 98 50 92 66Z"
              fill={`url(#${uid}-blade)`}
              stroke={ink}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
            <path d="M90 58C95 42 100 26 106 14" fill="none" stroke="#b98af2" strokeWidth={1.6} opacity={0.9} strokeLinecap="round" />
            {/* 护手 + 柄 */}
            <path d="M81 64l12 -5.5" stroke={ink} strokeWidth={2.6} strokeLinecap="round" />
            <circle cx={87} cy={61} r={4.5} fill="#462688" stroke={ink} strokeWidth={2.3} />
            <path d="M89 63L78 80" fill="none" stroke="#241246" strokeWidth={5.5} strokeLinecap="round" />
            <circle cx={76.5} cy={83} r={3} fill={`url(#${uid}-orb)`} stroke={ink} strokeWidth={1.6} />
          </g>

          {/* 铠甲双腿 */}
          <path d="M52 94q-2 7 -2 12" fill="none" stroke="#3a2370" strokeWidth={7} strokeLinecap="round" />
          <path d="M68 94q2 7 2 12" fill="none" stroke="#3a2370" strokeWidth={7} strokeLinecap="round" />
          <circle cx={52} cy={97} r={3} fill="#462688" stroke={ink} strokeWidth={1.6} />
          <circle cx={68} cy={97} r={3} fill="#462688" stroke={ink} strokeWidth={1.6} />
          <ellipse cx={49} cy={107} rx={7} ry={4.5} fill="#241246" stroke={ink} strokeWidth={2.5} />
          <ellipse cx={71} cy={107} rx={7} ry={4.5} fill="#241246" stroke={ink} strokeWidth={2.5} />

          {/* 铠甲躯干 */}
          <path
            d="M45 96v-15a15 15 0 0 1 30 0v15z"
            fill={`url(#${uid}-armor)`}
            stroke={ink}
            strokeWidth={3.1}
            strokeLinejoin="round"
          />
          <path d="M45 90q15 5 30 0" fill="none" stroke={ink} strokeWidth={2} opacity={0.45} />
          {/* 金色甲虫纹章（胸纹章） */}
          <path d="M60 73l5.5 3.5v6q0 5.5 -5.5 7.5q-5.5 -2 -5.5 -7.5v-6z" fill={accent} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
          <path d="M57.5 76l2.5 -4.5 2.5 4.5" fill="none" stroke={ink} strokeWidth={1.8} strokeLinejoin="round" />
          <path d="M53.5 77l-2 -2M66.5 77l2 -2" stroke={ink} strokeWidth={1.5} strokeLinecap="round" opacity={0.8} />

          {/* 鞘翅肩甲（身份锚点：中线分瓣） */}
          <ellipse cx={42} cy={70} rx={8.5} ry={5.5} fill="#462688" stroke={ink} strokeWidth={2.4} transform="rotate(-24 42 70)" />
          <path d="M36 68l10 5" stroke={ink} strokeWidth={1.5} opacity={0.7} transform="rotate(-24 42 70)" />
          <ellipse cx={78} cy={70} rx={8.5} ry={5.5} fill="#462688" stroke={ink} strokeWidth={2.4} transform="rotate(24 78 70)" />
          <path d="M74 68l10 5" stroke={ink} strokeWidth={1.5} opacity={0.7} transform="rotate(24 78 70)" />

          {/* 双臂握刃（右手举向刃根，左手横握柄尾） */}
          <g className="pt-limb-r">
            <path d="M76 70Q84 62 89 60" fill="none" stroke="#3a2370" strokeWidth={5.5} strokeLinecap="round" />
            <circle cx={90} cy={60} r={5.2} fill="#462688" stroke={ink} strokeWidth={2.3} />
          </g>
          <g className="pt-limb-l">
            <path d="M44 74Q58 86 77 79" fill="none" stroke="#3a2370" strokeWidth={5.5} strokeLinecap="round" />
            <circle cx={79} cy={78} r={5} fill="#462688" stroke={ink} strokeWidth={2.3} />
          </g>

          {/* 暗领 */}
          <path d="M42 62q18 8 36 0l-2 7q-16 6 -32 0z" fill="#32205e" stroke={ink} strokeWidth={2.3} strokeLinejoin="round" />

          {/* 头 + 头盔 + 头顶巨颚钳角（左右开合、齿向内） */}
          <g className="pt-head">
            <circle cx={60} cy={40} r={20} fill={`url(#${uid}-head)`} stroke={ink} strokeWidth={3.1} />
            <path d="M39 41q0 -23 21 -23t21 23q-8 -6 -21 -6t-21 6z" fill="#32205e" stroke={ink} strokeWidth={2.7} strokeLinejoin="round" />
            <path d="M39 42q-3 6 0 10q5 1 8 -2l-2 -8z" fill="#32205e" stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
            <path d="M81 42q3 6 0 10q-5 1 -8 -2l2 -8z" fill="#32205e" stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
            {/* 左巨颚 */}
            <path
              d="M54 24C46 18 40 10 38 2C37 -1 40 -3 42 -1C44 6 49 13 56 19C57 21 56 23 54 24Z"
              fill={accent}
              stroke={ink}
              strokeWidth={2.3}
              strokeLinejoin="round"
            />
            <g stroke={ink} strokeWidth={1.2} strokeLinecap="round" opacity={0.75}>
              <path d="M45 15l2.6 1.8" />
              <path d="M41.5 9l2.6 1.8" />
            </g>
            {/* 右巨颚 */}
            <path
              d="M66 24C74 18 80 10 82 2C83 -1 80 -3 78 -1C76 6 71 13 64 19C63 21 64 23 66 24Z"
              fill={accent}
              stroke={ink}
              strokeWidth={2.3}
              strokeLinejoin="round"
            />
            <g stroke={ink} strokeWidth={1.2} strokeLinecap="round" opacity={0.75}>
              <path d="M75 15l-2.6 1.8" />
              <path d="M78.5 9l-2.6 1.8" />
            </g>
            {/* 颚根甲节 */}
            <path d="M53 23.5q7 3 14 0" fill="none" stroke={ink} strokeWidth={2} opacity={0.55} strokeLinecap="round" />
            {/* 战疤（从甲虫王带上来的） */}
            <g stroke={ink} strokeWidth={1.6} strokeLinecap="round" opacity={0.7}>
              <path d="M72 48l5 4" />
              <path d="M75 46.5l3 6" />
            </g>
            <Seasonal season={season} x={94} y={40} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={45}
              eyeDX={9}
              eyeR={6.8}
              mouthY={56}
              mouthW={12}
              pupil="round"
              ink={ink}
              mouthBase="fang"
              cheek="#b48aff"
            />
          </g>

          {/* 浮游月蚀印（左手侧夜空） */}
          <g className="pt-fx">
            <circle cx={22} cy={18} r={6.5} fill="#241246" stroke={accent} strokeWidth={2.2} />
            <path d="M20.2 14.2a3.6 3.6 0 1 0 0 7.4a4.8 4.8 0 0 1 0 -7.4z" fill={accent} stroke="none" opacity={0.95} />
            <g stroke={accent} strokeWidth={1.3} strokeLinecap="round" opacity={0.85}>
              <path d="M22 8.5v-2.2" />
              <path d="M14 13l-1.9 -1.3" />
              <path d="M30 13l1.9 -1.3" />
            </g>
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 24l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M112 30l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M110 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
