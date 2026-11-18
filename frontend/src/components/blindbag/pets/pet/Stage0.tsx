import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 橘喵（pet · 幼崽期）：光系 · 兽型 —— 圣兽/光狮原型致敬的起点。
 * 坐姿小橘猫：两道条纹、粉鼻子、向右卷起的小尾巴。
 * 身份锚点（贯穿四阶）：颈饰——幼崽期只是拾来的一根红绳，金铃要在成长期才挂上。
 */
export default function PetStage0({ mood = "normal", shiny = false, season }: PetProps) {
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

      <PetShadow cx={60} cy={106} rx={26} ry={5} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 光尘 */}
        <g className="pt-fx" fill="#ffdf8a" opacity={0.8} stroke="none">
          <circle cx={15} cy={44} r={2} />
          <circle cx={105} cy={52} r={2.4} />
          <circle cx={101} cy={30} r={1.6} />
          <circle cx={19} cy={72} r={1.2} />
        </g>

        <g className="pt-body">
          {/* 卷尾（双描边法：先墨线再填色，尾尖一道深纹） */}
          <g className="pt-tail">
            <path d="M78 92Q96 92 98 78Q99 68 90 66Q83 65 83 72" fill="none" stroke={ink} strokeWidth={10} strokeLinecap="round" />
            <path d="M78 92Q96 92 98 78Q99 68 90 66Q83 65 83 72" fill="none" stroke="#ffe89a" strokeWidth={6.5} strokeLinecap="round" />
            <path d="M97 78q1.5 -5 0.5 -9" fill="none" stroke="#e8b445" strokeWidth={6.5} strokeLinecap="round" opacity={0.9} />
          </g>

          {/* 坐姿身子 */}
          <ellipse cx={60} cy={82} rx={23} ry={19} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3} />
          <ellipse cx={60} cy={88} rx={12} ry={10} fill="#fff9e0" opacity={0.95} />
          {/* 两道条纹 */}
          <g fill="none" stroke="#e8b445" strokeWidth={4} strokeLinecap="round" opacity={0.9}>
            <path d="M44 68q16 7 32 0" />
            <path d="M47 76q13 6 26 0" />
          </g>
          {/* 胸前绒毛线 */}
          <path d="M55 96q5 3 10 0" fill="none" stroke={ink} strokeWidth={1.2} opacity={0.35} strokeLinecap="round" />

          {/* 前腿 */}
          <g className="pt-limb-l">
            <ellipse cx={50} cy={97} rx={6.5} ry={9} fill="#ffe89a" stroke={ink} strokeWidth={2.5} />
            <path d="M47.5 102v-2.5M52.5 102v-2.5" stroke={ink} strokeWidth={1.3} opacity={0.55} />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={70} cy={97} rx={6.5} ry={9} fill="#ffe89a" stroke={ink} strokeWidth={2.5} />
            <path d="M67.5 102v-2.5M72.5 102v-2.5" stroke={ink} strokeWidth={1.3} opacity={0.55} />
          </g>

          {/* 红绳颈饰（金铃的前身——身份锚点起点） */}
          <path d="M44 63Q60 71 76 63" fill="none" stroke="#e05a3a" strokeWidth={2.6} strokeLinecap="round" />
          <circle cx={60} cy={69.5} r={1.6} fill="#e05a3a" stroke={ink} strokeWidth={0.8} />

          {/* 耳朵 + 大头 */}
          <g className="pt-head">
            <path d="M42 28L38 12L56 22Z" fill="#ffe89a" stroke={ink} strokeWidth={2.8} strokeLinejoin="round" />
            <path d="M78 28L82 12L64 22Z" fill="#ffe89a" stroke={ink} strokeWidth={2.8} strokeLinejoin="round" />
            <path d="M44.5 23.5L42.5 16.5L51 21Z" fill="#ffb8c9" stroke="none" />
            <path d="M75.5 23.5L77.5 16.5L69 21Z" fill="#ffb8c9" stroke="none" />
            <circle cx={60} cy={42} r={21} fill={`url(#${uid}-head)`} stroke={ink} strokeWidth={3} />
            {/* 额头条纹起点（ future 王） */}
            <g fill="none" stroke="#e8b445" strokeWidth={2} strokeLinecap="round" opacity={0.8}>
              <path d="M55 25.5h10" />
              <path d="M53 30h14" />
            </g>
            {/* 腮边绒毛 */}
            <g fill="none" stroke={ink} strokeWidth={1.2} strokeLinecap="round" opacity={0.4}>
              <path d="M40 55l-2.5 3.5" />
              <path d="M80 55l2.5 3.5" />
            </g>
            <Seasonal season={season} x={87} y={38} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={44}
              eyeDX={9}
              eyeR={6.2}
              mouthY={55}
              mouthW={12}
              pupil="round"
              ink={ink}
              mouthBase="w"
            />
            {/* 粉鼻 */}
            <path d="M60 53.5L57.2 49.8L62.8 49.8Z" fill="#f4879b" stroke={ink} strokeWidth={1.4} strokeLinejoin="round" />
            {/* 胡须 */}
            <g fill="none" stroke={ink} strokeWidth={1.5} strokeLinecap="round" opacity={0.65}>
              <path d="M37 50h-9" />
              <path d="M38 55l-8 3" />
              <path d="M83 50h9" />
              <path d="M82 55l8 3" />
            </g>
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M13 30l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M106 26l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M108 92l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
