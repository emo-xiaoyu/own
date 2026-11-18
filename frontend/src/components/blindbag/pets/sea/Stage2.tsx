import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 潮汐龙（sea · 成熟期）：海龙完全体——
 * 长颈完全立起，背鳍列五枚，胸鳍变大，体侧浪纹显现，
 * 浪冠凝出中央水滴珠。王者伤疤是身价的证明。
 */
export default function SeaStage2({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#1e3c5e";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8ed4f9" />
          <stop offset="1" stopColor="#2a78c8" />
        </linearGradient>
        <linearGradient id={`${uid}-fin`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5fb4ef" />
          <stop offset="1" stopColor="#2367ad" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={110} rx={36} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 头顶喷泉 */}
        <g className="pt-fx" stroke="#9fdcff" strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.9}>
          <path d="M62 10q-5 -7 -10 -6" />
          <path d="M72 9q4 -8 9 -7" />
        </g>
        <g className="pt-fx" fill="#bfe6ff" stroke="none">
          <circle cx={48} cy={3} r={1.8} />
          <circle cx={85} cy={2} r={2} />
          <circle cx={8} cy={44} r={2.6} />
          <circle cx={112} cy={52} r={2.2} />
        </g>

        <g className="pt-body">
          {/* 后腿 */}
          <g className="pt-limb-l">
            <ellipse cx={36} cy={101} rx={8} ry={9.5} fill="#2367ad" stroke={ink} strokeWidth={2.6} />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={90} cy={101} rx={8} ry={9.5} fill="#2367ad" stroke={ink} strokeWidth={2.6} />
          </g>

          {/* 完全体长颈（S 形） */}
          <path d="M58 78q-10 -5 -9 -14q1 -9 9 -13q7 -4 7 -12" fill="none" stroke="#5fb4ef" strokeWidth={13} strokeLinecap="round" />
          {/* 颈背鳍 ×2 */}
          <g fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.3} strokeLinejoin="round">
            <path d="M50 67l-9 -6l10 -3z" />
            <path d="M54 55l-9 -7l10 -2z" />
          </g>
          {/* 背鳍列 ×3（画在身子后） */}
          <g fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.3} strokeLinejoin="round">
            <path d="M48 79l-7 -11l10 2z" />
            <path d="M62 74l-3 -12l9 3z" />
            <path d="M73 79l5 -13l5 13z" />
          </g>

          {/* 大双尾鳍 */}
          <g className="pt-tail">
            <path d="M85 91q16 3 18 -10" fill="none" stroke="#2a78c8" strokeWidth={8.5} strokeLinecap="round" />
            <path d="M102 80q7 -11 15 -10q-1 10 -10 13z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
            <path d="M101 84q10 -2 15 5q-8 7 -16 0z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
          </g>

          {/* 王者之躯 */}
          <ellipse cx={63} cy={89} rx={23} ry={17} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3.3} />
          <ellipse cx={63} cy={93} rx={16} ry={13.5} fill="#dff2ff" opacity={0.95} />
          {/* 胸口漩涡纹 */}
          <path
            d="M63 81a7 7 0 1 1 -7 7a4.6 4.6 0 1 0 4.6 -4.6a2.3 2.3 0 1 1 2.4 2.2"
            fill="none"
            stroke="#5fa8dd"
            strokeWidth={2.3}
            strokeLinecap="round"
          />
          {/* 体侧浪纹 */}
          <g fill="none" stroke="#7fc4ee" strokeWidth={2} strokeLinecap="round">
            <path d="M42 88q3.5 4 7 0" />
            <path d="M43.5 94q3 3 6 0" opacity={0.7} />
            <path d="M84 88q-3.5 4 -7 0" />
            <path d="M82.5 94q-3 3 -6 0" opacity={0.7} />
          </g>

          {/* 胸鳍（变大，带鳍射线） */}
          <g className="pt-limb-l">
            <ellipse cx={42} cy={103} rx={9.5} ry={7.5} fill="#6fc0ee" stroke={ink} strokeWidth={2.7} />
            <path d="M38 105v-3M42 106.5v-3M46 105v-3" stroke={ink} strokeWidth={1.4} opacity={0.6} />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={84} cy={103} rx={9.5} ry={7.5} fill="#6fc0ee" stroke={ink} strokeWidth={2.7} />
            <path d="M80 105v-3M84 106.5v-3M88 105v-3" stroke={ink} strokeWidth={1.4} opacity={0.6} />
          </g>

          <g className="pt-head">
            {/* 昂首（长颈顶端） */}
            <circle cx={67} cy={31} r={15} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3} />
            {/* 浪冠 + 身份标志：冠顶水滴珠 */}
            <path
              d="M58 20q-6 -5 -4 -11q6 1 7 7q2 -7 8 -9q2 6 -2 11z"
              fill={`url(#${uid}-fin)`}
              stroke={ink}
              strokeWidth={2.3}
              strokeLinejoin="round"
            />
            <path
              d="M67 1c2 3 3.4 4.6 3.4 6.2a3.4 3.1 0 0 1 -6.8 0c0 -1.6 1.4 -3.2 3.4 -6.2z"
              fill="#bfe6ff"
              stroke={ink}
              strokeWidth={2}
              strokeLinejoin="round"
            />
            {/* 侧鳍耳（最大） */}
            <path d="M52 28q-12 3 -11 14q11 5 17 -8z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.7} strokeLinejoin="round" />
            <path d="M82 28q12 3 11 14q-11 5 -17 -8z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.7} strokeLinejoin="round" />
            {/* 王者伤疤 */}
            <g stroke={ink} strokeWidth={1.8} strokeLinecap="round" opacity={0.7}>
              <path d="M77 36l5 -4" />
              <path d="M79 39l5 -4" />
            </g>
            <Seasonal season={season} x={88} y={24} />
            <Face
              uid={uid}
              mood={mood}
              cx={67}
              eyeY={33}
              eyeDX={9.5}
              eyeR={7.2}
              mouthY={43}
              mouthW={13}
              pupil="ring"
              ink={ink}
              mouthBase="fang"
              cheek="#8fd0ff"
              freckles
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 24l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 28l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M108 98l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
