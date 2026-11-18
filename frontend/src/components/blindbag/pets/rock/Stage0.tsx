import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 石板（rock · 幼崽期）：土系 · 器物型。
 * 一块立起来的圆角小石碑，脸直接画在板面上（脸身一体），脚下两撮苔藓。
 * 细节锐化：顶部棱边高光、凿痕、金砂微点、裂纹提亮。
 */
export default function RockStage0({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#4a3820";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-slab`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d3b283" />
          <stop offset="1" stopColor="#9c7a4a" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={106} rx={27} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 浮尘 + 金砂闪点 */}
        <g className="pt-fx" fill="#cbb489" opacity={0.7} stroke="none">
          <circle cx={16} cy={40} r={2} />
          <circle cx={103} cy={48} r={2.4} />
          <circle cx={99} cy={26} r={1.5} />
          <circle cx={20} cy={72} r={1.4} />
          <path d="M24 30l0.7 1.6 1.6 0.7-1.6 0.7-0.7 1.6-0.7-1.6-1.6-0.7 1.6-0.7z" fill="#ffd968" opacity={0.9} />
        </g>

        <g className="pt-body">
          {/* 石板本体：脸身一体的小碑 */}
          <path
            d="M40 30Q40 22 48 22L72 22Q80 22 80 30L85 92Q86 102 76 102L44 102Q34 102 35 92Z"
            fill={`url(#${uid}-slab)`}
            stroke={ink}
            strokeWidth={3.1}
            strokeLinejoin="round"
          />
          {/* 顶部棱边高光（凿石锐化） */}
          <path d="M43 27q8 -4 22 -3.5" fill="none" stroke="#ecd6ae" strokeWidth={2} strokeLinecap="round" opacity={0.9} />
          {/* 抛光板面（脸的底衬） */}
          <rect x={43} y={34} width={34} height={58} rx={7} fill="#f3e8d2" opacity={0.55} stroke="none" />
          {/* 顶部高光 */}
          <ellipse cx={60} cy={29} rx={17} ry={3.4} fill="#ecd6ae" opacity={0.8} stroke="none" />
          {/* 石纹斑点 + 小裂纹（提亮芯） */}
          <g fill={ink} opacity={0.35} stroke="none">
            <circle cx={39} cy={60} r={1.4} />
            <circle cx={81} cy={52} r={1.6} />
            <circle cx={44} cy={86} r={1.3} />
          </g>
          <path d="M37 66q3 2 2 5" fill="none" stroke={ink} strokeWidth={1.5} opacity={0.45} strokeLinecap="round" />
          <path d="M37.4 66.8q2 1.5 1.4 3.4" fill="none" stroke="#f2c14e" strokeWidth={0.9} opacity={0.8} strokeLinecap="round" />
          {/* 凿痕两道 */}
          <path d="M71 88l4 -2M69 91l4.5 -2" stroke={ink} strokeWidth={1.3} opacity={0.4} strokeLinecap="round" fill="none" />
          {/* 脚下苔藓两点 */}
          <ellipse cx={37} cy={100} rx={7} ry={3.8} fill="#8bc34a" stroke="#5e8c2e" strokeWidth={1.6} />
          <ellipse cx={83} cy={99} rx={5.5} ry={3.4} fill="#8bc34a" stroke="#5e8c2e" strokeWidth={1.6} />
          <circle cx={45} cy={97} r={1.6} fill="#6f9d38" stroke="none" />
          <circle cx={78} cy={96} r={1.3} fill="#6f9d38" stroke="none" />

          <g className="pt-head">
            <Seasonal season={season} x={78} y={20} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={60}
              eyeDX={9.5}
              eyeR={6.8}
              mouthY={74}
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
          <path d="M14 30l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M105 24l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M106 92l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
