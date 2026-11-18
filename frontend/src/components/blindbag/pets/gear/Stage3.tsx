import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 齿轮皇形态（gear · 究极期）：人形觉醒的机械骑士——
 * 人形装甲身 + 大发光胸核（内环刻度），背后一大两小齿轮背饰，
 * 左臂三指钳形机械臂、右臂巨型能量炮上举（散热鳍三片），
 * 头顶双天线 + 中心信号灯，脚下能量法阵 + 环绕微型齿轮。
 */
export default function GearStage3({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#26344a";
  const glow = "drop-shadow(0 0 9px #ffd93d99)";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-armor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b6c6da" />
          <stop offset="1" stopColor="#5e7894" />
        </linearGradient>
        <linearGradient id={`${uid}-steel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9db1c8" />
          <stop offset="1" stopColor="#6f8aa6" />
        </linearGradient>
        <radialGradient id={`${uid}-core`} cx="0.35" cy="0.3" r="1">
          <stop offset="0" stopColor="#fff8d9" />
          <stop offset="0.55" stopColor="#ffd93d" />
          <stop offset="1" stopColor="#e0a92e" />
        </radialGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      {/* 能量法阵 */}
      <g className="pt-fx-rune" stroke="#ffd93d" fill="none" opacity={0.55}>
        <ellipse cx={60} cy={110} rx={40} ry={9} strokeWidth={2} strokeDasharray="6 7" />
        <ellipse cx={60} cy={110} rx={26} ry={5.5} strokeWidth={1.4} strokeDasharray="3 5" />
      </g>
      <PetShadow cx={60} cy={110} rx={33} />

      <g className="pt-root" style={{ filter: shiny ? `url(#${uid}-hue) ${glow}` : glow }}>
        {/* 环绕微型齿轮 */}
        <g className="pt-fx-orbit">
          <g transform="translate(14 48)" opacity={0.85}>
            <circle r={2.8} fill="#8fa6c0" stroke={ink} strokeWidth={1.3} />
            <path d="M0 -4.8V-2.8M4.8 0H2.8M0 4.8V2.8M-4.8 0H-2.8" stroke={ink} strokeWidth={1.3} fill="none" />
          </g>
          <g transform="translate(106 40)" opacity={0.7}>
            <circle r={2.4} fill="#8fa6c0" stroke={ink} strokeWidth={1.2} />
            <path d="M0 -4.2V-2.4M4.2 0H2.4M0 4.2V2.4M-4.2 0H-2.4" stroke={ink} strokeWidth={1.2} fill="none" />
          </g>
          <g transform="translate(110 96)" opacity={0.6}>
            <circle r={2} fill="#8fa6c0" stroke={ink} strokeWidth={1.1} />
            <path d="M0 -3.6V-2M3.6 0H2M0 3.6V2M-3.6 0H-2" stroke={ink} strokeWidth={1.1} fill="none" />
          </g>
          <g transform="translate(16 28)" opacity={0.55}>
            <circle r={1.8} fill="#8fa6c0" stroke={ink} strokeWidth={1} />
            <path d="M0 -3.2V-1.8M3.2 0H1.8M0 3.2V1.8M-3.2 0H-1.8" stroke={ink} strokeWidth={1} fill="none" />
          </g>
        </g>

        <g className="pt-body">
          {/* 背饰：一大两小齿轮 */}
          <g>
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
              <g key={a} transform={`rotate(${a} 28 52)`}>
                <rect x={24.4} y={30.5} width={7.2} height={9.5} rx={2} fill="#6f8aa6" stroke={ink} strokeWidth={2.4} />
                <path d="M26.2 33h5" stroke="#d9e4ef" strokeWidth={1.4} strokeLinecap="round" opacity={0.95} fill="none" />
              </g>
            ))}
            <circle cx={28} cy={52} r={17.5} fill="#7e93ac" stroke={ink} strokeWidth={2.8} />
            <circle cx={28} cy={52} r={5} fill="#5e7894" stroke={ink} strokeWidth={2} />
            <circle cx={28} cy={52} r={1.6} fill={ink} stroke="none" />
          </g>
          <g>
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <g key={a} transform={`rotate(${a} 30 16)`}>
                <rect x={27.6} y={5} width={5.4} height={7} rx={1.5} fill="#6f8aa6" stroke={ink} strokeWidth={2} />
                <path d="M28.6 6.6h3.4" stroke="#d9e4ef" strokeWidth={1.1} strokeLinecap="round" opacity={0.95} fill="none" />
              </g>
            ))}
            <circle cx={30} cy={16} r={8.5} fill="#7e93ac" stroke={ink} strokeWidth={2.3} />
            <circle cx={30} cy={16} r={2.6} fill="#5e7894" stroke={ink} strokeWidth={1.7} />
          </g>
          <g>
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <g key={a} transform={`rotate(${a} 101 80)`}>
                <rect x={98.6} y={69} width={5.4} height={7} rx={1.5} fill="#6f8aa6" stroke={ink} strokeWidth={2} />
                <path d="M99.6 70.6h3.4" stroke="#d9e4ef" strokeWidth={1.1} strokeLinecap="round" opacity={0.95} fill="none" />
              </g>
            ))}
            <circle cx={101} cy={80} r={8.5} fill="#7e93ac" stroke={ink} strokeWidth={2.3} />
            <circle cx={101} cy={80} r={2.6} fill="#5e7894" stroke={ink} strokeWidth={1.7} />
          </g>

          {/* 装甲腿 + 机械足 */}
          <g className="pt-limb-l">
            <path d="M50 96q-1 6 -1 10" fill="none" stroke={ink} strokeWidth={12} strokeLinecap="round" />
            <path d="M50 96q-1 6 -1 10" fill="none" stroke="#8fa6c0" strokeWidth={8} strokeLinecap="round" />
            <rect x={37} y={104} width={20} height={9} rx={4.5} fill="#5e7894" stroke={ink} strokeWidth={2.7} />
            <circle cx={44} cy={108.5} r={1.3} fill="#a8bcd4" stroke="none" />
          </g>
          <g className="pt-limb-r">
            <path d="M70 96q1 6 1 10" fill="none" stroke={ink} strokeWidth={12} strokeLinecap="round" />
            <path d="M70 96q1 6 1 10" fill="none" stroke="#8fa6c0" strokeWidth={8} strokeLinecap="round" />
            <rect x={63} y={104} width={20} height={9} rx={4.5} fill="#5e7894" stroke={ink} strokeWidth={2.7} />
            <circle cx={70} cy={108.5} r={1.3} fill="#a8bcd4" stroke="none" />
          </g>

          {/* 左臂：三指钳形机械臂（垂） */}
          <g className="pt-limb-l">
            <path d="M34 72q-5 8 -5 14" fill="none" stroke={ink} strokeWidth={9} strokeLinecap="round" />
            <path d="M34 72q-5 8 -5 14" fill="none" stroke="#8fa6c0" strokeWidth={6} strokeLinecap="round" />
            <path d="M29 86q-2 6 -2 10" fill="none" stroke={ink} strokeWidth={7.5} strokeLinecap="round" />
            <path d="M29 86q-2 6 -2 10" fill="none" stroke="#8fa6c0" strokeWidth={4.8} strokeLinecap="round" />
            <circle cx={27} cy={98} r={4.2} fill="#5e7894" stroke={ink} strokeWidth={2.2} />
            <g fill="none" strokeLinecap="round">
              <path d="M25.5 100.5q-7.5 2 -8.5 9" stroke={ink} strokeWidth={4.6} />
              <path d="M25.5 100.5q-7.5 2 -8.5 9" stroke="#a8bcd4" strokeWidth={2.7} />
              <path d="M27.5 101.5q-1.5 7 1.5 11.5" stroke={ink} strokeWidth={4.2} />
              <path d="M27.5 101.5q-1.5 7 1.5 11.5" stroke="#a8bcd4" strokeWidth={2.5} />
              <path d="M29.5 100q7 3 7 10" stroke={ink} strokeWidth={4.6} />
              <path d="M29.5 100q7 3 7 10" stroke="#a8bcd4" strokeWidth={2.7} />
            </g>
            <circle cx={27} cy={98} r={1.6} fill={ink} stroke="none" />
          </g>

          {/* 人形装甲躯干 + 胸核（内环刻度） */}
          <rect x={54} y={54} width={12} height={10} fill="#5e7894" stroke={ink} strokeWidth={2.2} />
          <path
            d="M40 98V76Q40 64 50 62L70 62Q80 64 80 76V98Z"
            fill={`url(#${uid}-armor)`}
            stroke={ink}
            strokeWidth={3.1}
            strokeLinejoin="round"
          />
          <rect x={44} y={92} width={32} height={7} rx={3} fill="#5e7894" stroke={ink} strokeWidth={2.4} />
          <rect x={46} y={68} width={28} height={26} rx={6} fill="#7e93ac" stroke={ink} strokeWidth={2.4} />
          <g fill="#4a5f7c" stroke="none">
            <circle cx={50} cy={72} r={1.4} />
            <circle cx={70} cy={72} r={1.4} />
            <circle cx={50} cy={90} r={1.4} />
            <circle cx={70} cy={90} r={1.4} />
          </g>
          <circle cx={60} cy={81} r={12} fill="none" stroke="#ffd93d" strokeWidth={2} strokeDasharray="3 4" opacity={0.5} />
          <circle cx={60} cy={81} r={8.5} fill={`url(#${uid}-core)`} stroke={ink} strokeWidth={2.7} />
          <circle cx={60} cy={81} r={5} fill="none" stroke="#e0a92e" strokeWidth={1.3} strokeDasharray="1.5 2.2" opacity={0.95} />
          <g stroke="#e0a92e" strokeWidth={1.1} strokeLinecap="round" opacity={0.85}>
            <path d="M60 73.7v1.8" />
            <path d="M60 86.5v1.8" />
            <path d="M53.7 81h1.8" />
            <path d="M64.5 81h1.8" />
          </g>
          <circle cx={57} cy={78} r={2} fill="#fff" opacity={0.95} stroke="none" />

          {/* 右臂：巨型能量炮上举（散热鳍三片） */}
          <g className="pt-limb-r">
            <path d="M86 72q9 -7 11 -17" fill="none" stroke={ink} strokeWidth={10} strokeLinecap="round" />
            <path d="M86 72q9 -7 11 -17" fill="none" stroke="#8fa6c0" strokeWidth={6.8} strokeLinecap="round" />
            <path d="M96.5 54L102.5 27" fill="none" stroke={ink} strokeWidth={15} strokeLinecap="round" />
            <path d="M96.5 54L102.5 27" fill="none" stroke="#8fa6c0" strokeWidth={10.5} strokeLinecap="round" />
            {/* 散热鳍三片 */}
            <g fill="#5e7894" stroke={ink} strokeWidth={1.8}>
              <rect x={92.3} y={44.2} width={12} height={3.4} rx={1.6} transform="rotate(11 98.3 45.9)" />
              <rect x={93.6} y={38.3} width={12} height={3.4} rx={1.6} transform="rotate(11 99.6 40)" />
              <rect x={94.9} y={32.3} width={12} height={3.4} rx={1.6} transform="rotate(11 100.9 34)" />
            </g>
            {/* 巨型炮口 */}
            <circle cx={103} cy={24.5} r={12} fill="#ffd93d" opacity={0.22} stroke="none" />
            <circle cx={103} cy={24.5} r={8} fill="#3d4f6b" stroke={ink} strokeWidth={2.8} />
            <circle cx={103} cy={24.5} r={5} fill={`url(#${uid}-core)`} stroke={ink} strokeWidth={2} />
            <path d="M97 18.5l-2.6 -3M109 18.5l2.6 -3" stroke={ink} strokeWidth={2.2} strokeLinecap="round" fill="none" />
            <circle cx={101.4} cy={22.4} r={1.2} fill="#fff" opacity={0.95} stroke="none" />
          </g>

          {/* 肩甲 */}
          <rect x={24} y={56} width={20} height={18} rx={6} fill={`url(#${uid}-steel)`} stroke={ink} strokeWidth={2.8} />
          <circle cx={30} cy={62} r={1.5} fill="#4a5f7c" stroke="none" />
          <rect x={76} y={56} width={20} height={18} rx={6} fill={`url(#${uid}-steel)`} stroke={ink} strokeWidth={2.8} />
          <circle cx={90} cy={62} r={1.5} fill="#4a5f7c" stroke="none" />

          {/* 头 + 双天线 + 中心信号灯 */}
          <g className="pt-head">
            <path d="M52 25q-4 -8 -11 -10" fill="none" stroke={ink} strokeWidth={2.2} strokeLinecap="round" />
            <circle cx={40} cy={14.5} r={2} fill="#ffd93d" stroke={ink} strokeWidth={1.6} />
            <path d="M68 25q4 -8 11 -10" fill="none" stroke={ink} strokeWidth={2.2} strokeLinecap="round" />
            <circle cx={80} cy={14.5} r={2} fill="#ffd93d" stroke={ink} strokeWidth={1.6} />
            {/* 中心信号灯 */}
            <path d="M60 24v-6.2" stroke={ink} strokeWidth={2.2} strokeLinecap="round" fill="none" />
            <circle cx={60} cy={15.5} r={5} fill="#ffd93d" opacity={0.22} stroke="none" />
            <circle cx={60} cy={15.5} r={2.6} fill="#ffd93d" stroke={ink} strokeWidth={1.9} />
            <circle cx={59.2} cy={14.6} r={0.8} fill="#fff" stroke="none" />
            <path
              d="M44 46Q44 24 60 24Q76 24 76 46L76 54Q76 58 72 58L48 58Q44 58 44 54Z"
              fill={`url(#${uid}-steel)`}
              stroke={ink}
              strokeWidth={3}
              strokeLinejoin="round"
            />
            <circle cx={48} cy={28} r={1.3} fill="#4a5f7c" stroke="none" />
            <circle cx={72} cy={28} r={1.3} fill="#4a5f7c" stroke="none" />
            {/* 独眼装甲缝 */}
            <rect x={47} y={31} width={26} height={11} rx={5} fill="#1d2938" stroke={ink} strokeWidth={2.2} />
            <rect x={51} y={45} width={18} height={8} rx={3.5} fill="#e8eef5" stroke={ink} strokeWidth={2.2} />
            <Seasonal season={season} x={16} y={20} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={36.5}
              eyeDX={0}
              eyeR={5.6}
              mouthY={49}
              mouthW={9}
              pupil="round"
              ink={ink}
              mouthBase="smile"
            />
          </g>
        </g>

        {/* 炮口能量火花 */}
        <g className="pt-fx" stroke="#ffd93d" strokeWidth={1.8} strokeLinecap="round" fill="none" opacity={0.9}>
          <path d="M112 16l2.5 -2.5" />
          <path d="M108 12l2 -2.5" />
          <path d="M114 25l3 -1" />
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 30l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 34l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M112 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
