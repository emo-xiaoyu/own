import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 桌仔皇形态（odd · 究极期）：人形觉醒的梦之管家——
 * 桌面化作头顶礼帽，燕尾服 + 怀表链 + 白手套，
 * 右手高举梦烛台，雾气环绕，脚下星尘法阵 + 环绕星点。
 */
export default function OddStage3({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#341a5e";
  const glow = "drop-shadow(0 0 9px #ff9ec099)";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-hat`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b18cff" />
          <stop offset="1" stopColor="#7a4ce0" />
        </linearGradient>
        <linearGradient id={`${uid}-coat`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9a78f0" />
          <stop offset="1" stopColor="#5a36b0" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      {/* 星尘法阵 */}
      <g className="pt-fx-rune" stroke="#ff9ec0" fill="none" opacity={0.6}>
        <ellipse cx={60} cy={110} rx={40} ry={9} strokeWidth={2} strokeDasharray="6 7" />
        <ellipse cx={60} cy={110} rx={26} ry={5.5} strokeWidth={1.4} strokeDasharray="3 5" />
      </g>
      <PetShadow cx={60} cy={110} rx={32} />

      <g
        className="pt-root"
        style={{ filter: shiny ? `url(#${uid}-hue) ${glow}` : glow }}
      >
        {/* 环绕星点 */}
        <g className="pt-fx-orbit" fill="#fff" stroke="#ff9ec0" strokeWidth={0.9} strokeLinejoin="round">
          <path d="M14 50l1.4 3 3 1.4 -3 1.4 -1.4 3 -1.4 -3 -3 -1.4 3 -1.4z" opacity={0.9} />
          <path d="M106 42l1.2 2.6 2.6 1.2 -2.6 1.2 -1.2 2.6 -1.2 -2.6 -2.6 -1.2 2.6 -1.2z" opacity={0.75} />
          <path d="M102 84l1 2.2 2.2 1 -2.2 1 -1 2.2 -1 -2.2 -2.2 -1 2.2 -1z" opacity={0.6} />
          <path d="M16 28l1.1 2.4 2.4 1.1 -2.4 1.1 -1.1 2.4 -1.1 -2.4 -2.4 -1.1 2.4 -1.1z" opacity={0.55} />
        </g>

        <g className="pt-body">
          {/* 人形双腿 + 管家皮鞋 */}
          <g className="pt-limb-l">
            <path d="M52 98q-1 5 -1 9" fill="none" stroke={ink} strokeWidth={11} strokeLinecap="round" />
            <path d="M52 98q-1 5 -1 9" fill="none" stroke="#4a2a8c" strokeWidth={7} strokeLinecap="round" />
            <ellipse cx={49.5} cy={108} rx={8} ry={4.5} fill="#3d2068" stroke={ink} strokeWidth={2.4} />
          </g>
          <g className="pt-limb-r">
            <path d="M68 98q1 5 1 9" fill="none" stroke={ink} strokeWidth={11} strokeLinecap="round" />
            <path d="M68 98q1 5 1 9" fill="none" stroke="#4a2a8c" strokeWidth={7} strokeLinecap="round" />
            <ellipse cx={70.5} cy={108} rx={8} ry={4.5} fill="#3d2068" stroke={ink} strokeWidth={2.4} />
          </g>

          {/* 燕尾下摆（画在躯干后） */}
          <path d="M46 82Q38 96 40 106L52 106Q50 94 52 86Z" fill="#6a3fc0" stroke={ink} strokeWidth={2.7} strokeLinejoin="round" />
          <path d="M74 82Q82 96 80 106L68 106Q70 94 68 86Z" fill="#6a3fc0" stroke={ink} strokeWidth={2.7} strokeLinejoin="round" />

          {/* 左臂：垂下的白手套手臂 */}
          <g className="pt-limb-l">
            <circle cx={41} cy={67} r={6.5} fill="#8a5ce8" stroke={ink} strokeWidth={2.6} />
            <path d="M41 71q-6 9 -6 17" fill="none" stroke={ink} strokeWidth={9} strokeLinecap="round" />
            <path d="M41 71q-6 9 -6 17" fill="none" stroke="#5a36b0" strokeWidth={6} strokeLinecap="round" />
            <circle cx={35} cy={90} r={5.5} fill="#fff" stroke={ink} strokeWidth={2.5} />
            <path d="M31 85q4 2 8 0" fill="none" stroke={ink} strokeWidth={1.6} opacity={0.6} strokeLinecap="round" />
          </g>

          {/* 燕尾服躯干 + 衬衫 + 怀表链 */}
          <path
            d="M42 98V80Q42 64 52 62L68 62Q78 64 78 80V98Z"
            fill={`url(#${uid}-coat)`}
            stroke={ink}
            strokeWidth={3.1}
            strokeLinejoin="round"
          />
          <path d="M55 62L65 62L60 84Z" fill="#efe6ff" stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
          <path d="M50 68Q60 76 71 68" fill="none" stroke="#ffd93d" strokeWidth={1.8} strokeLinecap="round" strokeDasharray="0.1 3" />
          <rect x={70.8} y={64.6} width={2.4} height={2.6} rx={1} fill="#ffd93d" stroke={ink} strokeWidth={1.4} />
          <circle cx={72} cy={70} r={3.6} fill="#ffd93d" stroke={ink} strokeWidth={2.2} />
          <path d="M72 70l1.6 -1.6" stroke={ink} strokeWidth={1.2} strokeLinecap="round" fill="none" />

          {/* 领结 */}
          <path d="M60 60L51 55.5V64.5Z" fill="#ff9ec0" stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
          <path d="M60 60L69 55.5V64.5Z" fill="#ff9ec0" stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
          <circle cx={60} cy={60} r={2.6} fill="#e878aa" stroke={ink} strokeWidth={2} />

          {/* 右臂：高举梦烛台 */}
          <g className="pt-limb-r">
            <circle cx={79} cy={67} r={6.5} fill="#8a5ce8" stroke={ink} strokeWidth={2.6} />
            <path d="M79 70q10 -5 13 -16" fill="none" stroke={ink} strokeWidth={9.5} strokeLinecap="round" />
            <path d="M79 70q10 -5 13 -16" fill="none" stroke="#5a36b0" strokeWidth={6.5} strokeLinecap="round" />
            <circle cx={93} cy={52} r={5.5} fill="#fff" stroke={ink} strokeWidth={2.5} />
            {/* 金烛台 */}
            <g fill="none" strokeLinecap="round">
              <path d="M93 50V31" stroke={ink} strokeWidth={4.4} />
              <path d="M93 50V31" stroke="#ffd93d" strokeWidth={2.6} />
              <path d="M85 33H101" stroke={ink} strokeWidth={4.4} />
              <path d="M85 33H101" stroke="#ffd93d" strokeWidth={2.6} />
            </g>
            <path d="M88 50h10l-1.5 4h-7z" fill="#ffd93d" stroke={ink} strokeWidth={2} strokeLinejoin="round" />
            <ellipse cx={85} cy={33} rx={2.8} ry={1.8} fill="#ffd93d" stroke={ink} strokeWidth={1.8} />
            <ellipse cx={93} cy={31} rx={2.8} ry={1.8} fill="#ffd93d" stroke={ink} strokeWidth={1.8} />
            <ellipse cx={101} cy={33} rx={2.8} ry={1.8} fill="#ffd93d" stroke={ink} strokeWidth={1.8} />
            {/* 三支梦烛 */}
            <rect x={83} y={24} width={4} height={9} rx={1.5} fill="#fff" stroke={ink} strokeWidth={1.8} />
            <rect x={91} y={22} width={4} height={9} rx={1.5} fill="#fff" stroke={ink} strokeWidth={1.8} />
            <rect x={99} y={24} width={4} height={9} rx={1.5} fill="#fff" stroke={ink} strokeWidth={1.8} />
            {/* 梦色烛焰 */}
            <g fill="#ff9ec0" stroke="#e86a9a" strokeWidth={1.5} strokeLinejoin="round">
              <path d="M85 23.5q-2.4 -3.6 0 -6.8q2.4 3.2 0 6.8z" />
              <path d="M93 21.5q-2.4 -3.6 0 -6.8q2.4 3.2 0 6.8z" />
              <path d="M101 23.5q-2.4 -3.6 0 -6.8q2.4 3.2 0 6.8z" />
            </g>
            <g fill="#ff9ec0" opacity={0.25} stroke="none">
              <circle cx={85} cy={20} r={4} />
              <circle cx={93} cy={18} r={4} />
              <circle cx={101} cy={20} r={4} />
            </g>
          </g>

          {/* 头 + 桌面礼帽（桌面身份锚点） */}
          <g className="pt-head">
            <circle cx={60} cy={42} r={15.5} fill="#efe6ff" stroke={ink} strokeWidth={3} />
            <g transform="rotate(-8 60 16)">
              {/* 帽冠 = 桌面 */}
              <rect x={46} y={2} width={28} height={19} rx={5} fill={`url(#${uid}-hat)`} stroke={ink} strokeWidth={2.8} />
              <rect x={48} y={4} width={24} height={5} rx={2.5} fill="#dcc4ff" opacity={0.9} stroke="none" />
              <rect x={46.5} y={15} width={27} height={5.5} fill="#5a36b0" stroke="none" />
              <path d="M63 16.2a2.8 2.8 0 1 0 1.8 4.9a2.3 2.3 0 1 1 -1.8 -4.9z" fill="#ff9ec0" stroke="none" />
              {/* 帽檐 */}
              <rect x={36} y={19} width={48} height={7} rx={3.5} fill={`url(#${uid}-hat)`} stroke={ink} strokeWidth={2.6} />
            </g>
            <Seasonal season={season} x={84} y={10} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={40}
              eyeDX={6.8}
              eyeR={5.4}
              mouthY={49}
              mouthW={10}
              pupil="round"
              ink={ink}
              mouthBase="w"
              cheek="#ffc4e2"
            />
          </g>
        </g>

        {/* 环绕雾气 */}
        <g className="pt-fx" stroke="none">
          <ellipse cx={28} cy={100} rx={11} ry={4} fill="#d9c6ff" opacity={0.5} />
          <ellipse cx={90} cy={102} rx={10} ry={3.6} fill="#d9c6ff" opacity={0.45} />
          <path d="M22 96q7 -4 14 0" fill="none" stroke="#c9aef5" strokeWidth={1.6} opacity={0.6} strokeLinecap="round" />
          <path d="M84 98q7 -4 14 0" fill="none" stroke="#c9aef5" strokeWidth={1.6} opacity={0.6} strokeLinecap="round" />
          <circle cx={16} cy={60} r={2} fill="#e6d6ff" opacity={0.7} />
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 34l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 44l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M112 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
