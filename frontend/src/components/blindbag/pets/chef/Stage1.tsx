import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 焰拳兽（chef · 成长期）：恐龙少年形态——
 * 直立起身，额头长出真角，戴上身份标志「熔岩护目镜」，
 * 腰带扣上第一天就系紧了。
 * 强化：口鼻部凸出的恐龙吻型，三爪白爪尖更锐，双腿开立站姿更霸气。
 */
export default function ChefStage1({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#4a2418";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb35f" />
          <stop offset="1" stopColor="#ef6a30" />
        </linearGradient>
        <linearGradient id={`${uid}-flame`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd93d" />
          <stop offset="1" stopColor="#ff7a22" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={108} rx={28} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 尾焰 */}
        <g className="pt-tail">
          <path d="M86 88q18 2 20 -14" fill="none" stroke="#ef6a30" strokeWidth={8} strokeLinecap="round" />
          <path
            d="M106 66c-2 -9 2 -14 7 -17c1 6 5 9 3 14c-1 5 -5 6 -10 3z"
            fill={`url(#${uid}-flame)`}
            stroke={ink}
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
        </g>

        <g className="pt-body">
          {/* 双腿开立（爪足外撇，站姿霸气） */}
          <g className="pt-limb-l">
            <ellipse cx={44} cy={104} rx={8} ry={6} fill="#e8623c" stroke={ink} strokeWidth={2.6} />
            <path d="M41 106l3 -4M45 106.5l3 -4" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" opacity={0.9} />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={76} cy={104} rx={8} ry={6} fill="#e8623c" stroke={ink} strokeWidth={2.6} />
            <path d="M73 106.5l3 -4M77 106l3 -4" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" opacity={0.9} />
          </g>

          {/* 躯干 */}
          <ellipse cx={60} cy={84} rx={24} ry={22} fill={`url(#${uid}-b)`} stroke={ink} strokeWidth={3.1} />
          <ellipse cx={60} cy={94} rx={12} ry={10} fill="#ffe3c2" stroke={ink} strokeWidth={2} opacity={0.95} />

          {/* 腰带（身份锚点：第一天就系上） */}
          <path d="M42 88h36" stroke="#4a2418" strokeWidth={5} strokeLinecap="round" />
          <rect x={55} y={84.5} width={10} height={8} rx={2} fill="#ffd93d" stroke={ink} strokeWidth={2.2} />

          {/* 利爪手（三爪 + 白爪尖更锐） */}
          <g className="pt-limb-l">
            <path d="M41 70q-9 5 -10 15" fill="none" stroke="#ef6a30" strokeWidth={6.5} strokeLinecap="round" />
            <circle cx={31} cy={89} r={7} fill="#ffb35f" stroke={ink} strokeWidth={2.6} />
            <g fill="#fff" stroke={ink} strokeWidth={1.3} strokeLinejoin="round">
              <path d="M26 93l-1.8 5l4.6 -1.6z" />
              <path d="M30.5 95l0.4 5.2l3.8 -2.8z" />
              <path d="M35 93.4l3.4 3.8l1.4 -4.4z" />
            </g>
          </g>
          <g className="pt-limb-r">
            <path d="M79 70q9 5 10 15" fill="none" stroke="#ef6a30" strokeWidth={6.5} strokeLinecap="round" />
            <circle cx={89} cy={89} r={7} fill="#ffb35f" stroke={ink} strokeWidth={2.6} />
            <g fill="#fff" stroke={ink} strokeWidth={1.3} strokeLinejoin="round">
              <path d="M94 93l1.8 5l-4.6 -1.6z" />
              <path d="M89.5 95l-0.4 5.2l-3.8 -2.8z" />
              <path d="M85 93.4l-3.4 3.8l-1.4 -4.4z" />
            </g>
          </g>

          <g className="pt-head">
            {/* 头：恐龙少年 */}
            <circle cx={60} cy={46} r={23} fill={`url(#${uid}-b)`} stroke={ink} strokeWidth={3.1} />
            {/* 真角（长成了） */}
            <path d="M60 24l-4 -15l10 4.5z" fill="#ffd93d" stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
            {/* 头侧小棘 */}
            <path d="M38 40l-6 -9l9 2z" fill="#ef6a30" stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
            <path d="M82 40l6 -9l-9 2z" fill="#ef6a30" stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
            {/* 恐龙吻部（口鼻凸出） */}
            <ellipse cx={60} cy={55.5} rx={10} ry={7.5} fill="#ffe3c2" stroke={ink} strokeWidth={2.2} />
            <g fill={ink} opacity={0.55}>
              <circle cx={57.5} cy={53} r={1.1} />
              <circle cx={62.5} cy={53} r={1.1} />
            </g>
            {/* 身份标志：熔岩护目镜（额前，单镜） */}
            <path d="M42 34q18 -10 36 0" fill="none" stroke="#4a2418" strokeWidth={4.5} strokeLinecap="round" />
            <circle cx={60} cy={28} r={7} fill="#ff8a2b" stroke={ink} strokeWidth={2.6} />
            <circle cx={57.5} cy={25.5} r={2.2} fill="#fff" opacity={0.85} stroke="none" />
            <Seasonal season={season} x={88} y={40} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={50}
              eyeDX={10}
              eyeR={7}
              mouthY={61}
              mouthW={12.5}
              pupil="round"
              ink={ink}
              mouthBase="fang"
              cheek="#ff9d6e"
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M12 28l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M107 30l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M106 94l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
