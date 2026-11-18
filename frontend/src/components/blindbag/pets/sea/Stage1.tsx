import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 水珠崽兽（sea · 成长期）：海龙少年——
 * 脖颈拉长成 S 形，背上鳍列长到三枚，双尾鳍变大，
 * 胸口浮出浪纹。头顶水滴呆毛跟着长高。
 */
export default function SeaStage1({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#1e3c5e";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8ed4f9" />
          <stop offset="1" stopColor="#3386d4" />
        </linearGradient>
        <linearGradient id={`${uid}-fin`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5fb4ef" />
          <stop offset="1" stopColor="#2a72ba" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={109} rx={34} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 水汽泡泡 */}
        <g className="pt-fx" fill="none" stroke="#8ed4f9" strokeWidth={1.7} opacity={0.7}>
          <circle cx={10} cy={46} r={3.6} />
          <circle cx={110} cy={38} r={2.6} />
          <circle cx={106} cy={72} r={2} />
        </g>

        <g className="pt-body">
          {/* 后腿 */}
          <g className="pt-limb-l">
            <ellipse cx={38} cy={100} rx={7.5} ry={9} fill="#2a72ba" stroke={ink} strokeWidth={2.5} />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={84} cy={100} rx={7.5} ry={9} fill="#2a72ba" stroke={ink} strokeWidth={2.5} />
          </g>

          {/* S 形长脖颈 */}
          <path d="M56 76q-9 -5 -7 -13q2 -8 13 -11" fill="none" stroke="#5fb4ef" strokeWidth={12.5} strokeLinecap="round" />
          {/* 颈背鳍 ×2 */}
          <g fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.2} strokeLinejoin="round">
            <path d="M50 66l-8 -6l9 -3z" />
            <path d="M53 56l-8 -7l9 -2z" />
          </g>
          {/* 背鳍第 3 枚（体上，画在身子后） */}
          <path d="M53 78l-6 -10l10 3z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />

          {/* 变大的双尾鳍 */}
          <g className="pt-tail">
            <path d="M82 90q14 2 16 -9" fill="none" stroke="#3386d4" strokeWidth={8} strokeLinecap="round" />
            <path d="M97 80q6 -10 14 -9q-1 9 -9 12z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
            <path d="M96 84q9 -2 14 4q-7 7 -15 1z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
          </g>

          {/* 壮实的身子 */}
          <ellipse cx={61} cy={87} rx={22} ry={17} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3.2} />
          <ellipse cx={61} cy={91} rx={14} ry={12} fill="#dff2ff" opacity={0.95} />
          {/* 胸口浪纹 */}
          <g fill="none" stroke="#7fc4ee" strokeWidth={2.2} strokeLinecap="round">
            <path d="M50 80q5.5 4.5 11 0t11 0" />
            <path d="M53 86q4 3.5 8 0t8 0" opacity={0.7} />
          </g>

          {/* 前腿：带趾的小爪鳍 */}
          <g className="pt-limb-l">
            <ellipse cx={44} cy={102} rx={8} ry={6.5} fill="#6fc0ee" stroke={ink} strokeWidth={2.6} />
            <path d="M41 104v-3M45 105v-3M48 104v-3" stroke={ink} strokeWidth={1.3} opacity={0.6} />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={78} cy={102} rx={8} ry={6.5} fill="#6fc0ee" stroke={ink} strokeWidth={2.6} />
            <path d="M74 104v-3M78 105v-3M81 104v-3" stroke={ink} strokeWidth={1.3} opacity={0.6} />
          </g>

          <g className="pt-head">
            {/* 昂起的头 */}
            <circle cx={65} cy={44} r={16.5} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3} />
            {/* 身份标志：水滴呆毛（跟着长高） */}
            <path
              d="M65 21c3.4 5 5.8 7.7 5.8 10.4a5.8 5.1 0 0 1 -11.6 0c0 -2.7 2.4 -5.4 5.8 -10.4z"
              fill="#bfe6ff"
              stroke={ink}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
            <path d="M62 29q1 3.4 4 4.4" fill="none" stroke="#fff" strokeWidth={1.5} opacity={0.8} />
            {/* 侧鳍耳（更大） */}
            <path d="M47 40q-11 3 -10 12q10 4 16 -7z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.6} strokeLinejoin="round" />
            <path d="M83 40q11 3 10 12q-10 4 -16 -7z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.6} strokeLinejoin="round" />
            <Seasonal season={season} x={90} y={32} />
            <Face
              uid={uid}
              mood={mood}
              cx={65}
              eyeY={46}
              eyeDX={9.5}
              eyeR={7}
              mouthY={56}
              mouthW={12.5}
              pupil="ring"
              ink={ink}
              mouthBase="fang"
              cheek="#8fd0ff"
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M11 26l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M108 28l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M106 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
