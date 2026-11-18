import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 毛仔王（armor · 成熟期）：全身雷纹甲 + 头顶紫电独角（带电痕），
 * 眉甲压阵，甲片带战损崩口与裂纹——每一道伤都是打出来的。
 */
export default function ArmorStage2({ mood = "normal", shiny = false, season }: PetProps) {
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
        <linearGradient id={`${uid}-plate`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4c93d" />
          <stop offset="1" stopColor="#c99200" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={64} cy={109} rx={32} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        <circle className="pt-fx-orbit" cx={64} cy={72} r={49} fill="none" stroke={accent} strokeWidth={1.8} strokeDasharray="4 10" opacity={0.4} />
        {/* 大电力花 */}
        <g className="pt-fx" fill="none" stroke={accent} strokeWidth={2.2} strokeLinecap="round" opacity={0.9}>
          <g>
            <path d="M104 30v14M97 37h14M99.5 32.5l9 9M108.5 32.5l-9 9" />
            <circle cx={104} cy={37} r={2.6} fill="#fff7d1" stroke="none" />
          </g>
          <g>
            <path d="M12 52v10M7 57h10M9 53.5l7 7M16 53.5l-7 7" />
            <circle cx={12} cy={57} r={2} fill="#fff7d1" stroke="none" />
          </g>
          <path d="M100 88l6 8h-3.5l6 8" />
        </g>

        <g className="pt-body">
          {/* 绒毛刺 */}
          <g fill="#e0a800" stroke={ink} strokeWidth={1.6} strokeLinejoin="round">
            <path d="M42 21l-4 -8 7 2z" />
            <path d="M56 19l2 -8 -7 1z" />
            <path d="M30 60l-8 -2 5 6z" />
            <path d="M94 92l8 -2 -5 6z" />
          </g>

          {/* 雷纹甲片下的三节身 */}
          <g className="pt-tail">
            <ellipse cx={79} cy={99} rx={14.5} ry={10} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3} transform="rotate(-8 79 99)" />
          </g>
          <ellipse cx={72} cy={84} rx={17} ry={13.5} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3.1} transform="rotate(-16 72 84)" />
          <ellipse cx={64} cy={62} rx={18} ry={15} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3.1} transform="rotate(-35 64 62)" />

          {/* 全身雷纹甲片（成熟期铠甲） */}
          <g fill={`url(#${uid}-plate)`} stroke={ink} strokeWidth={2.2} strokeLinejoin="round">
            <path d="M50 54q9 -10 22 -9l-1 7q-10 -1 -17 8z" />
            <path d="M63 76q9 -8 20 -7l-1 7q-9 -1 -15 6z" />
            <path d="M71 92q8 -7 18 -6l-1 6q-8 -1 -13 6z" />
          </g>
          {/* 甲片雷纹刻线 */}
          <g fill="none" stroke="#fff7d1" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
            <path d="M56 52l4 5 -3 1 4 5" />
            <path d="M69 74l4 5 -3 1 4 5" />
            <path d="M77 90l3.5 4.5 -2.5 1 3.5 4.5" />
          </g>
          {/* 甲片铆点 */}
          <g fill={ink} opacity={0.6}>
            <circle cx={52} cy={58} r={1.2} />
            <circle cx={65} cy={80} r={1.2} />
            <circle cx={73} cy={96} r={1.2} />
          </g>
          {/* 战损：崩甲 + 裂纹 + 划痕 */}
          <path d="M60 55l5 4 -3.5 2.5z" fill={ink} opacity={0.8} stroke="none" />
          <g fill="none" stroke={ink} strokeWidth={1.6} strokeLinecap="round" opacity={0.75}>
            <path d="M65 59l3 6" />
            <path d="M60 61l-2.5 5" />
            <path d="M74 88l5 -1.5" />
          </g>
          {/* 节间电弧 */}
          <g fill="none" stroke={accent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" opacity={0.85}>
            <path d="M66 70l6 -6h-3.5l6 -6" />
          </g>

          {/* 抬头戴冠的前节 */}
          <g className="pt-head" transform="rotate(-10 46 38)">
            <circle cx={46} cy={38} r={22} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3.1} />
            {/* 紫电独角 + 电痕 + 金箍 */}
            <path d="M40 24q-3 -13 8 -18q6 7 1 18z" fill={accent} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
            <path d="M43 19l3 -3 -2.5 -3 3.5 -3.5" fill="none" stroke="#fff7d1" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M41.5 21q4 2 7 0.5" fill="none" stroke="#ffd93d" strokeWidth={1.8} strokeLinecap="round" />
            {/* 眉甲 */}
            <path d="M28 32q18 -10 36 0l-2 6q-16 -8 -32 0z" fill={`url(#${uid}-plate)`} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
            {/* 眉甲铆点 */}
            <g fill={ink} opacity={0.6}>
              <circle cx={33} cy={34} r={1} />
              <circle cx={46} cy={31.5} r={1} />
              <circle cx={59} cy={34} r={1} />
            </g>
            <Seasonal season={season} x={20} y={22} />
            <Face
              uid={uid}
              mood={mood}
              cx={46}
              eyeY={42}
              eyeDX={10}
              eyeR={7.2}
              mouthY={54}
              mouthW={14}
              pupil="star"
              ink={ink}
              mouthBase="fang"
              cheek="#ffab5e"
            />
          </g>

          {/* 抬起的小前足 */}
          <g className="pt-limb-l">
            <ellipse cx={33} cy={60} rx={5.5} ry={7.5} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={2.5} transform="rotate(20 33 60)" />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={56} cy={62} rx={5.5} ry={7.5} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={2.5} transform="rotate(-16 56 62)" />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 22l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M112 26l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M110 98l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
