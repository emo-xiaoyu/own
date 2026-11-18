import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 豆苗（frog · 幼崽期）：生命系 · 兽型 · 花仙妖精的种子形态。
 * 圆滚滚小蛙——鼓眼睛顶在头上、大嘴咧到腮边，头顶冒一片嫩芽，颊边带腮红。
 * 细节锐化：叶脉、三趾线、眼包高光、侧身光泽、生命星尘闪点。
 */
export default function FrogStage0({ mood = "normal", shiny = false, season }: PetProps) {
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

      <PetShadow cx={60} cy={106} rx={27} ry={5} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 生命光点 + 星尘闪点 */}
        <g className="pt-fx" fill="#8fe6b4" opacity={0.75} stroke="none">
          <circle cx={16} cy={46} r={2} />
          <circle cx={105} cy={54} r={2.5} />
          <circle cx={100} cy={32} r={1.6} />
          <path d="M22 64l0.7 1.6 1.6 0.7-1.6 0.7-0.7 1.6-0.7-1.6-1.6-0.7 1.6-0.7z" fill="#ffd93d" opacity={0.9} />
        </g>

        <g className="pt-body">
          {/* 鼓眼睛的眼包（画在身体后面，露出上半） */}
          <circle cx={46} cy={54} r={8} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={2.8} />
          <circle cx={74} cy={54} r={8} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={2.8} />
          {/* 眼包顶缘高光 */}
          <path
            d="M41 49.5q2 -2.8 5 -3.2M69 49.5q2 -2.8 5 -3.2"
            fill="none"
            stroke="#d9f7e6"
            strokeWidth={1.6}
            strokeLinecap="round"
            opacity={0.9}
          />

          {/* 圆滚滚身子 */}
          <ellipse cx={60} cy={76} rx={27} ry={24} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3} />
          {/* 侧身光泽 */}
          <path d="M40 62q-3.2 8 -1.2 15.5" fill="none" stroke="#a5ecc7" strokeWidth={2} strokeLinecap="round" opacity={0.85} />
          {/* 肚皮 */}
          <ellipse cx={60} cy={88} rx={16} ry={12} fill="#e2fbef" opacity={0.95} />
          <path d="M52 92.5q8 5 16 0" fill="none" stroke="#bfe9d2" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />

          {/* 小前脚（三趾锐化） */}
          <g className="pt-limb-l">
            <ellipse cx={46} cy={101} rx={8} ry={4.5} fill="#7de0a8" stroke={ink} strokeWidth={2.5} />
            <path d="M42 102.5v-3M46 103v-3.2M50 102.5v-3" stroke={ink} strokeWidth={1.3} opacity={0.55} strokeLinecap="round" fill="none" />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={74} cy={101} rx={8} ry={4.5} fill="#7de0a8" stroke={ink} strokeWidth={2.5} />
            <path d="M70 102.5v-3M74 103v-3.2M78 102.5v-3" stroke={ink} strokeWidth={1.3} opacity={0.55} strokeLinecap="round" fill="none" />
          </g>

          {/* 头顶一片嫩芽（叶脉锐化） */}
          <g className="pt-head">
            <path d="M60 52v-9" fill="none" stroke={ink} strokeWidth={2.6} strokeLinecap="round" />
            <path d="M60 43q-11 -9 -18 -4q6 9 18 4z" fill="#8fe6b4" stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
            <path d="M58 42.5q-7 -4.5 -11.5 -4" fill="none" stroke={ink} strokeWidth={1.2} opacity={0.5} strokeLinecap="round" />
            <Seasonal season={season} x={86} y={44} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={52}
              eyeDX={14}
              eyeR={6}
              mouthY={74}
              mouthW={22}
              pupil="round"
              ink={ink}
              mouthBase="smile"
              cheek="#ff9d9d"
            />
            {/* 蛙鼻孔 */}
            <g fill={ink} opacity={0.6}>
              <circle cx={56} cy={64} r={0.9} />
              <circle cx={64} cy={64} r={0.9} />
            </g>
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M13 32l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M106 26l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M108 92l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
