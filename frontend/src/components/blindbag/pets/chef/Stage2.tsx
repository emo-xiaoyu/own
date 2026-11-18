import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 熔岩王（chef · 成熟期）：人形战士形态——
 * 护目镜升级为战镜，双肩燃焰，拳套带甲片，腰带变双束战斗束带，
 * 额角弯成利角，脸上有了第一道战疤。
 * 强化：恐龙吻型更突出，拳套三爪白爪尖，双腿开立战姿。
 */
export default function ChefStage2({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#4a2418";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb35f" />
          <stop offset="1" stopColor="#e55a28" />
        </linearGradient>
        <linearGradient id={`${uid}-flame`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe14d" />
          <stop offset="1" stopColor="#ff6a1e" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={109} rx={28} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 大尾焰 */}
        <g className="pt-tail">
          <path d="M88 90q20 4 22 -16" fill="none" stroke="#e55a28" strokeWidth={9} strokeLinecap="round" />
          <path
            d="M110 62c-2 -11 3 -17 9 -20c1 8 6 11 4 17c-2 6 -7 7 -13 3z"
            fill={`url(#${uid}-flame)`}
            stroke={ink}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
        </g>

        <g className="pt-body">
          {/* 双腿开立战斗步 */}
          <path d="M50 92q-5 5 -7 12" stroke="#c24a22" strokeWidth={8.5} strokeLinecap="round" fill="none" />
          <path d="M70 92q5 5 7 12" stroke="#c24a22" strokeWidth={8.5} strokeLinecap="round" fill="none" />
          <ellipse cx={42} cy={106} rx={7.5} ry={5} fill="#e8623c" stroke={ink} strokeWidth={2.6} />
          <ellipse cx={78} cy={106} rx={7.5} ry={5} fill="#e8623c" stroke={ink} strokeWidth={2.6} />
          <path d="M39 108l3 -4M43 108.5l3 -4" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />
          <path d="M75 108.5l3 -4M79 108l3 -4" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />

          {/* 铠甲躯干 */}
          <path
            d="M44 96v-24a16 16 0 0 1 32 0v24z"
            fill={`url(#${uid}-b)`}
            stroke={ink}
            strokeWidth={3.1}
            strokeLinejoin="round"
          />
          <path d="M44 88h32" stroke={ink} strokeWidth={2.2} opacity={0.5} />
          <path d="M60 72v22" stroke={ink} strokeWidth={2} opacity={0.35} />
          {/* 胸甲纹 */}
          <path d="M50 78h20" stroke="#ffe3c2" strokeWidth={2.4} strokeLinecap="round" opacity={0.9} />

          {/* 双束战斗腰带 */}
          <path d="M44 88h32" stroke="#4a2418" strokeWidth={5.5} strokeLinecap="round" />
          <rect x={50} y={84} width={9} height={9} rx={2} fill="#ffd93d" stroke={ink} strokeWidth={2.2} />
          <rect x={62} y={84} width={9} height={9} rx={2} fill="#ffd93d" stroke={ink} strokeWidth={2.2} />

          {/* 燃焰肩甲 */}
          <ellipse cx={40} cy={72} rx={9} ry={7} fill="#b34a20" stroke={ink} strokeWidth={2.8} />
          <ellipse cx={80} cy={72} rx={9} ry={7} fill="#b34a20" stroke={ink} strokeWidth={2.8} />
          <path d="M36 66q4 -6 9 -4" fill="none" stroke="#ffd93d" strokeWidth={2.4} strokeLinecap="round" />
          <path d="M84 66q-4 -6 -9 -4" fill="none" stroke="#ffd93d" strokeWidth={2.4} strokeLinecap="round" />

          {/* 拳套手臂（甲片拳套 + 白爪尖，身份锚点升级） */}
          <g className="pt-limb-l">
            <path d="M43 66q-11 5 -12 17" fill="none" stroke="#c24a22" strokeWidth={7.5} strokeLinecap="round" />
            <circle cx={31} cy={89} r={7.5} fill="#e55a28" stroke={ink} strokeWidth={2.8} />
            <path d="M25 86l4 -1M25 90l4 -1M26 94l4 -1" stroke="#ffe3c2" strokeWidth={2} strokeLinecap="round" />
            <g fill="#fff" stroke={ink} strokeWidth={1.3} strokeLinejoin="round">
              <path d="M25.5 93.5l-2 5.4l5 -1.8z" />
              <path d="M30.5 95.5l0.4 5.4l4 -3z" />
              <path d="M35.5 93.8l3.6 4l1.6 -4.6z" />
            </g>
          </g>
          <g className="pt-limb-r">
            <path d="M77 66q11 5 12 17" fill="none" stroke="#c24a22" strokeWidth={7.5} strokeLinecap="round" />
            <circle cx={89} cy={89} r={7.5} fill="#e55a28" stroke={ink} strokeWidth={2.8} />
            <path d="M84 86l4 -1M84 90l4 -1M83 94l4 -1" stroke="#ffe3c2" strokeWidth={2} strokeLinecap="round" />
            <g fill="#fff" stroke={ink} strokeWidth={1.3} strokeLinejoin="round">
              <path d="M94.5 93.5l2 5.4l-5 -1.8z" />
              <path d="M89.5 95.5l-0.4 5.4l-4 -3z" />
              <path d="M84.5 93.8l-3.6 4l-1.6 -4.6z" />
            </g>
          </g>

          <g className="pt-head">
            <circle cx={60} cy={42} r={23} fill={`url(#${uid}-b)`} stroke={ink} strokeWidth={3.2} />
            {/* 利角（弯成战角） */}
            <path d="M60 20q-6 -10 -16 -10q2 10 10 15q4 -3 6 -5z" fill="#ffd93d" stroke={ink} strokeWidth={2.6} strokeLinejoin="round" />
            {/* 战镜（升级：双镜片束带） */}
            <path d="M40 32q20 -12 40 0" fill="none" stroke="#4a2418" strokeWidth={5} strokeLinecap="round" />
            <circle cx={50} cy={28} r={6} fill="#ff8a2b" stroke={ink} strokeWidth={2.5} />
            <circle cx={70} cy={28} r={6} fill="#ff8a2b" stroke={ink} strokeWidth={2.5} />
            <circle cx={48} cy={26} r={1.8} fill="#fff" opacity={0.85} stroke="none" />
            <circle cx={68} cy={26} r={1.8} fill="#fff" opacity={0.85} stroke="none" />
            {/* 头侧棘 */}
            <path d="M37 44l-7 -8l10 1z" fill="#e55a28" stroke={ink} strokeWidth={2.3} strokeLinejoin="round" />
            <path d="M83 44l7 -8l-10 1z" fill="#e55a28" stroke={ink} strokeWidth={2.3} strokeLinejoin="round" />
            {/* 恐龙吻部 */}
            <ellipse cx={60} cy={56} rx={10} ry={8} fill="#ffe3c2" stroke={ink} strokeWidth={2.3} />
            <g fill={ink} opacity={0.55}>
              <circle cx={57.5} cy={53} r={1.1} />
              <circle cx={62.5} cy={53} r={1.1} />
            </g>
            {/* 战疤 */}
            <g stroke={ink} strokeWidth={1.9} strokeLinecap="round" opacity={0.8}>
              <path d="M76 50l5 -4" />
              <path d="M78 53l5 -4" />
            </g>
            <Seasonal season={season} x={92} y={42} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={50}
              eyeDX={10}
              eyeR={7.2}
              mouthY={62}
              mouthW={14}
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
          <path d="M11 26l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M108 30l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M107 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
