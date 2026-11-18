import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 时之齿轮·枢（hidden · 成熟期）：凝成金色罗盘——
 * 罗盘面刻度 + 中央指针发光（星光闪点），外双齿轮环咬合。
 */
export default function HiddenStage2({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#4a3208";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd66e" />
          <stop offset="1" stopColor="#c8932a" />
        </linearGradient>
        <radialGradient id={`${uid}-glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff7d1" stopOpacity={0.9} />
          <stop offset="1" stopColor="#fff7d1" stopOpacity={0} />
        </radialGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={106} rx={30} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        <g className="pt-fx" fill="#ffd66e" opacity={0.8} stroke="none">
          <circle cx={14} cy={36} r={2} />
          <circle cx={106} cy={30} r={2.4} />
          <circle cx={104} cy={78} r={1.7} />
          <circle cx={16} cy={80} r={1.5} />
          <path d="M22 50l0.8 1.8 1.8 0.8-1.8 0.8-0.8 1.8-0.8-1.8-1.8-0.8 1.8-0.8z" fill="#fff3d1" opacity={0.9} />
        </g>

        <g className="pt-body">
          {/* 外双齿轮环（成熟期咬合） */}
          <g className="pt-tail">
            <g fill="#d8a93a" stroke={ink} strokeWidth={1.1}>
              {Array.from({ length: 16 }, (_, i) => (
                <rect key={i} x={58.4} y={21} width={3.2} height={5.5} rx={1.2} transform={`rotate(${i * 22.5} 60 62)`} />
              ))}
            </g>
            <circle cx={60} cy={62} r={36} fill="none" stroke="#d8a93a" strokeWidth={3.5} />
            <circle cx={60} cy={62} r={29} fill="none" stroke="#ffd66e" strokeWidth={2.5} strokeDasharray="6 5" opacity={0.9} />
          </g>

          {/* 顶环吊钮 */}
          <circle cx={60} cy={17} r={4} fill="none" stroke="#c8932a" strokeWidth={2.6} />
          <rect x={57.8} y={20} width={4.4} height={12} rx={1.5} fill="#c8932a" stroke={ink} strokeWidth={1.8} />

          {/* 罗盘外圈 + 盘面 */}
          <circle cx={60} cy={62} r={31} fill={`url(#${uid}-metal)`} stroke={ink} strokeWidth={3.2} />
          <circle cx={60} cy={62} r={25} fill="#fff6df" stroke={ink} strokeWidth={2.4} />
          {/* 刻度 */}
          <g stroke="#c8932a" strokeWidth={1.8} strokeLinecap="round">
            {Array.from({ length: 12 }, (_, i) => (
              <line key={i} x1={60} y1={39} x2={60} y2={43.5} transform={`rotate(${i * 30} 60 62)`} />
            ))}
          </g>
          {/* 方位菱标 */}
          <g fill="#c8932a" stroke="none">
            {Array.from({ length: 4 }, (_, i) => (
              <path key={i} d="M60 45.5l2.5 3 -2.5 3 -2.5 -3z" transform={`rotate(${i * 90} 60 62)`} />
            ))}
          </g>

          {/* 中央发光指针（星光闪点） */}
          <circle cx={60} cy={62} r={10} fill={`url(#${uid}-glow)`} />
          <g transform="rotate(30 60 62)">
            <path d="M60 42l4.5 20 -9 0z" fill="#ffd66e" stroke={ink} strokeWidth={1.6} strokeLinejoin="round" />
            <path d="M60 82l4.5 -20 -9 0z" fill="#c8932a" stroke={ink} strokeWidth={1.6} strokeLinejoin="round" />
          </g>
          <circle cx={60} cy={62} r={7.5} fill="none" stroke="#ffd66e" strokeWidth={1.4} opacity={0.65} />
          <circle cx={60} cy={62} r={4.2} fill="#ffd66e" stroke={ink} strokeWidth={2} />
          <g fill="#fff" stroke="none">
            <path d="M73 47.5l0.6 1.4 1.4 0.6-1.4 0.6-0.6 1.4-0.6-1.4-1.4-0.6 1.4-0.6z" opacity={0.9} />
            <path d="M47 71.5l0.5 1.1 1.1 0.5-1.1 0.5-0.5 1.1-0.5-1.1-1.1-0.5 1.1-0.5z" fill="#ffd66e" opacity={0.85} />
          </g>

          {/* 脸在盘面中央 */}
          <g className="pt-head">
            <Seasonal season={season} x={92} y={34} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={59}
              eyeDX={9}
              eyeR={5.4}
              mouthY={70}
              mouthW={11}
              pupil="ring"
              ink={ink}
              mouthBase="smile"
              cheek="#ffce7a"
              freckles
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M12 24l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M108 28l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M108 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
