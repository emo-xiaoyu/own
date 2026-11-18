import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 石板兽（rock · 成长期）：石板长厚长大，顶部叠了一块小圆石（苔藓冠），
 * 侧面苔藓蔓延成片，脚下伸出石墩短脚。
 * 细节锐化：叠石棱光、石墩侧影、苔藓茸点、金砂闪点。
 */
export default function RockStage1({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#4a3820";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-slab`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d3b283" />
          <stop offset="1" stopColor="#9c7a4a" />
        </linearGradient>
        <linearGradient id={`${uid}-rock2`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9ad7e" />
          <stop offset="1" stopColor="#8a6a3e" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={107} rx={31} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        <g className="pt-fx" fill="#cbb489" opacity={0.7} stroke="none">
          <circle cx={14} cy={36} r={2.2} />
          <circle cx={106} cy={44} r={2.6} />
          <circle cx={101} cy={22} r={1.7} />
          <circle cx={18} cy={78} r={1.5} />
          <path d="M22 56l0.7 1.6 1.6 0.7-1.6 0.7-0.7 1.6-0.7-1.6-1.6-0.7 1.6-0.7z" fill="#ffd968" opacity={0.9} />
        </g>

        <g className="pt-body">
          {/* 石墩短脚（侧影锐化） */}
          <g className="pt-limb-l">
            <rect x={33} y={98} width={16} height={9} rx={4.5} fill="#9c7a4a" stroke={ink} strokeWidth={2.6} />
            <path d="M36 101v4" stroke={ink} strokeWidth={1.4} opacity={0.4} strokeLinecap="round" fill="none" />
          </g>
          <g className="pt-limb-r">
            <rect x={71} y={98} width={16} height={9} rx={4.5} fill="#9c7a4a" stroke={ink} strokeWidth={2.6} />
            <path d="M84 101v4" stroke={ink} strokeWidth={1.4} opacity={0.4} strokeLinecap="round" fill="none" />
          </g>

          {/* 长厚变大的石板 */}
          <path
            d="M34 34Q34 24 44 24L76 24Q86 24 86 34L92 92Q93 102 82 102L38 102Q27 102 28 92Z"
            fill={`url(#${uid}-slab)`}
            stroke={ink}
            strokeWidth={3.2}
            strokeLinejoin="round"
          />
          {/* 顶部棱边高光 */}
          <path d="M39 28.5q9 -4.5 25 -4" fill="none" stroke="#ecd6ae" strokeWidth={2} strokeLinecap="round" opacity={0.9} />
          {/* 顶部叠石（苔藓冠 + 棱光） */}
          <rect x={49} y={10} width={32} height={17} rx={8.5} fill={`url(#${uid}-rock2)`} stroke={ink} strokeWidth={2.7} />
          <path d="M53 13.5q9 -3.5 20 -2" fill="none" stroke="#e2cba2" strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />
          <path d="M55 15q6 -2 12 0" fill="none" stroke={ink} strokeWidth={1.4} opacity={0.45} strokeLinecap="round" />
          {/* 抛光板面 */}
          <rect x={40} y={38} width={40} height={56} rx={8} fill="#f3e8d2" opacity={0.5} stroke="none" />
          <ellipse cx={60} cy={31} rx={19} ry={4} fill="#ecd6ae" opacity={0.8} stroke="none" />
          {/* 石纹 + 裂纹（金芯提亮） */}
          <g fill={ink} opacity={0.35} stroke="none">
            <circle cx={38} cy={54} r={1.6} />
            <circle cx={84} cy={50} r={1.4} />
            <circle cx={88} cy={88} r={1.8} />
          </g>
          <path d="M29 76q4 2 3 6" fill="none" stroke={ink} strokeWidth={1.5} opacity={0.45} strokeLinecap="round" />
          <path d="M29.6 76.8q2.6 1.6 2 4.2" fill="none" stroke="#f2c14e" strokeWidth={0.9} opacity={0.8} strokeLinecap="round" />
          <path d="M91 60q-3 2 -2 5" fill="none" stroke={ink} strokeWidth={1.5} opacity={0.45} strokeLinecap="round" />
          {/* 侧面蔓延的苔藓 */}
          <ellipse cx={31} cy={88} rx={6.5} ry={4} fill="#8bc34a" stroke="#5e8c2e" strokeWidth={1.6} />
          <ellipse cx={89} cy={78} rx={6} ry={4} fill="#8bc34a" stroke="#5e8c2e" strokeWidth={1.6} />
          <ellipse cx={58} cy={11} rx={4.5} ry={2.4} fill="#8bc34a" stroke="#5e8c2e" strokeWidth={1.4} />
          <g fill="#6f9d38" stroke="none">
            <circle cx={36} cy={62} r={1.5} />
            <circle cx={85} cy={66} r={1.5} />
            <circle cx={40} cy={105} r={1.4} />
            <circle cx={78} cy={105} r={1.3} />
          </g>

          <g className="pt-head">
            <Seasonal season={season} x={86} y={12} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={62}
              eyeDX={10.5}
              eyeR={7.4}
              mouthY={77}
              mouthW={14}
              pupil="round"
              ink={ink}
              mouthBase="smile"
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M12 26l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M108 28l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M108 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
