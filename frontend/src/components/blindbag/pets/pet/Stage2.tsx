import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 橘喵王（pet · 成熟期）：战士之王——
 * 颈鬃炸开成十二峰狮鬃，额头条纹连成「王」字，耳尖金环饰，
 * 金铃变大加了冠帽，右颊与肩侧各带一道旧疤。
 */
export default function PetStage2({ mood = "normal", shiny = false, season }: PetProps) {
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

      <PetShadow cx={60} cy={107} rx={30} ry={5.5} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 光尘 */}
        <g className="pt-fx" fill="#ffdf8a" opacity={0.8} stroke="none">
          <circle cx={11} cy={38} r={2.4} />
          <circle cx={109} cy={46} r={3} />
          <circle cx={105} cy={22} r={1.9} />
          <circle cx={13} cy={78} r={1.7} />
        </g>

        <g className="pt-body">
          {/* 王者卷尾 */}
          <g className="pt-tail">
            <path d="M80 92Q104 94 106 74Q107 56 93 54Q82 53 82 64Q82 72 91 70" fill="none" stroke={ink} strokeWidth={11.5} strokeLinecap="round" />
            <path d="M80 92Q104 94 106 74Q107 56 93 54Q82 53 82 64Q82 72 91 70" fill="none" stroke="#ffe89a" strokeWidth={8} strokeLinecap="round" />
            <path d="M105.5 74q1 -6 -0.5 -10" fill="none" stroke="#e8b445" strokeWidth={7.5} strokeLinecap="round" opacity={0.9} />
            <path d="M92 54.5q-5 0.5 -8 4" fill="none" stroke="#e8b445" strokeWidth={7.5} strokeLinecap="round" opacity={0.9} />
          </g>

          {/* 坐姿王躯 */}
          <ellipse cx={60} cy={84} rx={26} ry={20} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3.2} />
          <ellipse cx={60} cy={90} rx={14} ry={11.5} fill="#fff9e0" opacity={0.95} />
          <g fill="none" stroke="#e8b445" strokeWidth={4} strokeLinecap="round" opacity={0.9}>
            <path d="M40 70q20 8 40 0" />
            <path d="M43 79q17 7 34 0" />
            <path d="M47 88q13 5 26 0" />
          </g>
          {/* 肩侧旧疤 */}
          <g fill="none" stroke={ink} strokeWidth={1.5} strokeLinecap="round" opacity={0.5}>
            <path d="M80 76l5.5 -3" />
            <path d="M81.5 79.5l5.5 -2.5" />
          </g>

          {/* 前腿（带三爪线） */}
          <g className="pt-limb-l">
            <ellipse cx={48} cy={100} rx={6.5} ry={8.5} fill="#ffe89a" stroke={ink} strokeWidth={2.5} />
            <path d="M44.5 105v-2.5M48 106v-2.5M51.5 105v-2.5" stroke={ink} strokeWidth={1.2} opacity={0.55} />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={72} cy={100} rx={6.5} ry={8.5} fill="#ffe89a" stroke={ink} strokeWidth={2.5} />
            <path d="M68.5 105v-2.5M72 106v-2.5M75.5 105v-2.5" stroke={ink} strokeWidth={1.2} opacity={0.55} />
          </g>

          {/* 十二峰狮鬃（画在头后面，垂到肩） */}
          <path
            d="M84 46L92.8 54.8L80.8 58L84 70L72 66.8L68.8 78.8L60 70L51.2 78.8L48 66.8L36 70L39.2 58L27.2 54.8L36 46L27.2 37.2L39.2 34L36 22L48 25.2L51.2 13.2L60 22L68.8 13.2L72 25.2L84 22L92.8 37.2L80.8 34Z"
            fill="#ffcf6e"
            stroke={ink}
            strokeWidth={2.8}
            strokeLinejoin="round"
          />

          {/* 耳朵（耳尖金环饰）+ 大头 */}
          <g className="pt-head">
            <path d="M40 30L34 10L58 22Z" fill="#ffe89a" stroke={ink} strokeWidth={2.8} strokeLinejoin="round" />
            <path d="M80 30L86 10L62 22Z" fill="#ffe89a" stroke={ink} strokeWidth={2.8} strokeLinejoin="round" />
            <path d="M43 24.5L40.5 16L52 21Z" fill="#ffb8c9" stroke="none" />
            <path d="M77 24.5L79.5 16L68 21Z" fill="#ffb8c9" stroke="none" />
            <circle cx={33} cy={16} r={3} fill="none" stroke="#ffd93d" strokeWidth={2.2} />
            <circle cx={87} cy={16} r={3} fill="none" stroke="#ffd93d" strokeWidth={2.2} />
            <circle cx={60} cy={46} r={21} fill={`url(#${uid}-head)`} stroke={ink} strokeWidth={3.2} />
            {/* 额头「王」字纹 */}
            <g fill="none" stroke="#e8a12e" strokeWidth={2.6} strokeLinecap="round" opacity={0.95}>
              <path d="M52 28h16" />
              <path d="M50 33h20" />
              <path d="M52 38h16" />
              <path d="M60 25v16" />
            </g>
            <Seasonal season={season} x={92} y={46} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={49}
              eyeDX={9}
              eyeR={6.2}
              mouthY={61}
              mouthW={13}
              pupil="round"
              ink={ink}
              mouthBase="w"
            />
            <path d="M60 58.6L57.2 55.2L62.8 55.2Z" fill="#f4879b" stroke={ink} strokeWidth={1.4} strokeLinejoin="round" />
            {/* 右颊战疤 */}
            <g fill="none" stroke={ink} strokeWidth={1.7} strokeLinecap="round" opacity={0.75}>
              <path d="M71 52.5l5 4.5" />
              <path d="M74.5 51l3 6.5" />
            </g>
            <g fill="none" stroke={ink} strokeWidth={1.5} strokeLinecap="round" opacity={0.65}>
              <path d="M37 56h-9" />
              <path d="M38 61l-8 3" />
              <path d="M83 56h9" />
              <path d="M82 61l8 3" />
            </g>
          </g>

          {/* 冠帽金铃（身份配件升华：铃变大 + 冠帽） */}
          <path d="M42 62Q60 71 78 62L78 66.5Q60 75.5 42 66.5Z" fill="#ff9d6e" stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M46 65.5Q60 72.5 74 65.5" fill="none" stroke="#ffd93d" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />
          <path d="M56.6 67.2L58 63.8H62L63.4 67.2Z" fill="#ffd93d" stroke={ink} strokeWidth={1.8} strokeLinejoin="round" />
          <circle cx={60} cy={72.5} r={5.2} fill="#ffd93d" stroke={ink} strokeWidth={2.3} />
          <circle cx={57.6} cy={70} r={1.3} fill="#fff" opacity={0.85} stroke="none" />
          <path d="M56.6 72.5h6.8" stroke={ink} strokeWidth={1.5} strokeLinecap="round" />
          <circle cx={60} cy={75.6} r={1.2} fill={ink} />
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M9 24l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 22l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M111 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
