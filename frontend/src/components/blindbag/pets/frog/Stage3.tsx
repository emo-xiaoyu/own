import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 豆苗皇（frog · 究极期）：人形觉醒的花之妖精——
 * 轻灵身形（身形略小）+ 花瓣裙，双足站立，背后四片半透明花瓣妖精翼，
 * 右手高举杖头盛放的生命花杖，左手指向天，头顶花冠，
 * 胸口花之纹章，脚下花瓣法阵 + 环绕花瓣光粒 + 通体生辉。
 */

/** 五瓣小花部件（花冠 / 纹章共用） */
function BloomDot({ x, y, s = 1, ink }: { x: number; y: number; s?: number; ink: string }) {
  const pts: Array<[number, number]> = [
    [0, -2.8],
    [2.66, -0.86],
    [1.65, 2.27],
    [-1.65, 2.27],
    [-2.66, -0.86],
  ];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g fill="#ffd93d" stroke={ink} strokeWidth={1.2}>
        {pts.map(([px, py], i) => (
          <circle key={i} cx={px} cy={py} r={2} />
        ))}
      </g>
      <circle r={1.3} fill="#e8a20a" stroke={ink} strokeWidth={0.9} />
    </g>
  );
}

const ACCENT = "#ffd93d";

export default function FrogStage3({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#14432a";
  const glow = `drop-shadow(0 0 9px ${ACCENT}99)`;
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-head`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9be8bd" />
          <stop offset="1" stopColor="#4cbd85" />
        </linearGradient>
        <linearGradient id={`${uid}-skirt`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdffff" />
          <stop offset="1" stopColor="#d7f3e3" />
        </linearGradient>
        <radialGradient id={`${uid}-bud`} cx="0.35" cy="0.3" r="1">
          <stop offset="0" stopColor="#fbfff0" />
          <stop offset="1" stopColor="#ffe98a" />
        </radialGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      {/* 花瓣法阵 */}
      <g className="pt-fx-rune" stroke="#ffd93d" fill="none" opacity={0.65}>
        <ellipse cx={60} cy={110} rx={38} ry={9} strokeWidth={2} strokeDasharray="6 7" />
        <ellipse cx={60} cy={110} rx={25} ry={6} strokeWidth={1.4} strokeDasharray="3 5" />
        <g fill="#ffb3c8" stroke="#d98ba6" strokeWidth={1.2} strokeLinejoin="round" opacity={0.9}>
          <path d="M57.5 100.5q3 -5.5 8.5 -5q-1 5.5 -7 6z" />
          <path d="M24.5 105.5q-6 -2 -8 -6.5q6.5 -0.5 9.5 4z" />
          <path d="M95.5 105.5q6 -2 8 -6.5q-6.5 -0.5 -9.5 4z" />
        </g>
      </g>
      <PetShadow cx={60} cy={110} rx={24} ry={4.5} />

      <g className="pt-root" style={{ filter: shiny ? `url(#${uid}-hue) ${glow}` : glow }}>
        {/* 环绕花瓣光粒 */}
        <g className="pt-fx-orbit" stroke="none">
          <path d="M0 0Q3.4 -3.8 6.8 -0.4Q3.4 3.6 0 0Z" transform="translate(11 48) rotate(-30)" fill="#ffd93d" opacity={0.85} />
          <path d="M0 0Q3.4 -3.8 6.8 -0.4Q3.4 3.6 0 0Z" transform="translate(103 40) rotate(40) scale(0.85)" fill="#ffb3c8" opacity={0.7} />
          <path d="M0 0Q3.4 -3.8 6.8 -0.4Q3.4 3.6 0 0Z" transform="translate(101 82) rotate(150) scale(0.72)" fill="#ffd93d" opacity={0.6} />
          <path d="M0 0Q3.4 -3.8 6.8 -0.4Q3.4 3.6 0 0Z" transform="translate(14 26) rotate(-120) scale(0.6)" fill="#ffb3c8" opacity={0.5} />
        </g>

        {/* 指天指尖星尘 + 杖头闪点 */}
        <g className="pt-fx" stroke="none">
          <path d="M36 20l0.8 1.9 1.9 0.8-1.9 0.8-0.8 1.9-0.8-1.9-1.9-0.8 1.9-0.8z" fill="#ffd93d" opacity={0.9} />
          <circle cx={106} cy={13} r={1.4} fill="#ffd93d" opacity={0.8} />
          <circle cx={85} cy={11} r={1.1} fill="#fff3d1" opacity={0.9} />
        </g>

        <g className="pt-body">
          {/* 妖精翼：四片半透明花瓣翼（画在身后） */}
          <g strokeLinejoin="round">
            {/* 上翼（大） */}
            <path d="M53 52Q36 44 30 25Q46 29 55 43Q54 48 53 52Z" fill="#dff5ea" opacity={0.62} stroke="#4cbd85" strokeWidth={2} />
            <path d="M67 52Q84 44 90 25Q74 29 65 43Q66 48 67 52Z" fill="#dff5ea" opacity={0.62} stroke="#4cbd85" strokeWidth={2} />
            <path d="M51 47Q44 39 37 30M69 47Q76 39 83 30" fill="none" stroke="#4cbd85" strokeWidth={1.2} opacity={0.55} strokeLinecap="round" />
            {/* 下翼（小，粉瓣） */}
            <path d="M51 60Q38 62 29 74Q43 72 51 65Z" fill="#ffd9ec" opacity={0.55} stroke="#e08bb0" strokeWidth={1.8} />
            <path d="M69 60Q82 62 91 74Q77 72 69 65Z" fill="#ffd9ec" opacity={0.55} stroke="#e08bb0" strokeWidth={1.8} />
            <path d="M50 63Q44 66 39 70M70 63Q76 66 81 70" fill="none" stroke="#e08bb0" strokeWidth={1} opacity={0.5} strokeLinecap="round" />
          </g>

          {/* 双足（轻灵细腿，双足站立） */}
          <g className="pt-limb-l">
            <path d="M53 90q-1.5 7 -1.5 12" fill="none" stroke="#2fa06a" strokeWidth={5.5} strokeLinecap="round" />
            <ellipse cx={50.5} cy={104.5} rx={6.5} ry={4} fill="#7de0a8" stroke={ink} strokeWidth={2.4} />
            <path d="M47.5 106v-2.2M51 106.5v-2.4M54.5 106v-2.2" stroke={ink} strokeWidth={1.1} opacity={0.6} strokeLinecap="round" fill="none" />
          </g>
          <g className="pt-limb-r">
            <path d="M67 90q1.5 7 1.5 12" fill="none" stroke="#2fa06a" strokeWidth={5.5} strokeLinecap="round" />
            <ellipse cx={69.5} cy={104.5} rx={6.5} ry={4} fill="#7de0a8" stroke={ink} strokeWidth={2.4} />
            <path d="M66.5 106v-2.2M70 106.5v-2.4M73.5 106v-2.2" stroke={ink} strokeWidth={1.1} opacity={0.6} strokeLinecap="round" fill="none" />
          </g>

          {/* 花瓣裙（三瓣裙摆） */}
          <path
            d="M48.5 66Q60 60.5 71.5 66L75 88.5Q68.5 84.5 67 86.5Q63.5 93 60 96Q56.5 93 53 86.5Q51.5 84.5 45 88.5Z"
            fill={`url(#${uid}-skirt)`}
            stroke={ink}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <path d="M53.5 68.5Q51.8 77 52.6 85.5M66.5 68.5Q68.2 77 67.4 85.5" fill="none" stroke={ink} strokeWidth={1.3} opacity={0.4} strokeLinecap="round" />
          <path d="M60 66V93.5" fill="none" stroke={ink} strokeWidth={1.2} opacity={0.3} strokeLinecap="round" />
          <g fill="#ffd93d" stroke={ink} strokeWidth={1.1}>
            <circle cx={60} cy={94.5} r={1.5} />
            <circle cx={46.5} cy={87.5} r={1.3} />
            <circle cx={73.5} cy={87.5} r={1.3} />
          </g>

          {/* 躯干花甲 + 胸口花之纹章 */}
          <path
            d="M52.5 51Q48 53 48 66L72 66Q72 53 67.5 51Q60 47.5 52.5 51Z"
            fill={`url(#${uid}-head)`}
            stroke={ink}
            strokeWidth={2.9}
            strokeLinejoin="round"
          />
          <path d="M52 55.5q-1.5 5 -1.5 9" fill="none" stroke="#a5ecc7" strokeWidth={1.6} strokeLinecap="round" opacity={0.85} />
          <BloomDot x={60} y={58.5} s={1.05} ink={ink} />
          {/* 领口叶 */}
          <path d="M54.5 50.5q-5 -1 -7 -5q5.5 0.5 7.5 3.5z" fill="#4db87e" stroke={ink} strokeWidth={1.6} strokeLinejoin="round" />
          <path d="M65.5 50.5q5 -1 7 -5q-5.5 0.5 -7.5 3.5z" fill="#6fce96" stroke={ink} strokeWidth={1.6} strokeLinejoin="round" />

          {/* 左臂指天（觉醒的一臂上举） */}
          <g className="pt-limb-l">
            <path d="M51 55Q43 49 41 39" fill="none" stroke="#2fa06a" strokeWidth={5} strokeLinecap="round" />
            <circle cx={40.8} cy={37} r={3.1} fill="#7de0a8" stroke={ink} strokeWidth={2.2} />
            <path d="M40.3 34.5L39.2 27.8" stroke={ink} strokeWidth={2.2} strokeLinecap="round" fill="none" />
          </g>

          {/* 右手举生命花杖（杖头大开花） */}
          <g className="pt-limb-r">
            <path d="M75.5 90L93 31" fill="none" stroke={ink} strokeWidth={4.4} strokeLinecap="round" />
            <path d="M75.5 90L93 31" fill="none" stroke="#3f8f5e" strokeWidth={2.8} strokeLinecap="round" />
            <path d="M69 55Q77 58 81.5 62.5" fill="none" stroke="#2fa06a" strokeWidth={5} strokeLinecap="round" />
            <circle cx={83} cy={64.5} r={3.3} fill="#7de0a8" stroke={ink} strokeWidth={2.4} />
            {/* 杖头盛放 大金花 */}
            <g className="pt-fx">
              <circle cx={95.5} cy={24.5} r={12.5} fill="none" stroke="#ffd93d" strokeWidth={1.5} strokeDasharray="3 5" opacity={0.7} />
            </g>
            <path d="M92.5 31q-5 -2 -6.5 -6q5 0 7 3.5z" fill="#4db87e" stroke={ink} strokeWidth={1.6} strokeLinejoin="round" />
            <path d="M93.5 31q5 -2 6.5 -6q-5 0 -7 3.5z" fill="#6fce96" stroke={ink} strokeWidth={1.6} strokeLinejoin="round" />
            <g fill="#ffd93d" stroke={ink} strokeWidth={1.7} strokeLinejoin="round">
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <ellipse key={a} cx={95.5} cy={18.3} rx={3.3} ry={5.4} transform={`rotate(${a} 95.5 24.5)`} />
              ))}
            </g>
            <circle cx={95.5} cy={24.5} r={3.3} fill={`url(#${uid}-bud)`} stroke={ink} strokeWidth={1.9} />
            <circle cx={94.3} cy={23.2} r={1.1} fill="#fff" opacity={0.95} />
          </g>

          {/* 头 + 鼓眼 + 花冠 */}
          <g className="pt-head">
            <circle cx={49} cy={29} r={6.3} fill={`url(#${uid}-head)`} stroke={ink} strokeWidth={2.5} />
            <circle cx={71} cy={29} r={6.3} fill={`url(#${uid}-head)`} stroke={ink} strokeWidth={2.5} />
            <path d="M45.5 25.5q2 -2.6 4.5 -2.9M70 25.5q2 -2.6 4.5 -2.9" fill="none" stroke="#d9f7e6" strokeWidth={1.3} strokeLinecap="round" opacity={0.9} />
            <circle cx={60} cy={38} r={15} fill={`url(#${uid}-head)`} stroke={ink} strokeWidth={3} />
            {/* 花冠 */}
            <BloomDot x={60} y={20.5} s={1} ink={ink} />
            <BloomDot x={51} y={23.5} s={0.78} ink={ink} />
            <BloomDot x={69} y={23.5} s={0.78} ink={ink} />
            <path d="M53 25.5q-4.5 -2 -6.5 -6q5 0.5 7 4z" fill="#4db87e" stroke={ink} strokeWidth={1.5} strokeLinejoin="round" />
            <path d="M67 25.5q4.5 -2 6.5 -6q-5 0.5 -7 4z" fill="#6fce96" stroke={ink} strokeWidth={1.5} strokeLinejoin="round" />
            <Seasonal season={season} x={91} y={58} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={29}
              eyeDX={11}
              eyeR={5.2}
              mouthY={40.5}
              mouthW={13}
              pupil="round"
              ink={ink}
              mouthBase="smile"
            />
            <g fill={ink} opacity={0.6}>
              <circle cx={56.5} cy={34} r={0.9} />
              <circle cx={63.5} cy={34} r={0.9} />
            </g>
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 22l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 26l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M111 98l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
