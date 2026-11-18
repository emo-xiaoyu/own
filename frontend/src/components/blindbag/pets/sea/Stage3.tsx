import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 沧海皇（sea · 究极期）：人形海龙骑士——
 * 头部进化为龙首（吻部 + 双后掠鳍角），额前水滴宝珠（呆毛终极形态），
 * 三叉金戟在手，铠甲铺开浪纹甲片列，脚下海之法阵 + 环绕水珠。
 */
export default function SeaStage3({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#1e3c5e";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8ed4f9" />
          <stop offset="1" stopColor="#2a6cb8" />
        </linearGradient>
        <linearGradient id={`${uid}-fin`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5fb4ef" />
          <stop offset="1" stopColor="#1e5c9c" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      {/* 海之法阵 */}
      <g className="pt-fx-rune" stroke="#5fb4ef" fill="none" opacity={0.65}>
        <ellipse cx={60} cy={110} rx={38} ry={9} strokeWidth={2} strokeDasharray="6 7" />
        <ellipse cx={60} cy={110} rx={25} ry={6} strokeWidth={1.4} strokeDasharray="3 5" />
      </g>
      <PetShadow cx={60} cy={110} rx={30} />

      <g className="pt-root" filter="drop-shadow(0 0 9px #5fb4ef99)">
        <g filter={shiny ? `url(#${uid}-hue)` : undefined}>
          {/* 环绕水珠 */}
          <g className="pt-fx-orbit" fill="#8ed4f9" stroke="none">
            <circle cx={16} cy={56} r={2.8} opacity={0.9} />
            <circle cx={106} cy={46} r={2.4} opacity={0.75} />
            <circle cx={102} cy={84} r={1.9} opacity={0.6} />
            <circle cx={14} cy={32} r={1.6} opacity={0.5} />
          </g>

          <g className="pt-body">
            {/* 双尾鳍 */}
            <g className="pt-tail">
              <path d="M16 78q-12 -2 -13 10q9 8 18 0z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
              <path d="M104 78q12 -2 13 10q-9 8 -18 0z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
            </g>

            {/* 三叉金戟（画在身后） */}
            <g className="pt-limb-r">
              <path d="M78 96l16 -40" stroke="#e8b445" strokeWidth={3.6} strokeLinecap="round" fill="none" />
              <path d="M88 52q8 -12 18 -8" stroke="#e8b445" strokeWidth={3.4} fill="none" strokeLinecap="round" />
              <path d="M94 42l0 -12M88 44l-6 -10M100 44l6 -10" stroke="#e8b445" strokeWidth={3.2} strokeLinecap="round" fill="none" />
              <circle cx={94} cy={46} r={3} fill="#ffd93d" stroke={ink} strokeWidth={2} />
            </g>

            {/* 双腿 */}
            <path d="M52 94v14" stroke="#3a86cf" strokeWidth={8} strokeLinecap="round" fill="none" />
            <path d="M68 94v14" stroke="#3a86cf" strokeWidth={8} strokeLinecap="round" fill="none" />
            <ellipse cx={50} cy={110} rx={7} ry={4.5} fill="#6fc0ee" stroke={ink} strokeWidth={2.5} />
            <ellipse cx={70} cy={110} rx={7} ry={4.5} fill="#6fc0ee" stroke={ink} strokeWidth={2.5} />
            <path d="M47 112l3 -4M51 112.5l3 -4" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />
            <path d="M67 112.5l3 -4M71 112l3 -4" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />

            {/* 浪纹铠甲躯干 + 甲片列 */}
            <path
              d="M45 98v-24a15 15 0 0 1 30 0v24z"
              fill={`url(#${uid}-body)`}
              stroke={ink}
              strokeWidth={3.1}
              strokeLinejoin="round"
            />
            {/* 浪纹甲片三列 */}
            <g fill="none" stroke="#9fdcff" strokeWidth={1.7} opacity={0.85} strokeLinecap="round">
              <path d="M48 75q3 3 6 0t6 0t6 0t6 0" />
              <path d="M50 82q3 3 6 0t6 0t6 0t6 0" />
              <path d="M48 89q3 3 6 0t6 0t6 0t6 0" />
            </g>
            <path d="M53 71v25M67 71v25" stroke={ink} strokeWidth={1.6} opacity={0.3} />
            {/* 腰束 */}
            <path d="M45 88h30" stroke={ink} strokeWidth={4.5} strokeLinecap="round" />
            <rect x={55} y={84.5} width={10} height={8} rx={2} fill="#ffd93d" stroke={ink} strokeWidth={2.2} />

            {/* 肩鳍甲 */}
            <ellipse cx={41} cy={70} rx={8.5} ry={7} fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.7} />
            <ellipse cx={79} cy={70} rx={8.5} ry={7} fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.7} />
            <path d="M37 67q4 -4 8 -2M83 67q-4 -4 -8 -2" fill="none" stroke="#9fdcff" strokeWidth={1.8} strokeLinecap="round" />

            {/* 左臂鳍盾 */}
            <g className="pt-limb-l">
              <path d="M45 66q-11 5 -12 17" fill="none" stroke="#3a86cf" strokeWidth={7} strokeLinecap="round" />
              <path d="M33 84q-10 0 -9 10q8 5 14 -4z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
            </g>
            {/* 右臂握戟 */}
            <g className="pt-limb-r">
              <path d="M77 64q10 -2 17 -8" fill="none" stroke="#3a86cf" strokeWidth={7} strokeLinecap="round" />
              <circle cx={94} cy={56} r={7} fill="#6fc0ee" stroke={ink} strokeWidth={2.7} />
              <path d="M90 54l8 3M90 58l8 3" stroke={ink} strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
            </g>

            <g className="pt-head">
              {/* 双后掠鳍角（画在头后） */}
              <path d="M47 24q-14 -4 -20 -15q14 -2 22 10q-1 3 -2 5z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.6} strokeLinejoin="round" />
              <path d="M73 24q14 -4 20 -15q-14 -2 -22 10q1 3 2 5z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.6} strokeLinejoin="round" />
              <path d="M33 13q7 5 11 11M87 13q-7 5 -11 11" fill="none" stroke={ink} strokeWidth={1.3} opacity={0.45} />
              {/* 龙首 */}
              <circle cx={60} cy={40} r={22} fill={`url(#${uid}-body)`} stroke={ink} strokeWidth={3.1} />
              {/* 身份标志终极：额前水滴宝珠 */}
              <path
                d="M60 12c2.8 4 4.6 6.2 4.6 8.4a4.6 4.2 0 0 1 -9.2 0c0 -2.2 1.8 -4.4 4.6 -8.4z"
                fill="#bfe6ff"
                stroke={ink}
                strokeWidth={2.2}
                strokeLinejoin="round"
              />
              <path d="M57.5 18.5q0.6 2.4 3 3.2" fill="none" stroke="#fff" strokeWidth={1.3} opacity={0.85} />
              {/* 恐龙吻部 */}
              <ellipse cx={60} cy={53.5} rx={11.5} ry={8} fill="#dff2ff" stroke={ink} strokeWidth={2.4} />
              <g fill={ink} opacity={0.55}>
                <circle cx={57.5} cy={51} r={1.1} />
                <circle cx={62.5} cy={51} r={1.1} />
              </g>
              {/* 侧鳍耳 */}
              <path d="M40 44q-12 4 -10 15q11 4 17 -9z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.6} strokeLinejoin="round" />
              <path d="M80 44q12 4 10 15q-11 4 -17 -9z" fill={`url(#${uid}-fin)`} stroke={ink} strokeWidth={2.6} strokeLinejoin="round" />
              {/* 王者双疤 */}
              <g stroke={ink} strokeWidth={1.8} strokeLinecap="round" opacity={0.7}>
                <path d="M78 48l5 -4" />
                <path d="M80 51l5 -4" />
              </g>
              <Seasonal season={season} x={92} y={32} />
              <Face
                uid={uid}
                mood={mood}
                cx={60}
                eyeY={47}
                eyeDX={10}
                eyeR={7.2}
                mouthY={57}
                mouthW={14}
                pupil="ring"
                ink={ink}
                mouthBase="fang"
                cheek="#8fd0ff"
              />
            </g>

            {/* 胸口水雾 */}
            <g fill="#bfe6ff" stroke="none" opacity={0.85}>
              <circle cx={52} cy={98} r={1.6} />
              <circle cx={68} cy={95} r={1.4} />
            </g>
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 24l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 28l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M110 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
