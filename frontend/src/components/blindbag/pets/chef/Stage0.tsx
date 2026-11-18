import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 焰崽（chef · 幼崽期）：火系 · 类人型 —— 经典伙伴恐龙崽致敬。
 * 幼崽强化：头大身小更奶（幼崽比例），背上两排小棘，
 * 三爪白爪尖，尾焰小火苗。护目镜要等成长期才戴上。
 * 身份锚点贯穿四阶：额角苗 + 三爪 + 尾焰 + 橙底深纹。
 */
export default function ChefStage0({ mood = "normal", shiny = false, season }: PetProps) {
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

      <PetShadow cx={60} cy={108} rx={26} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 尾巴 + 尾焰（身份锚点） */}
        <g className="pt-tail">
          <path d="M80 94q16 0 17 -11" fill="none" stroke="#ef6a30" strokeWidth={7} strokeLinecap="round" />
          <path
            d="M97 79c-2 -7 1 -11 5 -14c1 5 4 7 3 11c-1 4 -4 5 -8 3z"
            fill={`url(#${uid}-flame)`}
            stroke={ink}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
        </g>

        <g className="pt-body">
          {/* 背上两排小棘（幼崽背棘初长成） */}
          <g fill="#ef6a30" stroke={ink} strokeWidth={2.2} strokeLinejoin="round">
            <path d="M50 76l-10 -8l12 6z" />
            <path d="M48 82l-7 -6l10 -2z" />
            <path d="M70 76l10 -8l-12 6z" />
            <path d="M72 82l7 -6l-10 -2z" />
          </g>

          {/* 爪足 */}
          <g className="pt-limb-l">
            <ellipse cx={51} cy={104} rx={7} ry={5.5} fill="#e8623c" stroke={ink} strokeWidth={2.6} />
            <path d="M48 106l2 -3M52 106.5l2 -3" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={69} cy={104} rx={7} ry={5.5} fill="#e8623c" stroke={ink} strokeWidth={2.6} />
            <path d="M66 106.5l2 -3M70 106l2 -3" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />
          </g>

          {/* 头大身小（幼崽感：头比身子还宽） */}
          <ellipse cx={60} cy={88} rx={19} ry={16} fill={`url(#${uid}-b)`} stroke={ink} strokeWidth={3.1} />
          {/* 腹板 */}
          <ellipse cx={60} cy={93} rx={11} ry={9.5} fill="#ffe3c2" stroke={ink} strokeWidth={2} opacity={0.95} />

          {/* 小爪手（三爪 + 白爪尖，身份锚点） */}
          <g className="pt-limb-l">
            <circle cx={38} cy={86} r={6} fill="#ffb35f" stroke={ink} strokeWidth={2.5} />
            <g fill="#fff" stroke={ink} strokeWidth={1.3} strokeLinejoin="round">
              <path d="M33.5 90l-1.6 4.6l4.2 -1.4z" />
              <path d="M38 91.6l0.6 4.6l3.4 -2.6z" />
              <path d="M42.4 89.8l3 3.4l1.4 -4z" />
            </g>
          </g>
          <g className="pt-limb-r">
            <circle cx={82} cy={86} r={6} fill="#ffb35f" stroke={ink} strokeWidth={2.5} />
            <g fill="#fff" stroke={ink} strokeWidth={1.3} strokeLinejoin="round">
              <path d="M86.5 90l1.6 4.6l-4.2 -1.4z" />
              <path d="M82 91.6l-0.6 4.6l-3.4 -2.6z" />
              <path d="M77.6 89.8l-3 3.4l-1.4 -4z" />
            </g>
          </g>

          <g className="pt-head">
            {/* 大脑袋 */}
            <circle cx={60} cy={50} r={23} fill={`url(#${uid}-b)`} stroke={ink} strokeWidth={3.1} />
            {/* 头侧小棘 */}
            <path d="M38.5 44l-6 -9l9 2z" fill="#ef6a30" stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
            <path d="M81.5 44l6 -9l-9 2z" fill="#ef6a30" stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
            {/* 头顶小角苗（成长后长成真角） */}
            <path d="M60 28l-4.5 -13l9.5 4z" fill="#ffd93d" stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
            <Seasonal season={season} x={88} y={44} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={54}
              eyeDX={9.5}
              eyeR={7.6}
              mouthY={67}
              mouthW={12}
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
          <path d="M14 30l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M105 24l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M104 92l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
