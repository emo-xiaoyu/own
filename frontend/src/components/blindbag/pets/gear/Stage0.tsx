import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 齿轮（gear · 幼崽期）：机械系 · 器物型。
 * 一个大齿轮圈身，中央独眼脸，下有两只小支脚。
 * 细节锐化：齿尖亮边、圈身高光弧、铆钉星光、支脚横纹。
 */
export default function GearStage0({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#26344a";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-gear`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8bcd4" />
          <stop offset="1" stopColor="#5e7894" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={104} rx={26} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 电火花 */}
        <g className="pt-fx" fill="#ffd93d" opacity={0.85} stroke="none">
          <circle cx={14} cy={44} r={1.8} />
          <circle cx={106} cy={52} r={2} />
          <circle cx={102} cy={28} r={1.4} />
          <circle cx={16} cy={78} r={1.4} />
          <path d="M20 64l0.7 1.6 1.6 0.7-1.6 0.7-0.7 1.6-0.7-1.6-1.6-0.7 1.6-0.7z" opacity={0.9} />
        </g>

        <g className="pt-body">
          {/* 小支脚 */}
          <g className="pt-limb-l">
            <rect x={37} y={92} width={17} height={9} rx={4} fill="#5e7894" stroke={ink} strokeWidth={2.6} />
            <path d="M42 96.5h6M41 94.5h4" stroke={ink} strokeWidth={1.4} opacity={0.5} strokeLinecap="round" fill="none" />
          </g>
          <g className="pt-limb-r">
            <rect x={66} y={92} width={17} height={9} rx={4} fill="#5e7894" stroke={ink} strokeWidth={2.6} />
            <path d="M71 96.5h6M75 94.5h4" stroke={ink} strokeWidth={1.4} opacity={0.5} strokeLinecap="round" fill="none" />
          </g>

          {/* 齿圈身（齿尖亮边） */}
          <g>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <g key={a} transform={`rotate(${a} 60 62)`}>
                <rect x={55} y={24} width={10} height={12} rx={2.5} fill="#5e7894" stroke={ink} strokeWidth={2.4} />
                <path d="M57 26.6h6" stroke="#d9e4ef" strokeWidth={1.5} strokeLinecap="round" opacity={0.95} fill="none" />
              </g>
            ))}
          </g>
          <circle cx={60} cy={62} r={29} fill={`url(#${uid}-gear)`} stroke={ink} strokeWidth={3} />
          {/* 圈身高光弧 */}
          <path d="M37 50a26 26 0 0 1 13 -13" fill="none" stroke="#d9e4ef" strokeWidth={2.2} strokeLinecap="round" opacity={0.85} />
          {/* 圈身铆钉（星光点） */}
          <g fill="#7e93ac" stroke={ink} strokeWidth={1.6}>
            <circle cx={35.5} cy={62} r={1.8} />
            <circle cx={84.5} cy={62} r={1.8} />
            <circle cx={60} cy={37.5} r={1.8} />
            <circle cx={60} cy={86.5} r={1.8} />
          </g>
          <g fill="#e6eef6" stroke="none">
            <circle cx={35} cy={61.4} r={0.6} />
            <circle cx={84} cy={61.4} r={0.6} />
            <circle cx={59.5} cy={36.9} r={0.6} />
            <circle cx={59.5} cy={85.9} r={0.6} />
          </g>

          <g className="pt-head">
            {/* 中央脸盘 */}
            <circle cx={60} cy={62} r={20} fill="#e8eef5" stroke={ink} strokeWidth={2.4} />
            <path d="M47 50a17 17 0 0 1 9 -6.5" fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.8} />
            <Seasonal season={season} x={89} y={42} />
            {/* 独眼脸：双眼同位叠成一只圆眼 */}
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={59}
              eyeDX={0}
              eyeR={7.8}
              mouthY={73}
              mouthW={11}
              pupil="round"
              ink={ink}
              mouthBase="smile"
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M12 30l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M107 24l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M107 92l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
