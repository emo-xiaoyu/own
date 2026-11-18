import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 时之齿轮·摆（hidden · 成长期）：金沙漏长大并加上钟摆，
 * 外圈齿轮环开始咬合。金沙流动纹加闪点，摆锤带星光。
 */
export default function HiddenStage1({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#4a3208";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd66e" />
          <stop offset="1" stopColor="#c8932a" />
        </linearGradient>
        <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff8e6" />
          <stop offset="1" stopColor="#ffe9a8" />
        </linearGradient>
        <radialGradient id={`${uid}-bob`} cx="0.35" cy="0.3" r="1">
          <stop offset="0" stopColor="#fff3d1" />
          <stop offset="1" stopColor="#e0b23a" />
        </radialGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={109} rx={26} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        <g className="pt-fx" fill="#ffd66e" opacity={0.8} stroke="none">
          <circle cx={16} cy={40} r={2} />
          <circle cx={103} cy={32} r={2.4} />
          <circle cx={98} cy={64} r={1.6} />
          <circle cx={20} cy={74} r={1.5} />
          <path d="M24 54l0.7 1.6 1.6 0.7-1.6 0.7-0.7 1.6-0.7-1.6-1.6-0.7 1.6-0.7z" fill="#fff3d1" opacity={0.9} />
        </g>

        <g className="pt-body">
          {/* 外圈齿轮环（成长期新部件，咬合） */}
          <g className="pt-tail">
            <g fill="#d8a93a" stroke={ink} strokeWidth={1.2}>
              {Array.from({ length: 12 }, (_, i) => (
                <rect key={i} x={58} y={25} width={4} height={6.5} rx={1.5} transform={`rotate(${i * 30} 60 57)`} />
              ))}
            </g>
            <circle cx={60} cy={57} r={28} fill="none" stroke="#d8a93a" strokeWidth={4} />
            <circle cx={60} cy={57} r={22} fill="none" stroke="#ffd66e" strokeWidth={1.5} strokeDasharray="4 5" opacity={0.8} />
          </g>

          {/* 支架双腿 */}
          <path d="M46 96l-7 9" fill="none" stroke="#a87a1e" strokeWidth={3.5} strokeLinecap="round" />
          <path d="M74 96l7 9" fill="none" stroke="#a87a1e" strokeWidth={3.5} strokeLinecap="round" />
          <ellipse cx={39} cy={105.5} rx={3} ry={2.2} fill="#a87a1e" stroke="none" />
          <ellipse cx={81} cy={105.5} rx={3} ry={2.2} fill="#a87a1e" stroke="none" />

          {/* 顶钮 + 上下金帽 */}
          <circle cx={60} cy={16} r={3.2} fill="#c8932a" stroke={ink} strokeWidth={2} />
          <rect x={40} y={20} width={40} height={6.5} rx={3} fill={`url(#${uid}-metal)`} stroke={ink} strokeWidth={2.5} />
          <rect x={40} y={90} width={40} height={6.5} rx={3} fill={`url(#${uid}-metal)`} stroke={ink} strokeWidth={2.5} />

          {/* 两圆腔玻璃腔体（更大） */}
          <circle cx={60} cy={41} r={17} fill={`url(#${uid}-glass)`} stroke={ink} strokeWidth={2.8} />
          <circle cx={60} cy={73} r={17} fill={`url(#${uid}-glass)`} stroke={ink} strokeWidth={2.8} />
          <rect x={53} y={55.5} width={14} height={6} rx={2.5} fill="#c8932a" stroke={ink} strokeWidth={2} />

          {/* 金沙：余沙 + 流沙（闪点） + 沙堆 */}
          <path d="M55.5 56q4.5 4 9 0q-1.2 4 -4.5 4t-4.5 -4z" fill="#ffd66e" stroke="#c8932a" strokeWidth={1.2} />
          <path d="M60 56v14" fill="none" stroke="#ffd66e" strokeWidth={2.2} strokeDasharray="2.2 2.4" strokeLinecap="round" />
          <path d="M45.5 71.5a14.5 14.5 0 0 0 29 0z" fill="#ffd66e" stroke="#c8932a" strokeWidth={1.5} />
          <path d="M54 71.5q6 -4.5 12 0z" fill="#ffe58a" stroke="none" />
          <circle cx={66} cy={78} r={1.3} fill="#fff3d1" stroke="none" />
          <circle cx={54} cy={80} r={1.1} fill="#fff3d1" stroke="none" />
          {/* 金沙闪点 */}
          <g fill="#fff" stroke="none">
            <path d="M64.5 59.5l0.6 1.4 1.4 0.6-1.4 0.6-0.6 1.4-0.6-1.4-1.4-0.6 1.4-0.6z" opacity={0.95} />
            <path d="M55.5 64.5l0.5 1.1 1.1 0.5-1.1 0.5-0.5 1.1-0.5-1.1-1.1-0.5 1.1-0.5z" fill="#ffe58a" opacity={0.9} />
            <path d="M52.5 76.5l0.4 0.9 0.9 0.4-0.9 0.4-0.4 0.9-0.4-0.9-0.9-0.4 0.9-0.4z" opacity={0.8} />
          </g>
          <path d="M48 31q-4 6 -3 12M48 63q-4 6 -3 12" fill="none" stroke="#fff" strokeWidth={1.7} opacity={0.75} strokeLinecap="round" />

          {/* 钟摆（金色摆锤 + 星光） */}
          <g className="pt-limb-l">
            <rect x={56} y={96} width={8} height={4.5} rx={2} fill="#c8932a" stroke={ink} strokeWidth={1.8} />
            <path d="M60 100l-8 6.5" fill="none" stroke="#a87a1e" strokeWidth={2.6} strokeLinecap="round" />
            <circle cx={52} cy={106.5} r={5} fill={`url(#${uid}-bob)`} stroke={ink} strokeWidth={2.4} />
            <circle cx={50.5} cy={104.5} r={1.3} fill="#fff" opacity={0.9} stroke="none" />
            <path d="M56.5 101.5l0.5 1.1 1.1 0.5-1.1 0.5-0.5 1.1-0.5-1.1-1.1-0.5 1.1-0.5z" fill="#fff3d1" opacity={0.85} stroke="none" />
          </g>

          {/* 脸在上腔 */}
          <g className="pt-head">
            <Seasonal season={season} x={86} y={26} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={40}
              eyeDX={7.5}
              eyeR={5.6}
              mouthY={50.5}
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
          <path d="M14 26l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M106 24l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M106 94l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
