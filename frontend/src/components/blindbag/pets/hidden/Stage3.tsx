import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 时之齿轮皇形态（hidden · 究极期）：人形觉醒的时空主宰——
 * 金色铠甲身、背后一大一小前后错位的双环时轮、右手时之权杖金环头（内十字），
 * 左手悬空金沙漏（悬浮粒子），头顶五芒日冕金冠，脚下带十二刻度的星尘法阵。
 */
export default function HiddenStage3({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#4a3208";
  const accent = "#fff7d1";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-armor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd66e" />
          <stop offset="1" stopColor="#c8932a" />
        </linearGradient>
        <linearGradient id={`${uid}-head`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3d1" />
          <stop offset="1" stopColor="#f0c95e" />
        </linearGradient>
        <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff8e6" />
          <stop offset="1" stopColor="#ffe9a8" />
        </linearGradient>
        <radialGradient id={`${uid}-bob`} cx="0.35" cy="0.3" r="1">
          <stop offset="0" stopColor="#fffbe6" />
          <stop offset="1" stopColor="#e0b23a" />
        </radialGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      {/* 星尘法阵（外圈十二刻度） */}
      <g className="pt-fx-rune" stroke="#ffd66e" fill="none" opacity={0.65}>
        <ellipse cx={60} cy={110} rx={43} ry={10} strokeWidth={1.2} strokeDasharray="2 4" opacity={0.7} />
        <g strokeWidth={1.3}>
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * 30 * Math.PI) / 180;
            const x1 = 60 + 43 * Math.cos(a);
            const y1 = 110 + 10 * Math.sin(a);
            const x2 = 60 + 38.5 * Math.cos(a);
            const y2 = 110 + 8.6 * Math.sin(a);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
          })}
        </g>
        <ellipse cx={60} cy={110} rx={38} ry={9} strokeWidth={2} strokeDasharray="6 7" />
        <ellipse cx={60} cy={110} rx={25} ry={6} strokeWidth={1.4} strokeDasharray="3 5" />
        <g fill="#ffd66e" stroke="none" opacity={0.9}>
          <circle cx={38} cy={110} r={1.4} />
          <circle cx={82} cy={110} r={1.4} />
          <circle cx={60} cy={101.5} r={1.2} />
        </g>
      </g>
      <PetShadow cx={60} cy={110} rx={30} />

      <g className="pt-root" filter={shiny ? `url(#${uid}-hue) drop-shadow(0 0 9px ${accent}99)` : `drop-shadow(0 0 9px ${accent}99)`}>
        {/* 环绕金沙光粒 */}
        <g className="pt-fx-orbit" fill="#ffd66e" stroke="none">
          <circle cx={16} cy={58} r={2.6} opacity={0.85} />
          <circle cx={104} cy={44} r={2.2} opacity={0.7} />
          <circle cx={102} cy={84} r={1.8} opacity={0.6} />
          <circle cx={18} cy={32} r={1.6} opacity={0.5} />
        </g>

        <g className="pt-body">
          {/* 背后双环时轮：一大在后、一小在前错位 */}
          <g className="pt-tail">
            {/* 大环（后） */}
            <g fill="#d8a93a" stroke={ink} strokeWidth={1.1}>
              {Array.from({ length: 12 }, (_, i) => (
                <rect key={i} x={60} y={11.5} width={4} height={6.5} rx={1.5} transform={`rotate(${i * 30} 62 46)`} />
              ))}
            </g>
            <circle cx={62} cy={46} r={30} fill="none" stroke="#c8932a" strokeWidth={3.5} />
            <circle cx={62} cy={46} r={22} fill="none" stroke="#ffd66e" strokeWidth={2.2} strokeDasharray="5 6" opacity={0.85} />
            <path d="M62 16v60" fill="none" stroke="#c8932a" strokeWidth={2.2} strokeLinecap="round" opacity={0.8} />
            <path d="M32 46h60" fill="none" stroke="#c8932a" strokeWidth={2.2} strokeLinecap="round" opacity={0.8} />
            {/* 小环（前，错位咬合） */}
            <g fill="#d8a93a" stroke={ink} strokeWidth={1}>
              {Array.from({ length: 8 }, (_, i) => (
                <rect key={i} x={31.3} y={4.5} width={3.4} height={5.5} rx={1.3} transform={`rotate(${i * 45} 33 19)`} />
              ))}
            </g>
            <circle cx={33} cy={19} r={12} fill="none" stroke="#c8932a" strokeWidth={2.8} />
            <circle cx={33} cy={19} r={8.5} fill="none" stroke="#ffd66e" strokeWidth={1.6} strokeDasharray="3 4" opacity={0.85} />
            <circle cx={33} cy={19} r={2.4} fill="#c8932a" stroke={ink} strokeWidth={1.2} />
            <circle cx={32.2} cy={18.2} r={0.8} fill="#fff" stroke="none" opacity={0.9} />
          </g>

          {/* 右手时之权杖（画在身后，杖头金环 + 内十字） */}
          <g className="pt-limb-r">
            <path d="M78 74q10 -4 15 -13" fill="none" stroke="#c8932a" strokeWidth={5.5} strokeLinecap="round" />
            <path d="M86 90L102 30" fill="none" stroke="#a87a1e" strokeWidth={4} strokeLinecap="round" />
            <circle cx={85} cy={92} r={3.5} fill="#d8a93a" stroke={ink} strokeWidth={1.8} />
            <circle cx={103} cy={26} r={12.5} fill="none" stroke="#ffd66e" strokeWidth={1.2} strokeDasharray="2 4" opacity={0.55} />
            <circle cx={103} cy={26} r={9} fill="none" stroke="#ffd66e" strokeWidth={4} />
            {/* 金环内十字 */}
            <path d="M103 20.5v11M97.5 26h11" fill="none" stroke="#fff6df" strokeWidth={2} strokeLinecap="round" />
            <g stroke="#ffd66e" strokeWidth={2} strokeLinecap="round">
              <path d="M103 14.5v4" />
              <path d="M103 33.5v4" />
              <path d="M91.5 26h4" />
              <path d="M110.5 26h4" />
            </g>
            <circle cx={93} cy={61} r={5} fill="#ffd66e" stroke={ink} strokeWidth={2.4} />
            <circle cx={100.5} cy={23} r={1.7} fill="#fff" stroke="none" opacity={0.95} />
          </g>

          {/* 金铠双腿 */}
          <path d="M52 94q-2 7 -2 12" fill="none" stroke="#c8932a" strokeWidth={7} strokeLinecap="round" />
          <path d="M68 94q2 7 2 12" fill="none" stroke="#c8932a" strokeWidth={7} strokeLinecap="round" />
          <ellipse cx={49} cy={107} rx={7} ry={4.5} fill="#a87a1e" stroke={ink} strokeWidth={2.5} />
          <ellipse cx={71} cy={107} rx={7} ry={4.5} fill="#a87a1e" stroke={ink} strokeWidth={2.5} />
          <path d="M44 106.5h10M66 106.5h10" stroke="#ffd66e" strokeWidth={1.4} opacity={0.8} />

          {/* 金铠躯干 */}
          <path
            d="M45 96v-14a15 15 0 0 1 30 0v14z"
            fill={`url(#${uid}-armor)`}
            stroke={ink}
            strokeWidth={3.1}
            strokeLinejoin="round"
          />
          <path d="M45 91q15 5 30 0" fill="none" stroke={ink} strokeWidth={2} opacity={0.45} />
          {/* 沙漏纹章 */}
          <g stroke={ink} strokeWidth={1.7} strokeLinejoin="round">
            <path d="M55 76h10l-5 6z" fill="#fff6df" />
            <path d="M55 88h10l-5 -6z" fill="#fff6df" />
          </g>

          {/* 左臂 + 悬空金沙漏（悬浮粒子） */}
          <g className="pt-limb-l">
            <path d="M44 74q-10 5 -13 15" fill="none" stroke="#c8932a" strokeWidth={5.5} strokeLinecap="round" />
            <circle cx={31} cy={89} r={5} fill="#ffd66e" stroke={ink} strokeWidth={2.4} />
            {/* 悬浮金沙漏（离掌悬空） */}
            <ellipse cx={27} cy={80} rx={9} ry={2} fill="#ffd66e" opacity={0.25} stroke="none" />
            <rect x={20.5} y={64} width={13} height={3.2} rx={1.5} fill="#c8932a" stroke={ink} strokeWidth={1.7} />
            <rect x={20.5} y={77} width={13} height={3.2} rx={1.5} fill="#c8932a" stroke={ink} strokeWidth={1.7} />
            <circle cx={27} cy={69.7} r={4.6} fill={`url(#${uid}-glass)`} stroke={ink} strokeWidth={1.7} />
            <circle cx={27} cy={74.7} r={4.6} fill={`url(#${uid}-glass)`} stroke={ink} strokeWidth={1.7} />
            <path d="M23.5 74.4a3.6 3.6 0 0 0 7 0z" fill="#ffd66e" stroke="none" />
            <path d="M27 71v3" stroke="#ffd66e" strokeWidth={1.4} strokeDasharray="1.6 1.8" strokeLinecap="round" />
            {/* 悬浮粒子四颗 */}
            <g fill="#ffd66e" stroke="none">
              <circle cx={17} cy={70} r={1.4} />
              <circle cx={37} cy={67} r={1.2} />
            </g>
            <circle cx={21.5} cy={60} r={1.1} fill="#fff3d1" stroke="none" opacity={0.9} />
            <circle cx={33.5} cy={82} r={1.3} fill="#ffd66e" stroke="none" opacity={0.85} />
          </g>

          {/* 齿轮颈甲 */}
          <g fill="#d8a93a" stroke={ink} strokeWidth={1.5} strokeLinejoin="round">
            <path d="M44 69l-4 -5 6 1z" />
            <path d="M52 66l-2 -6 5 1.5z" />
            <path d="M68 66l2 -6 -5 1.5z" />
            <path d="M76 69l4 -5 -6 1z" />
          </g>

          {/* 头 + 金盔 + 五芒日冕金冠 */}
          <g className="pt-head">
            <circle cx={60} cy={38} r={20} fill={`url(#${uid}-head)`} stroke={ink} strokeWidth={3.1} />
            <path d="M40 39q0 -23 20 -23t20 23q-7 -6 -20 -6t-20 6z" fill="#c8932a" stroke={ink} strokeWidth={2.7} strokeLinejoin="round" />
            {/* 日冕金冠：金带 + 五芒锐光 */}
            <path d="M38 34a22 22 0 0 1 44 0" fill="none" stroke="#ffd66e" strokeWidth={2.6} strokeLinecap="round" />
            <g fill="#ffd66e" stroke={ink} strokeWidth={1.8} strokeLinejoin="round">
              <path d="M36.5 26.5L38.5 9.5L41 25.5z" />
              <path d="M46.5 20L49 4.5L51.5 18.5z" />
              <path d="M57 18L60 2.5L63 18z" />
              <path d="M68.5 18.5L71 4.5L73.5 20z" />
              <path d="M79 25.5L81.5 9.5L83.5 26.5z" />
            </g>
            {/* 冠顶星光 */}
            <path d="M60 6.5l0.6 1.3 1.3 0.6-1.3 0.6-0.6 1.3-0.6-1.3-1.3-0.6 1.3-0.6z" fill="#fff" stroke="none" opacity={0.95} />
            <Seasonal season={season} x={94} y={30} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={43}
              eyeDX={9}
              eyeR={6.6}
              mouthY={54}
              mouthW={12}
              pupil="ring"
              ink={ink}
              mouthBase="smile"
              cheek="#ffce7a"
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
