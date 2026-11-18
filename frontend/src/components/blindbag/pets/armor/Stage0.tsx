import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 毛仔（armor · 幼崽期）：雷系 · 兽型 —— 雷电巨虫原型致敬的起点。
 * 三节黄色毛毛虫：节间绒毛刺 + 身边电力花是记忆点。
 * 身份锚点（贯穿四阶）：绒毛 / 电花 / 节甲——幼年期节上已有第一道节缝线。
 */
export default function ArmorStage0({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#4a3800";
  const accent = "#7a4bd6";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe066" />
          <stop offset="1" stopColor="#e0a800" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={108} rx={26} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 电力花（特效层） */}
        <g className="pt-fx" fill="none" stroke={accent} strokeWidth={1.8} strokeLinecap="round" opacity={0.85}>
          <g>
            <path d="M92 72v9M87.5 76.5h9M89 74l6 6M95 74l-6 6" />
            <circle cx={92} cy={76.5} r={1.6} fill="#fff7d1" stroke="none" />
          </g>
          <path d="M14 58l5 7h-3l5 7" />
          <path d="M105 40l-5 6h3l-5 6" />
          <g fill={accent} stroke="none" opacity={0.8}>
            <circle cx={20} cy={84} r={1.8} />
            <circle cx={100} cy={90} r={1.5} />
          </g>
        </g>

        <g className="pt-body">
          {/* 绒毛刺（画在节前，根部藏在节里） */}
          <g fill="#e0a800" stroke={ink} strokeWidth={1.6} strokeLinejoin="round">
            <path d="M40 44l-8 -3 5 7z" />
            <path d="M80 44l8 -3 -5 7z" />
            <path d="M49 29l-3 -7 6 2z" />
            <path d="M71 29l3 -7 -6 2z" />
            <path d="M50 68l-3 -6 6 0z" />
            <path d="M70 68l3 -6 -6 0z" />
            <path d="M60 65l-2.5 -6 5 0z" />
            <path d="M42 77l-6 -3 4 5z" />
            <path d="M78 77l6 -3 -4 5z" />
            <path d="M52 91l-2.5 -5 5 0z" />
            <path d="M68 91l2.5 -5 -5 0z" />
            <path d="M45 99l-6 -2 4 5z" />
            <path d="M75 99l6 -2 -4 5z" />
          </g>

          {/* 三节身：尾节 → 中节 → 头节 */}
          <g className="pt-tail">
            <ellipse cx={60} cy={100} rx={14} ry={9.5} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={2.8} />
          </g>
          <ellipse cx={60} cy={81} rx={18} ry={13} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3} />
          <ellipse cx={60} cy={86} rx={10} ry={7} fill="#fff7d1" opacity={0.9} />
          {/* 节缝线（硬化前的预告） */}
          <path d="M47 72q13 5 26 0" fill="none" stroke={ink} strokeWidth={1.6} opacity={0.3} strokeLinecap="round" />
          <path d="M50 92q10 4 20 0" fill="none" stroke={ink} strokeWidth={1.6} opacity={0.3} strokeLinecap="round" />

          {/* 头节（大节，脸在这里） */}
          <g className="pt-head">
            <circle cx={60} cy={47} r={21} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3} />
            {/* 头顶绒毛 */}
            <g fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round">
              <path d="M56 28q-1 -5 2 -7" />
              <path d="M60 27v-7" />
              <path d="M64 28q1 -5 -2 -7" />
            </g>
            <Seasonal season={season} x={86} y={32} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={48}
              eyeDX={9}
              eyeR={6.8}
              mouthY={60}
              mouthW={13}
              pupil="star"
              ink={ink}
              mouthBase="fang"
              cheek="#ffab5e"
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M14 30l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M106 24l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M107 94l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
