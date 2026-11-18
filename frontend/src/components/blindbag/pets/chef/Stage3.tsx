import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 熔岩皇（chef · 究极期）：人形觉醒的烈焰霸王——
 * 恐龙式龙首（吻部 + 后掠双角），熔岩面甲束带（护目镜终极形态），
 * 岩铠披风上身，尾焰三簇，背上双排骨棘，双拳套燃起重炮级火焰。
 * 身份锚点全数升华：面甲 / 双束带 / 拳套 / 尾焰 / 背棘。
 */
export default function ChefStage3({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#4a2418";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb35f" />
          <stop offset="1" stopColor="#e05a28" />
        </linearGradient>
        <linearGradient id={`${uid}-flame`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe14d" />
          <stop offset="1" stopColor="#ff6a1e" />
        </linearGradient>
        <linearGradient id={`${uid}-cape`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b34a20" />
          <stop offset="1" stopColor="#7a2c10" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      {/* 火焰法阵 */}
      <g className="pt-fx-rune" stroke="#ff8a3b" fill="none" opacity={0.65}>
        <ellipse cx={60} cy={110} rx={38} ry={9} strokeWidth={2} strokeDasharray="6 7" />
        <ellipse cx={60} cy={110} rx={25} ry={6} strokeWidth={1.4} strokeDasharray="3 5" />
      </g>
      <PetShadow cx={60} cy={110} rx={30} />

      <g className="pt-root" filter="drop-shadow(0 0 9px #ff8a3b99)">
        <g filter={shiny ? `url(#${uid}-hue)` : undefined}>
          {/* 环绕余烬 */}
          <g className="pt-fx-orbit" fill="#ffb03b" stroke="none">
            <circle cx={14} cy={50} r={2.8} opacity={0.95} />
            <circle cx={108} cy={38} r={2.4} opacity={0.8} />
            <circle cx={104} cy={80} r={2} opacity={0.65} />
            <circle cx={16} cy={28} r={1.7} opacity={0.5} />
          </g>

          <g className="pt-body">
            {/* 岩铠披风（余烬边） */}
            <g className="pt-cape">
              <path
                d="M42 60l-12 42q8 6 15 3l4 5l5 -4l5 4l4 -5q8 3 14 -2l-12 -43z"
                fill={`url(#${uid}-cape)`}
                stroke={ink}
                strokeWidth={2.9}
                strokeLinejoin="round"
              />
              <g fill="#ffd93d" stroke="none" opacity={0.9}>
                <circle cx={34} cy={96} r={1.8} />
                <circle cx={58} cy={104} r={1.5} />
                <circle cx={80} cy={98} r={1.8} />
              </g>
            </g>

            {/* 背上双排骨棘（披风之后、躯干之前） */}
            <g fill="#b34a20" stroke={ink} strokeWidth={2.4} strokeLinejoin="round">
              <path d="M45 62l-15 -12l12 -3z" />
              <path d="M43 70l-17 -8l12 -4z" />
              <path d="M75 62l15 -12l-12 -3z" />
              <path d="M77 70l17 -8l-12 -4z" />
            </g>

            {/* 大尾焰 × 三簇 */}
            <g className="pt-tail">
              <path d="M88 92q20 4 22 -16" fill="none" stroke="#e55a28" strokeWidth={9} strokeLinecap="round" />
              <g stroke={ink} strokeLinejoin="round">
                <path
                  d="M99 76c-1 -7 1 -11 5 -13c1 5 3 8 2 11c-1 3 -4 4 -7 2z"
                  fill={`url(#${uid}-flame)`}
                  strokeWidth={2.2}
                />
                <path
                  d="M108 72c-2 -12 3 -18 10 -21c1 9 6 12 4 18c-2 6 -8 7 -14 3z"
                  fill={`url(#${uid}-flame)`}
                  strokeWidth={2.6}
                />
                <path
                  d="M117 68c0 -6 3 -9 7 -10c0 4 2 7 1 10c-1 3 -4 4 -8 0z"
                  fill={`url(#${uid}-flame)`}
                  strokeWidth={2.2}
                />
              </g>
            </g>

            {/* 双腿 */}
            <path d="M52 94v13" stroke="#c24a22" strokeWidth={8.5} strokeLinecap="round" fill="none" />
            <path d="M68 94v13" stroke="#c24a22" strokeWidth={8.5} strokeLinecap="round" fill="none" />
            <ellipse cx={50} cy={109} rx={7.5} ry={5} fill="#e8623c" stroke={ink} strokeWidth={2.6} />
            <ellipse cx={70} cy={109} rx={7.5} ry={5} fill="#e8623c" stroke={ink} strokeWidth={2.6} />
            <path d="M47 111l3 -4M51 111.5l3 -4" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />
            <path d="M67 111.5l3 -4M71 111l3 -4" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />

            {/* 熔岩铠躯干 */}
            <path
              d="M44 98v-24a16 16 0 0 1 32 0v24z"
              fill={`url(#${uid}-b)`}
              stroke={ink}
              strokeWidth={3.2}
              strokeLinejoin="round"
            />
            {/* 熔岩裂纹（发光） */}
            <g fill="none" strokeLinecap="round">
              <path d="M55 76l-5 7 5 6" stroke="#ffcf6e" strokeWidth={4.4} opacity={0.4} />
              <path d="M55 76l-5 7 5 6" stroke="#ffe89a" strokeWidth={2} />
              <path d="M66 82l5 5-2 6" stroke="#ffcf6e" strokeWidth={4.4} opacity={0.4} />
              <path d="M66 82l5 5-2 6" stroke="#ffe89a" strokeWidth={2} />
            </g>
            {/* 双束腰带升华：金扣双束 */}
            <path d="M44 88h32" stroke={ink} strokeWidth={5.5} strokeLinecap="round" />
            <rect x={46} y={84} width={10} height={9} rx={2} fill="#ffd93d" stroke={ink} strokeWidth={2.2} />
            <rect x={64} y={84} width={10} height={9} rx={2} fill="#ffd93d" stroke={ink} strokeWidth={2.2} />

            {/* 岩铠肩甲 + 燃焰 */}
            <ellipse cx={40} cy={70} rx={10} ry={7.5} fill="#b34a20" stroke={ink} strokeWidth={2.9} />
            <ellipse cx={80} cy={70} rx={10} ry={7.5} fill="#b34a20" stroke={ink} strokeWidth={2.9} />
            <path d="M34 64q5 -8 12 -6" fill="none" stroke={`url(#${uid}-flame)`} strokeWidth={3} strokeLinecap="round" />
            <path d="M86 64q-5 -8 -12 -6" fill="none" stroke={`url(#${uid}-flame)`} strokeWidth={3} strokeLinecap="round" />

            {/* 重拳套（甲片 + 白爪尖 + 燃焰，右拳上举） */}
            <g className="pt-limb-l">
              <path d="M43 64q-12 6 -13 20" fill="none" stroke="#c24a22" strokeWidth={8} strokeLinecap="round" />
              <circle cx={29} cy={92} r={8.5} fill="#e55a28" stroke={ink} strokeWidth={2.9} />
              <path d="M22 88l5 -1M22 93l5 -1M23 97l5 -1" stroke="#ffe3c2" strokeWidth={2.2} strokeLinecap="round" />
              <g fill="#fff" stroke={ink} strokeWidth={1.4} strokeLinejoin="round">
                <path d="M23 96.5l-2 5.4l5 -1.8z" />
                <path d="M28.5 98.5l0.4 5.4l4 -3z" />
                <path d="M34 96.8l3.6 4l1.6 -4.6z" />
              </g>
              <path d="M29 82q4 -4 8 -2" fill="none" stroke={`url(#${uid}-flame)`} strokeWidth={2.6} strokeLinecap="round" />
            </g>
            <g className="pt-limb-r">
              <path d="M77 62q14 -3 20 -17" fill="none" stroke="#c24a22" strokeWidth={8} strokeLinecap="round" />
              <circle cx={97} cy={41} r={9} fill="#e55a28" stroke={ink} strokeWidth={2.9} />
              <path d="M91 37l5 -1M91 42l5 -1M90 46l5 -1" stroke="#ffe3c2" strokeWidth={2.2} strokeLinecap="round" />
              <g fill="#fff" stroke={ink} strokeWidth={1.4} strokeLinejoin="round">
                <path d="M91.5 36.5l-2 -5.4l5 1.8z" />
                <path d="M97 34.5l0.4 -5.4l4 3z" />
                <path d="M102.5 36.8l3.6 -4l1.6 4.6z" />
              </g>
              <circle cx={97} cy={41} r={14} fill="none" stroke={`url(#${uid}-flame)`} strokeWidth={2.4} opacity={0.8} />
            </g>

            <g className="pt-head">
              {/* 后掠双角（龙首皇角，画在头后） */}
              <path d="M48 26q-14 -3 -21 -14q14 -2 23 10q-1 2 -2 4z" fill={`url(#${uid}-flame)`} stroke={ink} strokeWidth={2.6} strokeLinejoin="round" />
              <path d="M72 26q14 -3 21 -14q-14 -2 -23 10q1 2 2 4z" fill={`url(#${uid}-flame)`} stroke={ink} strokeWidth={2.6} strokeLinejoin="round" />
              {/* 龙首 */}
              <circle cx={60} cy={40} r={22} fill={`url(#${uid}-b)`} stroke={ink} strokeWidth={3.2} />
              {/* 恐龙吻部 */}
              <ellipse cx={60} cy={54} rx={12} ry={8.5} fill="#ffe3c2" stroke={ink} strokeWidth={2.4} />
              <g fill={ink} opacity={0.55}>
                <circle cx={57.5} cy={52} r={1.1} />
                <circle cx={62.5} cy={52} r={1.1} />
              </g>
              {/* 熔岩面甲束带（护目镜终极形态） */}
              <path d="M38 30q22 -14 44 0" fill="none" stroke="#4a2418" strokeWidth={5.5} strokeLinecap="round" />
              <rect x={44} y={22} width={13} height={11} rx={3} fill="#ff8a2b" stroke={ink} strokeWidth={2.6} />
              <rect x={63} y={22} width={13} height={11} rx={3} fill="#ff8a2b" stroke={ink} strokeWidth={2.6} />
              <path d="M47 26l7 3M76 26l-7 3" stroke="#ffe89a" strokeWidth={2} strokeLinecap="round" />
              {/* 战疤 */}
              <g stroke={ink} strokeWidth={1.9} strokeLinecap="round" opacity={0.8}>
                <path d="M78 48l5 -4" />
                <path d="M80 51l5 -4" />
              </g>
              <Seasonal season={season} x={92} y={40} />
              <Face
                uid={uid}
                mood={mood}
                cx={60}
                eyeY={47}
                eyeDX={10}
                eyeR={7.4}
                mouthY={58}
                mouthW={14}
                pupil="star"
                ink={ink}
                mouthBase="fang"
                cheek="#ff9d6e"
              />
            </g>
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 24l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 26l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M110 98l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
