import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 桌仔（odd · 幼崽期）：梦系 · 器物型。
 * 一张小方桌，桌面即脸（眼嘴画在桌面上），四条小短腿。
 */
export default function OddStage0({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#341a5e";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-top`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c2a1ff" />
          <stop offset="1" stopColor="#8a5ce8" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={104} rx={30} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 梦境微光 */}
        <g className="pt-fx" fill="#e6d6ff" opacity={0.8} stroke="none">
          <circle cx={16} cy={44} r={1.8} />
          <circle cx={104} cy={40} r={2.2} />
          <circle cx={100} cy={66} r={1.5} />
          <circle cx={18} cy={74} r={1.4} />
        </g>
        <g className="pt-fx" fill="#fff" opacity={0.9} stroke="none">
          <path d="M20 26l1 2.4 2.4 1 -2.4 1 -1 2.4 -1 -2.4 -2.4 -1 2.4 -1z" />
        </g>

        <g className="pt-body">
          {/* 后腿（一对，短一点制造纵深） */}
          <g className="pt-limb-l">
            <rect x={47} y={64} width={6.5} height={34} rx={3} fill="#6a3fc0" stroke={ink} strokeWidth={2.2} />
          </g>
          <g className="pt-limb-r">
            <rect x={66.5} y={64} width={6.5} height={34} rx={3} fill="#6a3fc0" stroke={ink} strokeWidth={2.2} />
          </g>
          {/* 前腿（一对） */}
          <g className="pt-limb-l">
            <rect x={34} y={64} width={7.5} height={38} rx={3.5} fill="#9a6ff0" stroke={ink} strokeWidth={2.5} />
          </g>
          <g className="pt-limb-r">
            <rect x={78.5} y={64} width={7.5} height={38} rx={3.5} fill="#9a6ff0" stroke={ink} strokeWidth={2.5} />
          </g>

          {/* 桌沿围板 */}
          <rect x={32} y={56} width={56} height={9} rx={2} fill="#8a5ce8" stroke={ink} strokeWidth={2.4} />

          {/* 桌面即头：脸画在桌面上 */}
          <g className="pt-head">
            <rect x={26} y={30} width={68} height={26} rx={9} fill={`url(#${uid}-top)`} stroke={ink} strokeWidth={3} />
            {/* 桌面顶沿 */}
            <rect x={30} y={33} width={60} height={7} rx={3.5} fill="#dcc4ff" opacity={0.85} stroke="none" />
            <Seasonal season={season} x={90} y={26} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={46}
              eyeDX={10}
              eyeR={6.4}
              mouthY={51}
              mouthW={12}
              pupil="round"
              ink={ink}
              mouthBase="w"
              cheek="#ffc4e2"
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M12 28l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M106 24l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M106 94l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
