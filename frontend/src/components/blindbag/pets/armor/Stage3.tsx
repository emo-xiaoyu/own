import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 毛仔皇形态（armor · 究极期）：人形觉醒的雷铠武者——
 * 背饰雷针五根呈扇形，胸甲雷纹张扬（紫板金雷章），
 * 右拳上举电弧成雷球，万雷角当空，脚下落雷法阵中央有闪电符文。
 */
export default function ArmorStage3({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#4a3800";
  const accent = "#7a4bd6";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe066" />
          <stop offset="1" stopColor="#e0a800" />
        </linearGradient>
        <linearGradient id={`${uid}-plate`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4c93d" />
          <stop offset="1" stopColor="#c99200" />
        </linearGradient>
        <radialGradient id={`${uid}-orb`} cx="0.35" cy="0.3" r="1">
          <stop offset="0" stopColor="#fffbe6" />
          <stop offset="1" stopColor="#b98af2" />
        </radialGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      {/* 落雷法阵（中央闪电符文） */}
      <g className="pt-fx-rune" stroke={accent} fill="none" opacity={0.65}>
        <ellipse cx={60} cy={110} rx={38} ry={9} strokeWidth={2} strokeDasharray="6 7" />
        <ellipse cx={60} cy={110} rx={25} ry={6} strokeWidth={1.4} strokeDasharray="3 5" />
        <path d="M57.5 103h6.5l-3.5 4.5h5.5l-9.5 10 2.5 -6h-5z" fill={accent} stroke="none" opacity={0.95} />
      </g>
      <PetShadow cx={60} cy={110} rx={30} />

      <g className="pt-root" filter={shiny ? `url(#${uid}-hue) drop-shadow(0 0 9px ${accent}99)` : `drop-shadow(0 0 9px ${accent}99)`}>
        {/* 环绕电弧光粒 */}
        <g className="pt-fx-orbit" fill="#b98af2" stroke="none">
          <circle cx={16} cy={56} r={2.6} opacity={0.85} />
          <circle cx={104} cy={46} r={2.2} opacity={0.7} />
          <circle cx={102} cy={86} r={1.8} opacity={0.6} />
          <circle cx={18} cy={30} r={1.6} opacity={0.5} />
        </g>
        <g className="pt-fx-orbit" fill="none" stroke={accent} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" opacity={0.8}>
          <path d="M108 62l4 6h-2.4l4 6" />
          <path d="M10 78l4 -6h-2.4l4 -6" />
        </g>

        <g className="pt-body">
          {/* 背饰雷针五根（扇形） */}
          <g className="pt-tail">
            <path d="M40 63L24 36l7 -2L48 61z" fill={`url(#${uid}-plate)`} stroke={ink} strokeWidth={2.1} strokeLinejoin="round" />
            <path d="M48 60L40 22l7 -1L56 58z" fill={`url(#${uid}-plate)`} stroke={ink} strokeWidth={2.1} strokeLinejoin="round" />
            <path d="M57 58L55 15l7 0L65 57z" fill={`url(#${uid}-plate)`} stroke={ink} strokeWidth={2.1} strokeLinejoin="round" />
            <path d="M66 59L74 22l7 1L72 60z" fill={`url(#${uid}-plate)`} stroke={ink} strokeWidth={2.1} strokeLinejoin="round" />
            <path d="M73 62L88 36l6 3L79 65z" fill={`url(#${uid}-plate)`} stroke={ink} strokeWidth={2.1} strokeLinejoin="round" />
            <g fill={accent} stroke={ink} strokeWidth={1.2}>
              <circle cx={25.5} cy={35} r={2} />
              <circle cx={42} cy={21.5} r={2} />
              <circle cx={59.5} cy={15} r={2.2} />
              <circle cx={76} cy={23} r={2} />
              <circle cx={89} cy={37.5} r={2} />
            </g>
          </g>

          {/* 雷铠双腿 */}
          <path d="M52 94q-2 7 -2 12" fill="none" stroke="#e0a800" strokeWidth={7} strokeLinecap="round" />
          <path d="M68 94q2 7 2 12" fill="none" stroke="#e0a800" strokeWidth={7} strokeLinecap="round" />
          <ellipse cx={49} cy={107} rx={7} ry={4.5} fill="#6a3cc8" stroke={ink} strokeWidth={2.5} />
          <ellipse cx={71} cy={107} rx={7} ry={4.5} fill="#6a3cc8" stroke={ink} strokeWidth={2.5} />
          <path d="M45.5 108.5l3 -3M68.5 108.5l3 -3" stroke="#fff7d1" strokeWidth={1.4} strokeLinecap="round" opacity={0.8} />

          {/* 雷铠躯干 */}
          <path
            d="M45 96v-14a15 15 0 0 1 30 0v14z"
            fill={`url(#${uid}-body)`}
            stroke={ink}
            strokeWidth={3.1}
            strokeLinejoin="round"
          />
          {/* 胸甲紫板 + 张扬雷纹（金雷章） */}
          <path d="M53 79h14l3 14h-20z" fill="#6a3cc8" stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
          <path d="M58 81.5l6.5 0 -4 5 5.5 0 -8.5 9 2 -5.5h-4z" fill="#ffd93d" stroke="none" opacity={0.95} />
          <path d="M47 92q13 5 26 0" fill="none" stroke={ink} strokeWidth={2} opacity={0.5} />
          {/* 躯干侧雷刻线 */}
          <path d="M49 84l3.5 4.5 -2.5 1 3.5 4.5" fill="none" stroke="#fff7d1" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />

          {/* 左臂雷拳（下垂带小电弧） */}
          <g className="pt-limb-l">
            <path d="M44 72q-11 5 -13 15" fill="none" stroke="#e0a800" strokeWidth={6} strokeLinecap="round" />
            <circle cx={31} cy={89} r={6.5} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={2.6} />
            <path d="M27 87h8" stroke={ink} strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
            <g fill="none" stroke={accent} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <path d="M25 82l-5 2 2 3.5 -5 2" />
            </g>
          </g>

          {/* 右臂雷拳（上举，雷球电弧） */}
          <g className="pt-limb-r">
            <path d="M76 72q12 -6 14 -18" fill="none" stroke="#e0a800" strokeWidth={6} strokeLinecap="round" />
            <circle cx={91} cy={47} r={12} fill={`url(#${uid}-orb)`} opacity={0.35} stroke="none" />
            <g fill="none" stroke={accent} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <path d="M84 36l7 -8 -3.5 -1 6 -8" />
              <path d="M99 54l8 -3 -2.5 6 8 -3.5" />
              <path d="M79 50l-7 2 3 4 -7 2.5" />
            </g>
            <circle cx={91} cy={45} r={16} fill="none" stroke={accent} strokeWidth={1.6} strokeDasharray="4 6" opacity={0.75} />
            <circle cx={91} cy={47} r={7.5} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={2.7} />
            <path d="M87 45h8" stroke={ink} strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
            <circle cx={93} cy={32} r={1.5} fill="#ffd93d" stroke="none" />
          </g>

          {/* 肩甲电球（身份锚点：黄紫配色） */}
          <ellipse cx={42} cy={70} rx={8.5} ry={6} fill="#6a3cc8" stroke={ink} strokeWidth={2.4} transform="rotate(-20 42 70)" />
          <circle cx={40} cy={64.5} r={5} fill="none" stroke="#b98af2" strokeWidth={1.2} opacity={0.7} />
          <circle cx={40} cy={64.5} r={3} fill={`url(#${uid}-orb)`} stroke={ink} strokeWidth={1.6} />
          <ellipse cx={78} cy={70} rx={8.5} ry={6} fill="#6a3cc8" stroke={ink} strokeWidth={2.4} transform="rotate(20 78 70)" />
          <circle cx={80} cy={64.5} r={5} fill="none" stroke="#b98af2" strokeWidth={1.2} opacity={0.7} />
          <circle cx={80} cy={64.5} r={3} fill={`url(#${uid}-orb)`} stroke={ink} strokeWidth={1.6} />

          {/* 颈部绒毛领（身份锚点） */}
          <g fill="#e0a800" stroke={ink} strokeWidth={1.6} strokeLinejoin="round">
            <path d="M44 70l-4 -5 6 1z" />
            <path d="M52 67l-2 -6 5 2z" />
            <path d="M68 67l2 -6 -5 2z" />
            <path d="M76 70l4 -5 -6 1z" />
          </g>

          {/* 头 + 头盔 + 万雷角 */}
          <g className="pt-head">
            <circle cx={60} cy={40} r={20} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3.1} />
            <path d="M40 41q0 -23 20 -23t20 23q-7 -6 -20 -6t-20 6z" fill="#6a3cc8" stroke={ink} strokeWidth={2.7} strokeLinejoin="round" />
            <path d="M43 34q17 -10 34 0" fill="none" stroke="#ffd93d" strokeWidth={1.6} opacity={0.85} />
            {/* 万雷角：中角 + 双侧角 */}
            <path d="M60 16q-2 -8 3 -13q5 4 2 13z" fill={accent} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
            <path d="M45 20q-6 -6 -5 -12q6 2 9 9z" fill={accent} stroke={ink} strokeWidth={2} strokeLinejoin="round" />
            <path d="M75 20q6 -6 5 -12q-6 2 -9 9z" fill={accent} stroke={ink} strokeWidth={2} strokeLinejoin="round" />
            <circle cx={63} cy={6} r={1.6} fill="#ffd93d" stroke={ink} strokeWidth={1} />
            {/* 颊边战损（从毛仔王带上来的） */}
            <g stroke={ink} strokeWidth={1.5} strokeLinecap="round" opacity={0.7}>
              <path d="M71 50l4.5 -3.5" />
              <path d="M72.5 52.5l4.5 -3" />
            </g>
            <Seasonal season={season} x={92} y={30} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={45}
              eyeDX={9}
              eyeR={6.8}
              mouthY={56}
              mouthW={12}
              pupil="star"
              ink={ink}
              mouthBase="fang"
              cheek="#ffab5e"
              freckles
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 24l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M112 30l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M110 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
