import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 毛仔兽（armor · 成长期）：前节抬起半身立起，节甲硬化成甲片（带铆点），
 * 紫电开始在节与节的缝隙间跳跃——放电是它的新语言。
 */
export default function ArmorStage1({ mood = "normal", shiny = false, season }: PetProps) {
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

      <PetShadow cx={66} cy={108} rx={30} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 变大的电力花 */}
        <g className="pt-fx" fill="none" stroke={accent} strokeWidth={2} strokeLinecap="round" opacity={0.85}>
          <g>
            <path d="M100 36v12M94 42h12M96 38l8 8M104 38l-8 8" />
            <circle cx={100} cy={42} r={2.2} fill="#fff7d1" stroke="none" />
          </g>
          <path d="M14 64l6 8h-3.5l6 8" />
          <g fill={accent} stroke="none" opacity={0.8}>
            <circle cx={22} cy={90} r={2} />
            <circle cx={106} cy={86} r={1.8} />
            <circle cx={96} cy={22} r={1.5} />
          </g>
        </g>

        <g className="pt-body">
          {/* 绒毛刺 */}
          <g fill="#e0a800" stroke={ink} strokeWidth={1.6} strokeLinejoin="round">
            <path d="M44 25l-4 -7 6 2z" />
            <path d="M57 23l2 -7 -6 1z" />
            <path d="M52 57l-5 -6 6 1z" />
            <path d="M66 75l-4 -6 6 1z" />
            <path d="M74 90l-4 -6 6 1z" />
            <path d="M92 96l7 -3 -4 6z" />
            <path d="M34 62l-7 -2 4 6z" />
          </g>

          {/* 立起的三节身：尾节 → 中节 → 前节 */}
          <g className="pt-tail">
            <ellipse cx={80} cy={101} rx={14} ry={10} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={2.9} transform="rotate(-8 80 101)" />
          </g>
          <ellipse cx={74} cy={87} rx={16} ry={12.5} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3} transform="rotate(-16 74 87)" />
          <ellipse cx={64} cy={68} rx={17} ry={14} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3} transform="rotate(-35 64 68)" />

          {/* 硬化背壳甲片（成长期新部件，带铆点） */}
          <g fill={`url(#${uid}-plate)`} stroke={ink} strokeWidth={2} strokeLinejoin="round">
            <path d="M52 60q8 -9 20 -8l-1 6q-9 -1 -16 7z" />
            <path d="M64 80q8 -7 18 -6l-1 6q-8 -1 -14 5z" />
            <path d="M72 95q7 -6 16 -5l-1 5q-7 -1 -12 5z" />
          </g>
          <g fill="none" stroke={ink} strokeWidth={1.2} opacity={0.5}>
            <path d="M56 58q7 -6 15 -5" />
            <path d="M68 78q7 -5 13 -4" />
          </g>
          <g fill={ink} opacity={0.55}>
            <circle cx={53} cy={63} r={1.1} />
            <circle cx={65} cy={83} r={1.1} />
          </g>

          {/* 节间跳跃的电弧（成长期新语言） */}
          <g fill="none" stroke={accent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" opacity={0.9}>
            <path d="M50 63l6 -6h-3.5l6 -6.5" />
            <path d="M70 85l6 -6h-3.5l6 -6" />
          </g>
          <g fill="#fff7d1" stroke="none">
            <circle cx={58} cy={51} r={1.2} />
            <circle cx={78} cy={73} r={1.2} />
          </g>

          {/* 抬头的前节 */}
          <g className="pt-head" transform="rotate(-10 48 42)">
            <circle cx={48} cy={42} r={21} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3} />
            <g fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round">
              <path d="M44 23q-1 -5 2 -7" />
              <path d="M48 22v-7" />
              <path d="M52 23q1 -5 -2 -7" />
            </g>
            <Seasonal season={season} x={24} y={28} />
            <Face
              uid={uid}
              mood={mood}
              cx={48}
              eyeY={44}
              eyeDX={9}
              eyeR={6.8}
              mouthY={56}
              mouthW={13}
              pupil="star"
              ink={ink}
              mouthBase="fang"
              cheek="#ffab5e"
              freckles
            />
          </g>

          {/* 抬起的小前足 */}
          <g className="pt-limb-l">
            <ellipse cx={36} cy={62} rx={5} ry={7} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={2.4} transform="rotate(20 36 62)" />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={58} cy={64} rx={5} ry={7} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={2.4} transform="rotate(-16 58 64)" />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M12 26l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M108 30l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M106 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
