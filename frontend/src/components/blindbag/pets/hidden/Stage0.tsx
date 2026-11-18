import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 时之齿轮·胚（hidden · 幼崽期）：时系 · 器物型 · 金色特殊款。
 * 小金沙漏——两圆腔细腰、金沙流动纹（闪点提亮）、底座小齿轮。
 */
export default function HiddenStage0({ mood = "normal", shiny = false, season }: PetProps) {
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
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={108} rx={22} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 金沙微尘 */}
        <g className="pt-fx" fill="#ffd66e" opacity={0.8} stroke="none">
          <circle cx={18} cy={44} r={1.8} />
          <circle cx={100} cy={36} r={2.2} />
          <circle cx={95} cy={66} r={1.5} />
          <circle cx={22} cy={70} r={1.4} />
          <path d="M26 56l0.7 1.6 1.6 0.7-1.6 0.7-0.7 1.6-0.7-1.6-1.6-0.7 1.6-0.7z" fill="#fff3d1" opacity={0.9} />
        </g>

        <g className="pt-body">
          {/* 底座小齿轮 */}
          <g className="pt-tail">
            <g fill="#c8932a" stroke={ink} strokeWidth={1.3}>
              {Array.from({ length: 8 }, (_, i) => (
                <rect key={i} x={58} y={88} width={4} height={5.5} rx={1.4} transform={`rotate(${i * 45} 60 98)`} />
              ))}
            </g>
            <circle cx={60} cy={98} r={7.5} fill={`url(#${uid}-metal)`} stroke={ink} strokeWidth={2.5} />
            <circle cx={60} cy={98} r={3} fill="#fff3d1" stroke={ink} strokeWidth={1.6} />
          </g>

          {/* 顶钮 + 上下金帽 */}
          <circle cx={60} cy={20.5} r={3.2} fill="#c8932a" stroke={ink} strokeWidth={2} />
          <rect x={42} y={24} width={36} height={6} rx={3} fill={`url(#${uid}-metal)`} stroke={ink} strokeWidth={2.4} />
          <rect x={42} y={84} width={36} height={6} rx={3} fill={`url(#${uid}-metal)`} stroke={ink} strokeWidth={2.4} />

          {/* 两圆腔玻璃腔体 */}
          <circle cx={60} cy={45} r={15} fill={`url(#${uid}-glass)`} stroke={ink} strokeWidth={2.6} />
          <circle cx={60} cy={72} r={15} fill={`url(#${uid}-glass)`} stroke={ink} strokeWidth={2.6} />
          {/* 细腰束环 */}
          <rect x={53.5} y={55} width={13} height={6} rx={2.5} fill="#c8932a" stroke={ink} strokeWidth={2} />

          {/* 金沙：上腔余沙 + 流沙（闪点） + 下腔沙堆 */}
          <path d="M56 57q4 3.5 8 0q-1 3.5 -4 3.5t-4 -3.5z" fill="#ffd66e" stroke="#c8932a" strokeWidth={1.2} />
          <path d="M60 60v9" fill="none" stroke="#ffd66e" strokeWidth={2} strokeDasharray="2 2.2" strokeLinecap="round" />
          <path d="M47.5 71a12.5 12.5 0 0 0 25 0z" fill="#ffd66e" stroke="#c8932a" strokeWidth={1.4} />
          <path d="M55 71q5 -4 10 0z" fill="#ffe58a" stroke="none" />
          <circle cx={64} cy={76} r={1.2} fill="#fff3d1" stroke="none" />
          {/* 金沙闪点 */}
          <g fill="#fff" stroke="none">
            <path d="M64 62.5l0.6 1.4 1.4 0.6-1.4 0.6-0.6 1.4-0.6-1.4-1.4-0.6 1.4-0.6z" opacity={0.95} />
            <path d="M55.5 65.5l0.5 1.1 1.1 0.5-1.1 0.5-0.5 1.1-0.5-1.1-1.1-0.5 1.1-0.5z" fill="#ffe58a" opacity={0.9} />
            <path d="M54 53.5l0.4 0.9 0.9 0.4-0.9 0.4-0.4 0.9-0.4-0.9-0.9-0.4 0.9-0.4z" opacity={0.8} />
          </g>
          {/* 玻璃高光 */}
          <path d="M49 36q-3.5 5 -2.5 10M49 66q-3.5 5 -2.5 10" fill="none" stroke="#fff" strokeWidth={1.6} opacity={0.75} strokeLinecap="round" />

          {/* 脸在上腔 */}
          <g className="pt-head">
            <Seasonal season={season} x={84} y={28} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={44}
              eyeDX={7}
              eyeR={5.2}
              mouthY={53.5}
              mouthW={10}
              pupil="ring"
              ink={ink}
              mouthBase="smile"
              cheek="#ffce7a"
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M16 28l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M104 22l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M104 92l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
