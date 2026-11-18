import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 橘喵兽（pet · 成长期）：双足站起的少年——
 * 红绳换成了项圈金铃（身份配件第一阶），条纹添到三道，尾巴更长更卷。
 */
export default function PetStage1({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#5a4010";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-head`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3bd" />
          <stop offset="1" stopColor="#ffe89a" />
        </linearGradient>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe89a" />
          <stop offset="1" stopColor="#f0bc55" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={108} rx={29} ry={5.5} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 光尘 */}
        <g className="pt-fx" fill="#ffdf8a" opacity={0.8} stroke="none">
          <circle cx={13} cy={40} r={2.2} />
          <circle cx={107} cy={48} r={2.7} />
          <circle cx={103} cy={24} r={1.8} />
          <circle cx={15} cy={78} r={1.5} />
        </g>

        <g className="pt-body">
          {/* 更长更卷的尾 */}
          <g className="pt-tail">
            <path d="M78 90Q100 92 103 74Q105 58 92 56Q82 55 82 65Q82 72 90 70" fill="none" stroke={ink} strokeWidth={11} strokeLinecap="round" />
            <path d="M78 90Q100 92 103 74Q105 58 92 56Q82 55 82 65Q82 72 90 70" fill="none" stroke="#ffe89a" strokeWidth={7.5} strokeLinecap="round" />
            <path d="M102.5 74q1 -6 -0.5 -10" fill="none" stroke="#e8b445" strokeWidth={7} strokeLinecap="round" opacity={0.9} />
            <path d="M91 56.5q-5 0.5 -8 4" fill="none" stroke="#e8b445" strokeWidth={7} strokeLinecap="round" opacity={0.9} />
          </g>

          {/* 双足站立 */}
          <g className="pt-limb-l">
            <path d="M52 86v16" stroke="#e8b445" strokeWidth={7.5} strokeLinecap="round" fill="none" />
            <ellipse cx={50} cy={105} rx={7} ry={4.5} fill="#ffe89a" stroke={ink} strokeWidth={2.5} />
            <path d="M46 106.5l2.5 -3M50 107l2.5 -3" stroke={ink} strokeWidth={1.2} opacity={0.55} strokeLinecap="round" />
          </g>
          <g className="pt-limb-r">
            <path d="M68 86v16" stroke="#e8b445" strokeWidth={7.5} strokeLinecap="round" fill="none" />
            <ellipse cx={70} cy={105} rx={7} ry={4.5} fill="#ffe89a" stroke={ink} strokeWidth={2.5} />
            <path d="M67.5 106.5l2.5 -3M71.5 107l2.5 -3" stroke={ink} strokeWidth={1.2} opacity={0.55} strokeLinecap="round" />
          </g>

          {/* 站姿身躯 */}
          <ellipse cx={60} cy={80} rx={21} ry={18} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3.1} />
          <ellipse cx={60} cy={86} rx={11.5} ry={10} fill="#fff9e0" opacity={0.95} />
          {/* 三道条纹 */}
          <g fill="none" stroke="#e8b445" strokeWidth={3.6} strokeLinecap="round" opacity={0.9}>
            <path d="M43 68q17 7 34 0" />
            <path d="M45 76q15 6 30 0" />
            <path d="M48 84q12 5 24 0" />
          </g>

          {/* 小爪手 */}
          <g className="pt-limb-l">
            <circle cx={40} cy={82} r={6.2} fill="#ffe89a" stroke={ink} strokeWidth={2.5} />
            <path d="M37.5 80.5q2.5 -1.5 5 0" fill="none" stroke={ink} strokeWidth={1.2} opacity={0.5} strokeLinecap="round" />
          </g>
          <g className="pt-limb-r">
            <circle cx={80} cy={82} r={6.2} fill="#ffe89a" stroke={ink} strokeWidth={2.5} />
            <path d="M77.5 80.5q2.5 -1.5 5 0" fill="none" stroke={ink} strokeWidth={1.2} opacity={0.5} strokeLinecap="round" />
          </g>

          {/* 金铃项圈（身份配件：红绳 → 金铃） */}
          <path d="M42 62Q60 70 78 62L78 67Q60 75 42 67Z" fill="#ff9d6e" stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
          <circle cx={60} cy={71.5} r={4.6} fill="#ffd93d" stroke={ink} strokeWidth={2.2} />
          <circle cx={58} cy={69.5} r={1.1} fill="#fff" opacity={0.85} stroke="none" />
          <path d="M57.2 71.5h5.6" stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
          <circle cx={60} cy={74.2} r={1} fill={ink} />

          {/* 耳朵 + 大头 */}
          <g className="pt-head">
            <path d="M40 30L34 10L58 22Z" fill="#ffe89a" stroke={ink} strokeWidth={2.8} strokeLinejoin="round" />
            <path d="M80 30L86 10L62 22Z" fill="#ffe89a" stroke={ink} strokeWidth={2.8} strokeLinejoin="round" />
            <path d="M43 24.5L40.5 16L52 21Z" fill="#ffb8c9" stroke="none" />
            <path d="M77 24.5L79.5 16L68 21Z" fill="#ffb8c9" stroke="none" />
            <circle cx={60} cy={45} r={21} fill={`url(#${uid}-head)`} stroke={ink} strokeWidth={3.1} />
            {/* 额头条纹（三道，向「王」演化） */}
            <g fill="none" stroke="#e8b445" strokeWidth={2.2} strokeLinecap="round" opacity={0.85}>
              <path d="M54 26h12" />
              <path d="M52 31h16" />
              <path d="M55 36h10" />
            </g>
            <Seasonal season={season} x={88} y={42} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={46}
              eyeDX={8.5}
              eyeR={6}
              mouthY={58}
              mouthW={13}
              pupil="round"
              ink={ink}
              mouthBase="w"
            />
            <path d="M60 55.5L57.3 52L62.7 52Z" fill="#f4879b" stroke={ink} strokeWidth={1.4} strokeLinejoin="round" />
            <g fill="none" stroke={ink} strokeWidth={1.5} strokeLinecap="round" opacity={0.65}>
              <path d="M37 52h-9" />
              <path d="M38 57l-8 3" />
              <path d="M83 52h9" />
              <path d="M82 57l8 3" />
            </g>
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M11 26l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M108 24l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M109 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
