import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 豆苗兽（frog · 成长期）：长出蹲踞的蛙腿与粗壮后脚跟，
 * 头顶嫩芽展开成两片叶（叶脉锐化 + 新芽尖卷），背上还披了一片小荷叶。
 * 少年期人格：眼神更亮、腿部有光泽线，随时要蹦起来。
 */
export default function FrogStage1({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#14432a";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7de0a8" />
          <stop offset="1" stopColor="#2fa06a" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={107} rx={30} ry={5.5} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 生命光点 */}
        <g className="pt-fx" fill="#8fe6b4" opacity={0.75} stroke="none">
          <circle cx={13} cy={42} r={2.2} />
          <circle cx={107} cy={50} r={2.7} />
          <circle cx={103} cy={26} r={1.8} />
          <circle cx={15} cy={78} r={1.5} />
          <path d="M20 60l0.7 1.6 1.6 0.7-1.6 0.7-0.7 1.6-0.7-1.6-1.6-0.7 1.6-0.7z" fill="#ffd93d" opacity={0.9} />
        </g>

        <g className="pt-body">
          {/* 背后小荷叶披叶（边缘高光 + 叶脉） */}
          <g transform="translate(86 58) rotate(-30)">
            <path
              d="M0 -16Q16 -14 18 2Q12 16 -2 14Q-16 10 -14 -4Q-10 -12 0 -16Z"
              fill="#4db87e"
              stroke={ink}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
            <path d="M0 -13Q3 0 0 11" fill="none" stroke={ink} strokeWidth={1.3} opacity={0.5} />
            <path d="M-10 -8Q-2 -13 9 -11" fill="none" stroke="#bfe9d2" strokeWidth={1.5} strokeLinecap="round" opacity={0.85} />
          </g>

          {/* 蹲踞的蛙腿后脚跟（光泽锐化） */}
          <g className="pt-limb-l">
            <ellipse cx={36} cy={88} rx={12} ry={10} fill="#5ec896" stroke={ink} strokeWidth={2.8} />
            <path d="M30 82.5q-3 3 -3.5 6.5" fill="none" stroke="#a5ecc7" strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />
            <ellipse cx={34} cy={102} rx={10} ry={4.5} fill="#7de0a8" stroke={ink} strokeWidth={2.5} />
            <path d="M30 103.5v-3M34 104v-3M38 103.5v-3" stroke={ink} strokeWidth={1.3} opacity={0.55} strokeLinecap="round" fill="none" />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={84} cy={88} rx={12} ry={10} fill="#5ec896" stroke={ink} strokeWidth={2.8} />
            <path d="M90 82.5q3 3 3.5 6.5" fill="none" stroke="#a5ecc7" strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />
            <ellipse cx={86} cy={102} rx={10} ry={4.5} fill="#7de0a8" stroke={ink} strokeWidth={2.5} />
            <path d="M82 103.5v-3M86 104v-3M90 103.5v-3" stroke={ink} strokeWidth={1.3} opacity={0.55} strokeLinecap="round" fill="none" />
          </g>

          {/* 身子 */}
          <ellipse cx={60} cy={74} rx={26} ry={22} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3.1} />
          <ellipse cx={60} cy={84} rx={15} ry={11} fill="#e2fbef" opacity={0.95} />
          <path d="M53 87.5q7 4 14 0" fill="none" stroke="#bfe9d2" strokeWidth={1.5} strokeLinecap="round" opacity={0.9} />

          {/* 撑地的小前肢 */}
          <g className="pt-limb-l">
            <ellipse cx={44} cy={90} rx={5} ry={7} fill="#7de0a8" stroke={ink} strokeWidth={2.4} transform="rotate(15 44 90)" />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={76} cy={90} rx={5} ry={7} fill="#7de0a8" stroke={ink} strokeWidth={2.4} transform="rotate(-15 76 90)" />
          </g>

          {/* 头顶两片叶（叶脉 + 新芽尖卷） */}
          <g className="pt-head">
            <path d="M60 50v-9" fill="none" stroke={ink} strokeWidth={2.6} strokeLinecap="round" />
            <path d="M60 41q-10 -9 -17 -5q5 9 17 5z" fill="#8fe6b4" stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
            <path d="M60 41q10 -9 17 -5q-5 9 -17 5z" fill="#6fce96" stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
            <path d="M58 40.5q-7 -4.5 -11.5 -4M62 40.5q7 -4.5 11.5 -4" fill="none" stroke={ink} strokeWidth={1.2} opacity={0.5} strokeLinecap="round" />
            {/* 新芽尖卷（成长记号） */}
            <path d="M60 41q0 -4.5 3.5 -6" fill="none" stroke={ink} strokeWidth={1.7} strokeLinecap="round" />
            <path d="M63.5 35q3.5 -1.2 5.2 1.4q-3 1.6 -5.2 -1.4z" fill="#8fe6b4" stroke={ink} strokeWidth={1.5} strokeLinejoin="round" />
            <Seasonal season={season} x={90} y={42} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={48}
              eyeDX={14}
              eyeR={6.2}
              mouthY={72}
              mouthW={24}
              pupil="round"
              ink={ink}
              mouthBase="smile"
              cheek="#ff9d9d"
            />
            <g fill={ink} opacity={0.6}>
              <circle cx={56} cy={62} r={0.9} />
              <circle cx={64} cy={62} r={0.9} />
            </g>
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M11 28l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M108 24l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M109 94l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
