import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 孢芽兽（mush · 成长期）：植物龙少年——
 * 站起身来，背部叶棘长到三枚，尾巴抽出藤蔓卷须，
 * 手臂开始缠上第一圈藤。头顶种子芽发了两片新叶。
 */
export default function MushStage1({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#2e4a22";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a5e06b" />
          <stop offset="1" stopColor="#5fae3e" />
        </linearGradient>
        <linearGradient id={`${uid}-leaf`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fd45f" />
          <stop offset="1" stopColor="#4e9c3a" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={109} rx={29} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 漂浮孢子 */}
        <g className="pt-fx" fill="#b7e39a" opacity={0.7} stroke="none">
          <circle cx={12} cy={38} r={2.2} />
          <circle cx={108} cy={46} r={2.8} />
          <circle cx={104} cy={22} r={1.8} />
        </g>

        <g className="pt-body">
          {/* 尾巴 + 藤蔓卷须 */}
          <g className="pt-tail">
            <path d="M83 91q15 2 17 -10" fill="none" stroke="#5fae3e" strokeWidth={7.5} strokeLinecap="round" />
            <path d="M100 81q9 -2 8 -10q-1 -7 -8 -5" fill="none" stroke="#4e9c3a" strokeWidth={2.3} strokeLinecap="round" />
            <path d="M100 66q7 -5 11 -2q-4 7 -11 4z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={2} strokeLinejoin="round" />
          </g>

          {/* 背部叶棘三枚（左二右一，风掠过的排列） */}
          <g fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={2.4} strokeLinejoin="round">
            <path d="M46 74q-10 -8 -14 -22q11 2 18 17z" />
            <path d="M44 84q-13 -5 -18 -20q11 0 20 14z" />
            <path d="M74 74q10 -8 14 -22q-11 2 -18 17z" />
          </g>

          {/* 双腿开立（少年站姿） */}
          <g className="pt-limb-l">
            <ellipse cx={44} cy={104} rx={8} ry={5.5} fill="#5fae3e" stroke={ink} strokeWidth={2.7} />
            <path d="M41 106l3 -4M45 106.5l3 -4" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" opacity={0.9} />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={76} cy={104} rx={8} ry={5.5} fill="#5fae3e" stroke={ink} strokeWidth={2.7} />
            <path d="M73 106.5l3 -4M77 106l3 -4" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" opacity={0.9} />
          </g>

          {/* 站直的身子 */}
          <ellipse cx={60} cy={85} rx={21} ry={19} fill={`url(#${uid}-b)`} stroke={ink} strokeWidth={3.1} />
          <ellipse cx={60} cy={92} rx={12} ry={10.5} fill="#eaf7d8" stroke={ink} strokeWidth={2} opacity={0.95} />

          {/* 藤蔓腰带 + 种子扣（身份锚点入腰） */}
          <path d="M43 90h34" stroke={ink} strokeWidth={5} strokeLinecap="round" />
          <circle cx={60} cy={89.5} r={4.5} fill="#ff9d5c" stroke={ink} strokeWidth={2.2} />
          <circle cx={58.6} cy={88} r={1.1} fill="#fff" opacity={0.85} stroke="none" />

          {/* 手臂开始缠藤 + 爪手 */}
          <g className="pt-limb-l">
            <path d="M42 72q-9 5 -10 15" fill="none" stroke="#4e9c3a" strokeWidth={6.5} strokeLinecap="round" />
            <path d="M36 78l4 3M33 83l4 3" stroke={ink} strokeWidth={1.5} strokeLinecap="round" opacity={0.5} fill="none" />
            <circle cx={32} cy={89} r={6.5} fill="#a5e06b" stroke={ink} strokeWidth={2.6} />
            <g fill="#fff" stroke={ink} strokeWidth={1.3} strokeLinejoin="round">
              <path d="M27.5 92.8l-1.7 4.8l4.4 -1.5z" />
              <path d="M32 94.4l0.5 4.8l3.6 -2.7z" />
              <path d="M36.6 92.6l3.2 3.6l1.5 -4.2z" />
            </g>
          </g>
          <g className="pt-limb-r">
            <path d="M78 72q9 5 10 15" fill="none" stroke="#4e9c3a" strokeWidth={6.5} strokeLinecap="round" />
            <path d="M84 78l-4 3M87 83l-4 3" stroke={ink} strokeWidth={1.5} strokeLinecap="round" opacity={0.5} fill="none" />
            <circle cx={88} cy={89} r={6.5} fill="#a5e06b" stroke={ink} strokeWidth={2.6} />
            <g fill="#fff" stroke={ink} strokeWidth={1.3} strokeLinejoin="round">
              <path d="M92.5 92.8l1.7 4.8l-4.4 -1.5z" />
              <path d="M88 94.4l-0.5 4.8l-3.6 -2.7z" />
              <path d="M83.4 92.6l-3.2 3.6l-1.5 -4.2z" />
            </g>
          </g>

          <g className="pt-head">
            {/* 少年头 + 恐龙吻部初现 */}
            <circle cx={60} cy={44} r={21} fill={`url(#${uid}-b)`} stroke={ink} strokeWidth={3.1} />
            <ellipse cx={60} cy={54.5} rx={9} ry={6.5} fill="#eaf7d8" stroke={ink} strokeWidth={2.2} />
            <g fill={ink} opacity={0.55}>
              <circle cx={57.8} cy={52} r={1.1} />
              <circle cx={62.2} cy={52} r={1.1} />
            </g>
            {/* 头侧叶耳 */}
            <path d="M40 36q-9 -4 -10 -12q9 1 12 9z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={2.3} strokeLinejoin="round" />
            <path d="M80 36q9 -4 10 -12q-9 1 -12 9z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={2.3} strokeLinejoin="round" />
            {/* 身份标志：种子芽发新叶 */}
            <path d="M60 23v-7" stroke={ink} strokeWidth={2.4} strokeLinecap="round" fill="none" />
            <path d="M60 20q-8 -5 -13 -2q4 7 13 2z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={1.9} strokeLinejoin="round" />
            <path d="M60 20q8 -5 13 -2q-4 7 -13 2z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={1.9} strokeLinejoin="round" />
            <path
              d="M60 2c3.2 4.8 5.2 7.3 5.2 9.6a5.2 4.7 0 0 1 -10.4 0c0 -2.3 2 -4.8 5.2 -9.6z"
              fill="#ff9d5c"
              stroke={ink}
              strokeWidth={2.3}
              strokeLinejoin="round"
            />
            <circle cx={58.2} cy={10.5} r={1.2} fill="#fff" opacity={0.85} stroke="none" />
            <Seasonal season={season} x={90} y={36} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={48}
              eyeDX={9.5}
              eyeR={7.2}
              mouthY={58}
              mouthW={12}
              pupil="round"
              ink={ink}
              mouthBase="fang"
              cheek="#ffb98a"
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M12 28l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M108 30l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M108 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
