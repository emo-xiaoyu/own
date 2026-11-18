import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 齿轮王（gear · 成熟期）：背后三齿轮联动背饰加大（联动连杆咬合），
 * 胸口黄色能量核心发光（两道电弧缠绕），两侧加挂装甲板，圈身带战损划痕。
 */
export default function GearStage2({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#26344a";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-gear`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8bcd4" />
          <stop offset="1" stopColor="#5e7894" />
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

      <PetShadow cx={60} cy={110} rx={34} ry={6} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        <g className="pt-fx" stroke="none">
          <circle cx={16} cy={40} r={1.8} fill="#ffd93d" opacity={0.8} />
          <circle cx={108} cy={68} r={1.6} fill="#ffd93d" opacity={0.8} />
          <circle cx={102} cy={24} r={1.4} fill="#e8eef5" opacity={0.8} />
          <circle cx={14} cy={76} r={1.4} fill="#e8eef5" opacity={0.7} />
        </g>

        <g className="pt-body">
          {/* 背饰：三齿轮联动（加大 + 连杆咬合） */}
          <g>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <g key={a} transform={`rotate(${a} 30 30)`}>
                <rect x={26.6} y={12.5} width={6.8} height={9} rx={2} fill="#6f8aa6" stroke={ink} strokeWidth={2.2} />
                <path d="M27.8 15h4.4" stroke="#d9e4ef" strokeWidth={1.3} strokeLinecap="round" opacity={0.95} fill="none" />
              </g>
            ))}
            <circle cx={30} cy={30} r={14} fill="#7e93ac" stroke={ink} strokeWidth={2.6} />
            <circle cx={30} cy={30} r={3.4} fill="#5e7894" stroke={ink} strokeWidth={1.8} />
          </g>
          <g>
            {[0, 51.4, 102.9, 154.3, 205.7, 257.1, 308.6].map((a) => (
              <g key={a} transform={`rotate(${a} 88 26)`}>
                <rect x={84.9} y={10.5} width={6.2} height={8} rx={1.8} fill="#6f8aa6" stroke={ink} strokeWidth={2.1} />
                <path d="M86 13h4" stroke="#d9e4ef" strokeWidth={1.2} strokeLinecap="round" opacity={0.95} fill="none" />
              </g>
            ))}
            <circle cx={88} cy={26} r={12} fill="#7e93ac" stroke={ink} strokeWidth={2.4} />
            <circle cx={88} cy={26} r={3} fill="#5e7894" stroke={ink} strokeWidth={1.7} />
          </g>
          <g>
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <g key={a} transform={`rotate(${a} 104 48)`}>
                <rect x={101.2} y={34.5} width={5.6} height={7.4} rx={1.6} fill="#6f8aa6" stroke={ink} strokeWidth={2} />
                <path d="M102.2 36.4h3.6" stroke="#d9e4ef" strokeWidth={1.1} strokeLinecap="round" opacity={0.95} fill="none" />
              </g>
            ))}
            <circle cx={104} cy={48} r={10} fill="#7e93ac" stroke={ink} strokeWidth={2.3} />
            <circle cx={104} cy={48} r={2.6} fill="#5e7894" stroke={ink} strokeWidth={1.6} />
          </g>
          {/* 联动连杆 */}
          <g fill="none" stroke="#4a5f7c" strokeWidth={1.8} strokeLinecap="round" opacity={0.75} strokeDasharray="3.5 3">
            <path d="M43.5 23.5Q60 14.5 76.5 19.5" />
            <path d="M98.5 34.5Q103.5 40 104.5 44.5" />
          </g>

          {/* 支脚 */}
          <g className="pt-limb-l">
            <rect x={26} y={94} width={18} height={10} rx={4.5} fill="#5e7894" stroke={ink} strokeWidth={2.6} />
            <path d="M31 99h7" stroke={ink} strokeWidth={1.4} opacity={0.5} strokeLinecap="round" fill="none" />
          </g>
          <g className="pt-limb-r">
            <rect x={76} y={94} width={18} height={10} rx={4.5} fill="#5e7894" stroke={ink} strokeWidth={2.6} />
            <path d="M81 99h7" stroke={ink} strokeWidth={1.4} opacity={0.5} strokeLinecap="round" fill="none" />
          </g>

          {/* 主齿轮身（更大，齿尖亮边） */}
          <g>
            {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((a) => (
              <g key={a} transform={`rotate(${a} 60 62)`}>
                <rect x={54.5} y={14} width={11} height={12} rx={2.5} fill="#5e7894" stroke={ink} strokeWidth={2.5} />
                <path d="M56.6 16.6h6.8" stroke="#d9e4ef" strokeWidth={1.5} strokeLinecap="round" opacity={0.95} fill="none" />
              </g>
            ))}
          </g>
          <circle cx={60} cy={62} r={35} fill={`url(#${uid}-gear)`} stroke={ink} strokeWidth={3.2} />
          <path d="M34 48a30 30 0 0 1 14 -15" fill="none" stroke="#d9e4ef" strokeWidth={2.3} strokeLinecap="round" opacity={0.85} />

          {/* 两侧装甲板 */}
          <g transform="rotate(10 26 64)">
            <rect x={20} y={50} width={13} height={28} rx={5} fill="#7e93ac" stroke={ink} strokeWidth={2.5} />
            <circle cx={26.5} cy={56} r={1.4} fill="#4a5f7c" stroke="none" />
            <circle cx={26.5} cy={72} r={1.4} fill="#4a5f7c" stroke="none" />
          </g>
          <g transform="rotate(-10 94 64)">
            <rect x={87} y={50} width={13} height={28} rx={5} fill="#7e93ac" stroke={ink} strokeWidth={2.5} />
            <circle cx={93.5} cy={56} r={1.4} fill="#4a5f7c" stroke="none" />
            <circle cx={93.5} cy={72} r={1.4} fill="#4a5f7c" stroke="none" />
          </g>
          {/* 战损划痕 */}
          <g stroke={ink} strokeWidth={1.8} strokeLinecap="round" opacity={0.6}>
            <path d="M38 44l5 3" />
            <path d="M84 40l-5 3" />
          </g>

          <g className="pt-head">
            <circle cx={60} cy={58.5} r={21} fill="#e8eef5" stroke={ink} strokeWidth={2.5} />
            <path d="M46 45a19 19 0 0 1 9.5 -7.5" fill="none" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" opacity={0.8} />
            <Seasonal season={season} x={98} y={76} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={55}
              eyeDX={0}
              eyeR={8.4}
              mouthY={69}
              mouthW={12}
              pupil="round"
              ink={ink}
              mouthBase="smile"
            />
          </g>

          {/* 胸口能量核心（电弧两道缠绕） */}
          <circle cx={60} cy={92} r={11} fill="none" stroke="#ffd93d" strokeWidth={2} strokeDasharray="3 4" opacity={0.55} />
          <circle cx={60} cy={92} r={8} fill={`url(#${uid}-core)`} stroke={ink} strokeWidth={2.6} />
          <circle cx={57} cy={89} r={1.8} fill="#fff" opacity={0.95} stroke="none" />
          <g className="pt-fx" fill="none" strokeLinecap="round">
            <path d="M45 84l4 1.8-1.6 3 4 1.8" stroke="#ffd93d" strokeWidth={1.8} />
            <path d="M75 88l-4 1.8 1.6 3 -4 1.8" stroke="#ffd93d" strokeWidth={1.8} />
            <path d="M45.8 84.8l2.4 1.1" stroke="#fff" strokeWidth={0.9} />
            <path d="M74.2 88.8l-2.4 1.1" stroke="#fff" strokeWidth={0.9} />
          </g>
          <g stroke="#ffd93d" strokeWidth={1.6} strokeLinecap="round" opacity={0.9}>
            <path d="M60 79.5v2.5" />
            <path d="M71.5 92h2.5" />
            <path d="M46 92h2.5" />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 24l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 26l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M110 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
