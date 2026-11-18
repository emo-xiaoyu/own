import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 小蟹（crab · 幼崽期）：水系 · 兽型 —— 甲壳巨蟹原型致敬的起点。
 * 圆壳小蟹：灵魂是架在两根眼柄顶端的眼睛；贴身双小钳、短四腿。
 * 身份锚点（贯穿四阶）：眼柄 / 双钳 / 浪纹壳——幼崽期只有奶凶小钳和壳上一道浪斑。
 */

/** 蟹钳部件：朝 -x 开口，flip 后朝 +x */
function Claw({ x, y, s = 1, rot = 0, flip = false, fill, ink }: {
  x: number;
  y: number;
  s?: number;
  rot?: number;
  flip?: boolean;
  fill: string;
  ink: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})`}>
      <path
        d="M7 -9C1 -12 -5 -10 -8 -6L-2 0L-8 6C-5 10 1 12 7 9C12 6 12 -6 7 -9Z"
        fill={fill}
        stroke={ink}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {/* 钳肌线 */}
      <path d="M3 -4q3.5 4 0 8" fill="none" stroke={ink} strokeWidth={1.4} opacity={0.4} strokeLinecap="round" />
      {/* 钳尖白光 */}
      <path d="M-6.8 -5l-1.8 -0.9M-6.8 5l-1.8 0.9" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" opacity={0.9} />
    </g>
  );
}

export default function CrabStage0({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#1e3c5e";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-shell`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7cc8f2" />
          <stop offset="1" stopColor="#3a86cf" />
        </linearGradient>
        <linearGradient id={`${uid}-claw`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8dcf8" />
          <stop offset="1" stopColor="#5ea6e0" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={106} rx={25} ry={5} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 水泡 */}
        <g className="pt-fx" fill="#aad9f5" opacity={0.75} stroke="none">
          <circle cx={14} cy={50} r={2} />
          <circle cx={105} cy={58} r={2.5} />
          <circle cx={100} cy={34} r={1.6} />
          <circle cx={20} cy={70} r={1.3} />
        </g>

        <g className="pt-body">
          {/* 短四腿（腿尖白爪点） */}
          <g className="pt-limb-l">
            <ellipse cx={36} cy={97} rx={8.5} ry={4.4} fill="#3a86cf" stroke={ink} strokeWidth={2.4} transform="rotate(26 36 97)" />
            <ellipse cx={45} cy={101} rx={8.5} ry={4.4} fill="#3a86cf" stroke={ink} strokeWidth={2.4} transform="rotate(8 45 101)" />
            <path d="M29 99l-2.4 1.6" stroke="#dff2ff" strokeWidth={1.5} strokeLinecap="round" />
            <path d="M38 103.5l-2.4 1.4" stroke="#dff2ff" strokeWidth={1.5} strokeLinecap="round" />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={84} cy={97} rx={8.5} ry={4.4} fill="#3a86cf" stroke={ink} strokeWidth={2.4} transform="rotate(-26 84 97)" />
            <ellipse cx={75} cy={101} rx={8.5} ry={4.4} fill="#3a86cf" stroke={ink} strokeWidth={2.4} transform="rotate(-8 75 101)" />
            <path d="M91 99l2.4 1.6" stroke="#dff2ff" strokeWidth={1.5} strokeLinecap="round" />
            <path d="M82 103.5l2.4 1.4" stroke="#dff2ff" strokeWidth={1.5} strokeLinecap="round" />
          </g>

          {/* 贴身双小钳 */}
          <Claw x={27} y={82} s={0.8} rot={14} fill={`url(#${uid}-claw)`} ink={ink} />
          <Claw x={93} y={82} s={0.8} rot={-14} flip fill={`url(#${uid}-claw)`} ink={ink} />

          {/* 圆壳 */}
          <ellipse cx={60} cy={78} rx={27} ry={21} fill={`url(#${uid}-shell)`} stroke={ink} strokeWidth={3} />
          {/* 壳沿甲线（幼壳也开始有甲板的影子） */}
          <path d="M35 71q25 9 50 0" fill="none" stroke={ink} strokeWidth={1.7} opacity={0.28} strokeLinecap="round" />
          {/* 壳上浪斑（身份锚点幼态） */}
          <path d="M48 86q3 -3.5 6 0q3 3.5 6 0" fill="none" stroke="#fff" strokeWidth={2} opacity={0.55} strokeLinecap="round" />
          {/* 壳上两点高光 */}
          <circle cx={46} cy={67} r={3.6} fill="#fff" opacity={0.5} />
          <circle cx={71} cy={63} r={2.2} fill="#fff" opacity={0.45} />
          {/* 肚皮 */}
          <ellipse cx={60} cy={90} rx={14} ry={7.5} fill="#dff2ff" opacity={0.9} />

          {/* 眼柄 + 脸（眼睛架在柄顶——crab 的灵魂） */}
          <g className="pt-head">
            <path d="M50 62q-1.5 -7 0 -13" fill="none" stroke={ink} strokeWidth={5.5} strokeLinecap="round" />
            <path d="M50 62q-1.5 -7 0 -13" fill="none" stroke="#7cc8f2" strokeWidth={3} strokeLinecap="round" />
            <path d="M70 62q1.5 -7 0 -13" fill="none" stroke={ink} strokeWidth={5.5} strokeLinecap="round" />
            <path d="M70 62q1.5 -7 0 -13" fill="none" stroke="#7cc8f2" strokeWidth={3} strokeLinecap="round" />
            <Seasonal season={season} x={90} y={60} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={46}
              eyeDX={10}
              eyeR={5.8}
              mouthY={68}
              mouthW={12}
              pupil="ring"
              ink={ink}
              mouthBase="w"
              cheek="#ff9d9d"
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M13 34l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M106 26l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M107 92l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
