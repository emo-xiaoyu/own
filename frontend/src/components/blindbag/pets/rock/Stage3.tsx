import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 石板皇形态（rock · 究极期）：人形觉醒的岩之魔像——
 * 双臂化作四段浮岩巨拳（拳与臂分离悬浮！），肩部双浮岩环，
 * 发光裂纹的岩石胸铠纹章、岩石巨拳一垂一举、头顶山尖、
 * 脚下双圈地脉法阵 + 更多的环绕浮游碎石，身上苔藓化为青草。
 */
export default function RockStage3({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#4a3820";
  const glow = "drop-shadow(0 0 9px #8bc34a99)";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-slab`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d3b283" />
          <stop offset="1" stopColor="#9c7a4a" />
        </linearGradient>
        <linearGradient id={`${uid}-rock2`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9ad7e" />
          <stop offset="1" stopColor="#8a6a3e" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      {/* 地脉法阵（双圈） */}
      <g className="pt-fx-rune" stroke="#8bc34a" fill="none" opacity={0.6}>
        <ellipse cx={60} cy={110} rx={40} ry={9} strokeWidth={2} strokeDasharray="6 7" />
        <ellipse cx={60} cy={110} rx={31} ry={6.8} strokeWidth={1.1} opacity={0.8} />
        <ellipse cx={60} cy={110} rx={24} ry={5.2} strokeWidth={1.4} strokeDasharray="3 5" />
        <g fill="#c6de76" stroke="none" opacity={0.9}>
          <circle cx={30} cy={107} r={1.3} />
          <circle cx={90} cy={107} r={1.3} />
          <circle cx={60} cy={102} r={1.1} />
        </g>
      </g>
      <PetShadow cx={60} cy={110} rx={32} />

      <g className="pt-root" style={{ filter: shiny ? `url(#${uid}-hue) ${glow}` : glow }}>
        {/* 环绕浮游碎石（更多） */}
        <g className="pt-fx-orbit" fill="#a8895c" stroke={ink} strokeWidth={1.5} strokeLinejoin="round">
          <path d="M12 54l5 -3 4 3 -1 5 -6 1z" opacity={0.85} />
          <path d="M104 40l4 -2 3 3 -2 4 -5 -1z" opacity={0.7} />
          <path d="M100 82l4 -1 3 3 -3 3 -4 -2z" opacity={0.6} />
          <path d="M16 30l4 -2 3 2 -1 4 -5 0z" opacity={0.5} />
          <path d="M97 15l4 -2 3 2.5 -1.5 4 -5 -0.5z" opacity={0.5} />
          <path d="M11 84l4.5 -2 3.5 2.5 -2 4 -5.5 -1z" opacity={0.55} />
        </g>

        {/* 拳风地脉特效 + 浮岩悬浮微光 */}
        <g className="pt-fx" stroke="#8bc34a" strokeWidth={1.8} strokeLinecap="round" fill="none" opacity={0.85}>
          <path d="M108 24l3 -3" />
          <path d="M104 18l2 -3" />
          <path d="M112 44l3 -1" />
        </g>
        <g className="pt-fx" stroke="#8bc34a" strokeWidth={1.4} strokeLinecap="round" fill="none" opacity={0.8}>
          {/* 右臂浮岩间隙微光 */}
          <path d="M91 55.8v2.2" />
          <path d="M94.5 56.5l0.8 1.8" />
          <path d="M93 44v2" />
          <path d="M89.5 44.5l-0.8 1.8" />
          {/* 左臂浮岩间隙微光 */}
          <path d="M33.5 89.5v2.2" />
          <path d="M30 90l-1 1.8" />
          <path d="M30 101.5v2" />
          <path d="M33.5 102l0.8 1.6" />
        </g>
        {/* 肩部双浮岩环 */}
        <g className="pt-fx" fill="none" stroke="#8bc34a" opacity={0.75}>
          <ellipse cx={34} cy={70} rx={17} ry={12} strokeWidth={1.6} strokeDasharray="4.5 4" transform="rotate(-18 34 70)" />
          <ellipse cx={86} cy={70} rx={17} ry={12} strokeWidth={1.6} strokeDasharray="4.5 4" transform="rotate(18 86 70)" />
        </g>
        <g fill="#a8895c" stroke={ink} strokeWidth={1.4} strokeLinejoin="round">
          <path d="M20 57l4 -2.5 3.5 2 -1 4 -5 0.5z" opacity={0.8} />
          <path d="M94 56.5l4 -2.5 3.5 2 -1 4 -5 0.5z" opacity={0.8} />
        </g>

        <g className="pt-body">
          {/* 岩腿 + 石墩脚 */}
          <g className="pt-limb-l">
            <path d="M50 96v10" fill="none" stroke={ink} strokeWidth={13} strokeLinecap="round" />
            <path d="M50 96v10" fill="none" stroke="#b89a6c" strokeWidth={8.5} strokeLinecap="round" />
            <rect x={38} y={103} width={19} height={9} rx={4.5} fill="#9c7a4a" stroke={ink} strokeWidth={2.7} />
            <path d="M44 107.5h6" stroke={ink} strokeWidth={1.4} opacity={0.5} strokeLinecap="round" fill="none" />
          </g>
          <g className="pt-limb-r">
            <path d="M70 96v10" fill="none" stroke={ink} strokeWidth={13} strokeLinecap="round" />
            <path d="M70 96v10" fill="none" stroke="#b89a6c" strokeWidth={8.5} strokeLinecap="round" />
            <rect x={63} y={103} width={19} height={9} rx={4.5} fill="#9c7a4a" stroke={ink} strokeWidth={2.7} />
            <path d="M70 107.5h6" stroke={ink} strokeWidth={1.4} opacity={0.5} strokeLinecap="round" fill="none" />
          </g>

          {/* 左臂：四段浮岩 + 下垂巨拳（拳与臂分离悬浮） */}
          <g className="pt-limb-l">
            <rect x={27} y={79} width={13.5} height={9.5} rx={4.5} fill={`url(#${uid}-rock2)`} stroke={ink} strokeWidth={2.6} transform="rotate(10 33.7 83.7)" />
            <path d="M31 81.5q2.5 -2 5 -1" fill="none" stroke={ink} strokeWidth={1.4} opacity={0.6} strokeLinecap="round" />
            <rect x={24.5} y={91.5} width={12.5} height={9} rx={4.5} fill={`url(#${uid}-rock2)`} stroke={ink} strokeWidth={2.6} transform="rotate(-8 30.7 96)" />
            <path d="M28 94.5q2.5 -2 5 -0.5" fill="none" stroke={ink} strokeWidth={1.4} opacity={0.6} strokeLinecap="round" />
            <rect x={19} y={102.5} width={20} height={13} rx={6.5} fill={`url(#${uid}-rock2)`} stroke={ink} strokeWidth={2.9} />
            <path d="M24.5 108q3 -3 6 0M32.5 108q3 -3 6 0" fill="none" stroke={ink} strokeWidth={1.7} opacity={0.6} strokeLinecap="round" />
          </g>

          {/* 岩石胸铠躯干（纹章内框 + 更亮裂纹） */}
          <path
            d="M42 98V78Q42 68 52 66L68 66Q78 68 78 78V98Z"
            fill={`url(#${uid}-slab)`}
            stroke={ink}
            strokeWidth={3.1}
            strokeLinejoin="round"
          />
          <rect x={50} y={72} width={20} height={20} rx={5} fill={`url(#${uid}-rock2)`} stroke={ink} strokeWidth={2.4} />
          <rect x={52.4} y={74.4} width={15.2} height={15.2} rx={3.4} fill="none" stroke="#8bc34a" strokeWidth={1.2} opacity={0.55} />
          {/* 胸铠发光裂纹（accent，白芯提亮） */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <g stroke="#8bc34a" strokeWidth={3.8} opacity={0.45}>
              <path d="M53 78l4 3 4 -3 3 3" />
              <path d="M55 86l3 2 3 -2" />
            </g>
            <g stroke="#a2d45e" strokeWidth={1.8}>
              <path d="M53 78l4 3 4 -3 3 3" />
              <path d="M55 86l3 2 3 -2" />
            </g>
            <g stroke="#eef7cf" strokeWidth={0.9} opacity={0.95}>
              <path d="M53 78l4 3 4 -3 3 3" />
              <path d="M55 86l3 2 3 -2" />
            </g>
          </g>

          {/* 岩石披肩 */}
          <path
            d="M38 70Q60 58 82 70L82 76Q60 66 38 76Z"
            fill={`url(#${uid}-rock2)`}
            stroke={ink}
            strokeWidth={2.7}
            strokeLinejoin="round"
          />
          <path d="M44 65.5q10 -4 22 -1.5" fill="none" stroke="#e2cba2" strokeWidth={1.5} strokeLinecap="round" opacity={0.7} />

          {/* 巨岩肩甲 */}
          <ellipse cx={34} cy={70} rx={12.5} ry={10.5} fill={`url(#${uid}-rock2)`} stroke={ink} strokeWidth={2.9} />
          <path d="M27 65q4 3 3 7" fill="none" stroke="#e2cba2" strokeWidth={1.6} opacity={0.8} strokeLinecap="round" />
          <ellipse cx={86} cy={70} rx={12.5} ry={10.5} fill={`url(#${uid}-rock2)`} stroke={ink} strokeWidth={2.9} />
          <path d="M93 65q-4 3 -3 7" fill="none" stroke="#e2cba2" strokeWidth={1.6} opacity={0.8} strokeLinecap="round" />

          {/* 右臂：四段浮岩 + 高举巨拳（拳与臂分离悬浮） */}
          <g className="pt-limb-r">
            <rect x={83.5} y={59} width={13.5} height={9.5} rx={4.5} fill={`url(#${uid}-rock2)`} stroke={ink} strokeWidth={2.6} transform="rotate(-10 90.2 63.7)" />
            <path d="M88 61.5q2.5 -2 5 -1" fill="none" stroke={ink} strokeWidth={1.4} opacity={0.6} strokeLinecap="round" />
            <rect x={86.5} y={46} width={12.5} height={9} rx={4.5} fill={`url(#${uid}-rock2)`} stroke={ink} strokeWidth={2.6} transform="rotate(-14 92.7 50.5)" />
            <path d="M90 48.5q2.5 -2 5 -0.5" fill="none" stroke={ink} strokeWidth={1.4} opacity={0.6} strokeLinecap="round" />
            <g transform="rotate(-10 94.5 35.5)">
              <rect x={84} y={27.5} width={21} height={16} rx={7.5} fill={`url(#${uid}-rock2)`} stroke={ink} strokeWidth={2.9} />
              <path d="M89 33q3 -3 6 0M97 33q3 -3 6 0" fill="none" stroke={ink} strokeWidth={1.7} opacity={0.6} strokeLinecap="round" />
              <path d="M87 30.5q3 -2.5 6 -1.5" fill="none" stroke="#e2cba2" strokeWidth={1.5} opacity={0.8} strokeLinecap="round" />
            </g>
          </g>

          {/* 头 + 山尖 */}
          <g className="pt-head">
            {/* 头顶小山尖（画在头后） */}
            <path
              d="M45 26L54 6L58 11L63 4L75 26Q60 20 45 26Z"
              fill={`url(#${uid}-rock2)`}
              stroke={ink}
              strokeWidth={2.7}
              strokeLinejoin="round"
            />
            <path d="M55.5 9.5l3 -3.5" stroke="#e2cba2" strokeWidth={1.4} opacity={0.8} strokeLinecap="round" fill="none" />
            <circle cx={60} cy={40} r={20} fill={`url(#${uid}-slab)`} stroke={ink} strokeWidth={3.1} />
            {/* 苔藓变草 */}
            <g fill="none" stroke="#5e8c2e" strokeWidth={1.7} strokeLinecap="round">
              <path d="M42 30q-3 -5 -1 -9" />
              <path d="M46 27q-1 -5 2 -8" />
              <path d="M78 32q3 -5 1 -9" />
            </g>
            <ellipse cx={46} cy={47} rx={4.5} ry={2.6} fill="#8bc34a" stroke="#5e8c2e" strokeWidth={1.3} opacity={0.9} />
            <Seasonal season={season} x={88} y={57} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={42}
              eyeDX={10}
              eyeR={7.2}
              mouthY={54}
              mouthW={14}
              pupil="round"
              ink={ink}
              mouthBase="smile"
            />
          </g>

          {/* 肩甲上的草簇 */}
          <g fill="none" stroke="#5e8c2e" strokeWidth={1.7} strokeLinecap="round">
            <path d="M30 63q-2 -5 1 -8" />
            <path d="M90 63q2 -5 -1 -8" />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 24l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 60l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M112 98l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
