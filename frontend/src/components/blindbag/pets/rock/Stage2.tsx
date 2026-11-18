import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 石板王（rock · 成熟期）：多块岩石堆叠成坐姿石巨人，
 * 岩缝间透出金色裂纹（裂纹双层提亮 + 岩块棱光），苔藓成片，边角带战损缺口。
 */
export default function RockStage2({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#4a3820";
  const crack = "M46 51l3 4 4 -3 3 4";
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

      <PetShadow cx={60} cy={108} rx={40} ry={6} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 金屑光点与浮尘 */}
        <g className="pt-fx" stroke="none">
          <circle cx={14} cy={40} r={1.8} fill="#ffd968" opacity={0.85} />
          <circle cx={106} cy={44} r={1.5} fill="#ffd968" opacity={0.8} />
          <circle cx={12} cy={66} r={1.6} fill="#cbb489" opacity={0.7} />
          <circle cx={108} cy={70} r={1.5} fill="#cbb489" opacity={0.7} />
          <path d="M20 28l0.8 1.8 1.8 0.8-1.8 0.8-0.8 1.8-0.8-1.8-1.8-0.8 1.8-0.8z" fill="#ffd968" opacity={0.9} />
        </g>

        <g className="pt-body">
          {/* 左右岩臂（搁地石拳，棱光锐化） */}
          <g className="pt-limb-l">
            <ellipse cx={23} cy={86} rx={10.5} ry={14} fill={`url(#${uid}-rock2)`} stroke={ink} strokeWidth={2.9} transform="rotate(12 23 86)" />
            <path d="M17 78q-3 4 -3.5 8" fill="none" stroke="#e2cba2" strokeWidth={1.7} strokeLinecap="round" opacity={0.85} />
            <path d="M17 92q4 3 9 2" fill="none" stroke={ink} strokeWidth={1.6} opacity={0.5} strokeLinecap="round" />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={97} cy={86} rx={10.5} ry={14} fill={`url(#${uid}-rock2)`} stroke={ink} strokeWidth={2.9} transform="rotate(-12 97 86)" />
            <path d="M103 78q3 4 3.5 8" fill="none" stroke="#e2cba2" strokeWidth={1.7} strokeLinecap="round" opacity={0.85} />
            <path d="M103 92q-4 3 -9 2" fill="none" stroke={ink} strokeWidth={1.6} opacity={0.5} strokeLinecap="round" />
          </g>

          {/* 躯干岩（棱光） */}
          <path
            d="M32 76Q30 54 46 50L74 50Q90 54 88 76Z"
            fill={`url(#${uid}-rock2)`}
            stroke={ink}
            strokeWidth={3.1}
            strokeLinejoin="round"
          />
          <path d="M40 54q10 -4.5 26 -3" fill="none" stroke="#e2cba2" strokeWidth={1.8} strokeLinecap="round" opacity={0.8} />
          {/* 坐姿底盘岩 */}
          <path
            d="M22 96Q18 78 34 74L86 74Q102 78 98 96Q97 104 88 104L32 104Q23 104 22 96Z"
            fill={`url(#${uid}-slab)`}
            stroke={ink}
            strokeWidth={3.2}
            strokeLinejoin="round"
          />
          <path d="M30 78q14 -4.5 30 -3.5" fill="none" stroke="#ecd6ae" strokeWidth={1.7} strokeLinecap="round" opacity={0.7} />
          {/* 底盘战损缺口 */}
          <path d="M93 88l5 -2 -1 6z" fill="#7a5c34" stroke={ink} strokeWidth={1.6} strokeLinejoin="round" />

          {/* 头部石板（幼年石板的比例，身份锚点） */}
          <path
            d="M44 24Q44 16 51 16L69 16Q76 16 76 24L76 52L44 52Z"
            fill={`url(#${uid}-slab)`}
            stroke={ink}
            strokeWidth={3.1}
            strokeLinejoin="round"
          />
          <rect x={48} y={22} width={24} height={26} rx={5} fill="#f3e8d2" opacity={0.55} stroke="none" />
          <path d="M48 18.5q7 -2.5 14 -2" fill="none" stroke="#ecd6ae" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />
          {/* 头板战损擦痕 */}
          <g stroke={ink} strokeWidth={1.8} strokeLinecap="round" opacity={0.7}>
            <path d="M70 20l4 -3" />
            <path d="M72 24l4.5 -3" />
          </g>

          {/* 岩缝金色裂纹（三层提亮） */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <g stroke="#f2c14e" strokeWidth={4.4} opacity={0.35}>
              <path d={crack} />
              <path d="M36 76l4 -3 3 4 4 -3" />
              <path d="M84 76l-4 -3 -3 4 -4 -3" />
              <path d="M33 62l4 3" />
              <path d="M87 60l-4 3" />
            </g>
            <g stroke="#ffd968" strokeWidth={1.9} opacity={0.95}>
              <path d={crack} />
              <path d="M36 76l4 -3 3 4 4 -3" />
              <path d="M84 76l-4 -3 -3 4 -4 -3" />
              <path d="M33 62l4 3" />
              <path d="M87 60l-4 3" />
            </g>
            <g stroke="#fff3d1" strokeWidth={0.8} opacity={0.95}>
              <path d={crack} />
              <path d="M36 76l4 -3 3 4 4 -3" />
              <path d="M84 76l-4 -3 -3 4 -4 -3" />
            </g>
          </g>

          {/* 成片苔藓 */}
          <ellipse cx={30} cy={92} rx={7} ry={3.6} fill="#8bc34a" stroke="#5e8c2e" strokeWidth={1.6} />
          <ellipse cx={92} cy={94} rx={6} ry={3.2} fill="#8bc34a" stroke="#5e8c2e" strokeWidth={1.6} />
          <ellipse cx={42} cy={66} rx={5.5} ry={3} fill="#8bc34a" stroke="#5e8c2e" strokeWidth={1.5} />
          <ellipse cx={52} cy={16} rx={5} ry={2.4} fill="#8bc34a" stroke="#5e8c2e" strokeWidth={1.4} />
          <g fill="#6f9d38" stroke="none">
            <circle cx={48} cy={90} r={1.5} />
            <circle cx={84} cy={88} r={1.4} />
          </g>

          <g className="pt-head">
            <Seasonal season={season} x={90} y={18} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={31}
              eyeDX={9.5}
              eyeR={6.6}
              mouthY={43}
              mouthW={12}
              pupil="round"
              ink={ink}
              mouthBase="smile"
            />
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
