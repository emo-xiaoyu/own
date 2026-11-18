import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 孢芽王（mush · 成熟期）：植物龙战士——
 * 藤蔓铠甲上身（臂缠藤 + 胸口藤结），肩部顶出花苞甲，
 * 背部叶棘成排，尾叶成刃，脸上挂了第一道战损。
 * 头顶种子芽凝成闭合花苞。
 */
export default function MushStage2({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#2e4a22";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a5e06b" />
          <stop offset="1" stopColor="#55a338" />
        </linearGradient>
        <linearGradient id={`${uid}-leaf`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fd45f" />
          <stop offset="1" stopColor="#43902f" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={110} rx={32} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 孢子环 + 漂浮孢子 */}
        <circle className="pt-fx-orbit" cx={60} cy={74} r={48} fill="none" stroke="#9fdc6a" strokeWidth={2} strokeDasharray="4 11" opacity={0.45} />
        <g className="pt-fx" fill="#b7e39a" opacity={0.8} stroke="none">
          <circle cx={10} cy={34} r={2.4} />
          <circle cx={110} cy={40} r={3} />
          <circle cx={106} cy={18} r={1.9} />
          <circle cx={12} cy={82} r={1.8} />
        </g>

        <g className="pt-body">
          {/* 尾叶成刃 */}
          <g className="pt-tail">
            <path d="M84 91q16 3 18 -11" fill="none" stroke="#55a338" strokeWidth={8} strokeLinecap="round" />
            <path d="M100 81q11 -7 16 -1q-6 9 -16 5z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
            <path d="M103 79q6 -3 9 -2" fill="none" stroke={ink} strokeWidth={1.2} opacity={0.5} />
          </g>

          {/* 背部叶棘成排（左右各二） */}
          <g fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={2.5} strokeLinejoin="round">
            <path d="M48 70q-11 -7 -14 -20q12 3 18 15z" />
            <path d="M47 80q-12 -4 -16 -17q11 0 19 12z" />
            <path d="M72 70q11 -7 14 -20q-12 3 -18 15z" />
            <path d="M73 80q12 -4 16 -17q-11 0 -19 12z" />
          </g>

          {/* 双腿开立战姿（藤蔓绑腿） */}
          <path d="M50 92q-5 5 -7 12" stroke="#3f7a2e" strokeWidth={8.5} strokeLinecap="round" fill="none" />
          <path d="M70 92q5 5 7 12" stroke="#3f7a2e" strokeWidth={8.5} strokeLinecap="round" fill="none" />
          <path d="M46 99l5 3M75 99l-5 3" stroke={ink} strokeWidth={1.6} strokeLinecap="round" opacity={0.5} fill="none" />
          <ellipse cx={42} cy={106} rx={7.5} ry={5} fill="#5fae3e" stroke={ink} strokeWidth={2.7} />
          <ellipse cx={78} cy={106} rx={7.5} ry={5} fill="#5fae3e" stroke={ink} strokeWidth={2.7} />
          <path d="M39 108l3 -4M43 108.5l3 -4" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />
          <path d="M75 108.5l3 -4M79 108l3 -4" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />

          {/* 藤蔓铠甲躯干 */}
          <path
            d="M44 96v-24a16 16 0 0 1 32 0v24z"
            fill={`url(#${uid}-b)`}
            stroke={ink}
            strokeWidth={3.1}
            strokeLinejoin="round"
          />
          <path d="M48 74l16 18M72 74l-16 18" stroke={ink} strokeWidth={2} opacity={0.35} fill="none" />
          <path d="M44 86h32" stroke={ink} strokeWidth={2} opacity={0.3} />

          {/* 藤蔓腰带 + 种子大扣 */}
          <path d="M44 88h32" stroke={ink} strokeWidth={5.5} strokeLinecap="round" />
          <circle cx={60} cy={88.5} r={5} fill="#ff9d5c" stroke={ink} strokeWidth={2.3} />
          <path d="M60 84.5v-2.5" stroke={ink} strokeWidth={1.6} strokeLinecap="round" />

          {/* 肩部花苞甲 */}
          <ellipse cx={40} cy={72} rx={9.5} ry={7.5} fill="#4e9c3a" stroke={ink} strokeWidth={2.8} />
          <ellipse cx={80} cy={72} rx={9.5} ry={7.5} fill="#4e9c3a" stroke={ink} strokeWidth={2.8} />
          <path
            d="M40 61c3.2 4.8 5 7.2 5 9.4a5 4.5 0 0 1 -10 0c0 -2.2 1.8 -4.6 5 -9.4z"
            fill="#ff9d5c"
            stroke={ink}
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
          <path d="M40 66v5" stroke="#d97a3d" strokeWidth={1.5} strokeLinecap="round" fill="none" />
          <path
            d="M80 61c3.2 4.8 5 7.2 5 9.4a5 4.5 0 0 1 -10 0c0 -2.2 1.8 -4.6 5 -9.4z"
            fill="#ff9d5c"
            stroke={ink}
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
          <path d="M80 66v5" stroke="#d97a3d" strokeWidth={1.5} strokeLinecap="round" fill="none" />

          {/* 臂缠藤拳手（白爪尖） */}
          <g className="pt-limb-l">
            <path d="M43 66q-11 5 -12 17" fill="none" stroke="#3f7a2e" strokeWidth={7.5} strokeLinecap="round" />
            <path d="M36 72l4 3M33 78l4 3" stroke={ink} strokeWidth={1.6} strokeLinecap="round" opacity={0.5} fill="none" />
            <circle cx={31} cy={89} r={7.5} fill="#5fae3e" stroke={ink} strokeWidth={2.8} />
            <path d="M26 85l4 -1M26 89l4 -1M27 93l4 -1" stroke="#eaf7d8" strokeWidth={1.9} strokeLinecap="round" />
            <g fill="#fff" stroke={ink} strokeWidth={1.3} strokeLinejoin="round">
              <path d="M25.5 93.5l-2 5.4l5 -1.8z" />
              <path d="M30.5 95.5l0.4 5.4l4 -3z" />
              <path d="M35.5 93.8l3.6 4l1.6 -4.6z" />
            </g>
          </g>
          <g className="pt-limb-r">
            <path d="M77 66q11 5 12 17" fill="none" stroke="#3f7a2e" strokeWidth={7.5} strokeLinecap="round" />
            <path d="M84 72l-4 3M87 78l-4 3" stroke={ink} strokeWidth={1.6} strokeLinecap="round" opacity={0.5} fill="none" />
            <circle cx={89} cy={89} r={7.5} fill="#5fae3e" stroke={ink} strokeWidth={2.8} />
            <path d="M85 85l4 -1M85 89l4 -1M84 93l4 -1" stroke="#eaf7d8" strokeWidth={1.9} strokeLinecap="round" />
            <g fill="#fff" stroke={ink} strokeWidth={1.3} strokeLinejoin="round">
              <path d="M94.5 93.5l2 5.4l-5 -1.8z" />
              <path d="M89.5 95.5l-0.4 5.4l-4 -3z" />
              <path d="M84.5 93.8l-3.6 4l-1.6 -4.6z" />
            </g>
          </g>

          <g className="pt-head">
            <circle cx={60} cy={42} r={22} fill={`url(#${uid}-b)`} stroke={ink} strokeWidth={3.2} />
            {/* 头侧叶耳（变大） */}
            <path d="M38 34q-10 -4 -11 -13q10 1 13 10z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
            <path d="M82 34q10 -4 11 -13q-10 1 -13 10z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
            {/* 恐龙吻部 */}
            <ellipse cx={60} cy={53} rx={10} ry={7} fill="#eaf7d8" stroke={ink} strokeWidth={2.3} />
            <g fill={ink} opacity={0.55}>
              <circle cx={58} cy={51.5} r={1.1} />
              <circle cx={62} cy={51.5} r={1.1} />
            </g>
            {/* 身份标志：种子芽凝成闭合花苞 */}
            <path d="M60 20v-7" stroke={ink} strokeWidth={2.4} strokeLinecap="round" fill="none" />
            <path
              d="M60 3c3.8 5.6 6 8.4 6 11a6 5.4 0 0 1 -12 0c0 -2.6 2.2 -5.4 6 -11z"
              fill="#ff9d5c"
              stroke={ink}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
            <path d="M60 8v9" stroke="#d97a3d" strokeWidth={1.6} strokeLinecap="round" fill="none" />
            <path d="M59 18q-7 -2 -9 -8q8 -1 10 6z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={1.9} strokeLinejoin="round" />
            <path d="M61 18q7 -2 9 -8q-8 -1 -10 6z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={1.9} strokeLinejoin="round" />
            <circle cx={57.8} cy={9.5} r={1.2} fill="#fff" opacity={0.85} stroke="none" />
            {/* 战损 */}
            <g stroke={ink} strokeWidth={1.9} strokeLinecap="round" opacity={0.8}>
              <path d="M77 49l5 -4" />
              <path d="M79 52l5 -4" />
            </g>
            <Seasonal season={season} x={92} y={40} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={48}
              eyeDX={10}
              eyeR={7.4}
              mouthY={57}
              mouthW={13}
              pupil="round"
              ink={ink}
              mouthBase="fang"
              cheek="#ffb98a"
              freckles
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 24l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 26l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M112 98l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
