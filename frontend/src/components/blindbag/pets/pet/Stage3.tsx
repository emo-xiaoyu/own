import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 橘喵皇（pet · 究极期）：人形觉醒的光狮圣侠——
 * 狮鬃成环护首，头顶圣环（光系标配），浅金羽状光翼披风，
 * 右爪拳上举放光，胸佩太阳爪纹章，冠帽金铃升华为圣铃，
 * 脚下太阳法阵 + 环绕光尘。
 */
const ACCENT = "#ff9d6e";

export default function PetStage3({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#5a4010";
  const glow = `drop-shadow(0 0 9px ${ACCENT}99)`;
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-head`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3bd" />
          <stop offset="1" stopColor="#ffe89a" />
        </linearGradient>
        <linearGradient id={`${uid}-torso`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe89a" />
          <stop offset="1" stopColor="#f0bc55" />
        </linearGradient>
        <radialGradient id={`${uid}-wang`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd98a" stopOpacity={0.9} />
          <stop offset="1" stopColor="#ffd98a" stopOpacity={0} />
        </radialGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      {/* 太阳法阵 */}
      <g className="pt-fx-rune" stroke="#f5b04a" fill="none" opacity={0.65}>
        <ellipse cx={60} cy={110} rx={38} ry={9} strokeWidth={2} strokeDasharray="6 7" />
        <ellipse cx={60} cy={110} rx={25} ry={6} strokeWidth={1.4} strokeDasharray="3 5" />
        <g strokeWidth={1.6} strokeLinecap="round">
          <path d="M60 99v-4" />
          <path d="M60 121v4" />
          <path d="M24 110h-4" />
          <path d="M96 110h4" />
        </g>
        <circle cx={60} cy={110} r={3.4} fill="#ffd93d" stroke="none" opacity={0.9} />
      </g>
      <PetShadow cx={60} cy={110} rx={28} ry={5} />

      <g className="pt-root" style={{ filter: shiny ? `url(#${uid}-hue) ${glow}` : glow }}>
        {/* 环绕光尘 */}
        <g className="pt-fx-orbit" fill="#ffd98a" stroke="none">
          <circle cx={14} cy={54} r={2.6} opacity={0.85} />
          <circle cx={106} cy={42} r={2.2} opacity={0.7} />
          <circle cx={104} cy={84} r={1.8} opacity={0.6} />
          <circle cx={16} cy={30} r={1.6} opacity={0.5} />
        </g>

        <g className="pt-body">
          {/* 光翼披风：浅金羽状（画在最底，双层） */}
          <g stroke={ink} strokeLinejoin="round">
            <ellipse cx={22} cy={48} rx={15} ry={5.5} fill="#ffe9b0" strokeWidth={2.2} transform="rotate(-48 22 48)" />
            <ellipse cx={98} cy={48} rx={15} ry={5.5} fill="#ffe9b0" strokeWidth={2.2} transform="rotate(48 98 48)" />
            <ellipse cx={26} cy={40} rx={16} ry={6} fill="#fff3bd" strokeWidth={2.4} transform="rotate(-40 26 40)" />
            <ellipse cx={31} cy={51} rx={14} ry={5.5} fill="#ffe9b0" strokeWidth={2.4} transform="rotate(-27 31 51)" />
            <ellipse cx={37} cy={60} rx={12} ry={5} fill="#fff3bd" strokeWidth={2.4} transform="rotate(-14 37 60)" />
            <ellipse cx={94} cy={40} rx={16} ry={6} fill="#fff3bd" strokeWidth={2.4} transform="rotate(40 94 40)" />
            <ellipse cx={89} cy={51} rx={14} ry={5.5} fill="#ffe9b0" strokeWidth={2.4} transform="rotate(27 89 51)" />
            <ellipse cx={83} cy={60} rx={12} ry={5} fill="#fff3bd" strokeWidth={2.4} transform="rotate(14 83 60)" />
          </g>

          {/* 狮鬃成环（十二峰，画在躯干后面） */}
          <path
            d="M82 42L88 49.5L79 53L80.5 62.5L71 61.1L67.5 70L60 64L52.5 70L49 61.1L39.5 62.5L41 53L32 49.5L38 42L32 34.5L41 31L39.5 21.5L49 22.9L52.5 14L60 20L67.5 14L71 22.9L80.5 21.5L79 31L88 34.5Z"
            fill="#ffcf6e"
            stroke={ink}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />

          {/* 双腿站立 */}
          <g className="pt-limb-l">
            <path d="M52 86v16" stroke="#e8b445" strokeWidth={8} strokeLinecap="round" fill="none" />
            <ellipse cx={50} cy={106} rx={7.5} ry={4.5} fill="#fff3bd" stroke={ink} strokeWidth={2.5} />
            <path d="M45.5 107.5l3 -3.5M49.5 108l3 -3.5" stroke={ink} strokeWidth={1.3} strokeLinecap="round" opacity={0.55} />
          </g>
          <g className="pt-limb-r">
            <path d="M68 86v16" stroke="#e8b445" strokeWidth={8} strokeLinecap="round" fill="none" />
            <ellipse cx={70} cy={106} rx={7.5} ry={4.5} fill="#fff3bd" stroke={ink} strokeWidth={2.5} />
            <path d="M65.5 107.5l3 -3.5M69.5 108l3 -3.5" stroke={ink} strokeWidth={1.3} strokeLinecap="round" opacity={0.55} />
          </g>

          {/* 法身躯干 + 腹白 + 圣斜巾 */}
          <path d="M44 88L42 62Q42 54 60 54Q78 54 78 62L76 88Z" fill={`url(#${uid}-torso)`} stroke={ink} strokeWidth={3.1} strokeLinejoin="round" />
          <path d="M52 86Q51 66 56 60Q60 57 64 60Q69 66 68 86Z" fill="#fff9e0" opacity={0.95} stroke="none" />
          <path d="M46 61L71 85" stroke="#e8a12e" strokeWidth={4.5} strokeLinecap="round" opacity={0.85} />
          <path d="M46 61L71 85" stroke={ink} strokeWidth={1} strokeLinecap="round" opacity={0.35} />
          <g fill="none" stroke="#e8b445" strokeWidth={3} strokeLinecap="round" opacity={0.9}>
            <path d="M75 64q-3 7 -3.5 14" />
          </g>

          {/* 左爪垂拳 */}
          <g className="pt-limb-l">
            <path d="M43 62Q34 70 32 80" fill="none" stroke="#e8b445" strokeWidth={6.5} strokeLinecap="round" />
            <circle cx={31} cy={84} r={6} fill="#ffe89a" stroke={ink} strokeWidth={2.6} />
            <path d="M28.5 82.5q2.5 -1.5 5 0" fill="none" stroke={ink} strokeWidth={1.3} opacity={0.5} strokeLinecap="round" />
          </g>
          {/* 右爪拳上举放光 */}
          <g className="pt-limb-r">
            <path d="M77 62Q88 54 92 42" fill="none" stroke="#e8b445" strokeWidth={7} strokeLinecap="round" />
            <circle cx={94} cy={36} r={11.5} fill="#ffd93d" opacity={0.3} stroke="none" />
            <circle cx={94} cy={36} r={12.5} fill="none" stroke="#ffd93d" strokeWidth={2} strokeDasharray="4 5" opacity={0.85} />
            <g fill="#ffd93d" stroke="none">
              <circle cx={106} cy={24} r={1.6} opacity={0.85} />
              <circle cx={84} cy={22} r={1.3} opacity={0.7} />
            </g>
            <circle cx={94} cy={36} r={7} fill="#ffe89a" stroke={ink} strokeWidth={2.6} />
            <path d="M90.5 34q3.5 -2.5 7 0" fill="none" stroke={ink} strokeWidth={1.3} opacity={0.5} strokeLinecap="round" />
          </g>

          {/* 肩鬃炸开 */}
          <path d="M46 60L34 52L40 63L28 62L42 70L36 74L46 72Z" fill="#ffcf6e" stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
          <path d="M74 60L86 52L80 63L92 62L78 70L84 74L74 72Z" fill="#ffcf6e" stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />

          {/* 太阳爪纹章（胸纹章） */}
          <circle cx={60} cy={74} r={4.6} fill="#ffd93d" stroke={ink} strokeWidth={2.1} />
          <g stroke={ink} strokeWidth={1.4} strokeLinecap="round">
            <path d="M60 67.8v-2.4" />
            <path d="M60 80.2v2.4" />
            <path d="M53.8 74h-2.4" />
            <path d="M66.2 74h2.4" />
            <path d="M55.7 69.7l-1.7 -1.7" />
            <path d="M64.3 78.3l1.7 1.7" />
            <path d="M55.7 78.3l-1.7 1.7" />
            <path d="M64.3 69.7l1.7 -1.7" />
          </g>
          <g fill={ink} opacity={0.6} stroke="none">
            <circle cx={58.6} cy={72.6} r={0.8} />
            <circle cx={61.4} cy={72.6} r={0.8} />
            <circle cx={60} cy={75.2} r={0.8} />
          </g>

          {/* 圣铃（冠帽金铃终极形态） */}
          <path d="M57.2 61.6L58.6 58.6H61.4L62.8 61.6Z" fill="#ffd93d" stroke={ink} strokeWidth={1.7} strokeLinejoin="round" />
          <circle cx={60} cy={66} r={4.4} fill="#ffd93d" stroke={ink} strokeWidth={2.2} />
          <circle cx={58.2} cy={64.2} r={1.1} fill="#fff" opacity={0.85} stroke="none" />
          <path d="M57 66h6" stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
          <circle cx={60} cy={68.6} r={1.1} fill={ink} />

          {/* 头 + 耳 + 圣环 + 发光王字 */}
          <g className="pt-head">
            {/* 圣环（光系标配，画在耳后） */}
            <g className="pt-fx">
              <ellipse cx={60} cy={8} rx={12} ry={3.8} fill="none" stroke="#ffd93d" strokeWidth={2.6} />
              <ellipse cx={60} cy={7.2} rx={12} ry={3.8} fill="none" stroke="#fff" strokeWidth={1} opacity={0.75} />
              <circle cx={47} cy={5} r={1.2} fill="#ffd93d" stroke="none" />
              <circle cx={73.5} cy={10} r={1.1} fill="#ffd93d" stroke="none" />
              <circle cx={60} cy={14.5} r={1} fill="#ffd93d" stroke="none" opacity={0.8} />
            </g>
            <path d="M46 24L42 8L58 20Z" fill="#ffe89a" stroke={ink} strokeWidth={2.8} strokeLinejoin="round" />
            <path d="M74 24L78 8L62 20Z" fill="#ffe89a" stroke={ink} strokeWidth={2.8} strokeLinejoin="round" />
            <path d="M48.5 19.5L46.5 12.5L55 17.5Z" fill="#ffb8c9" stroke="none" />
            <path d="M71.5 19.5L73.5 12.5L65 17.5Z" fill="#ffb8c9" stroke="none" />
            <circle cx={60} cy={36} r={17} fill={`url(#${uid}-head)`} stroke={ink} strokeWidth={3.1} />
            {/* 发光「王」字 */}
            <ellipse cx={60} cy={27} rx={11} ry={7.5} fill={`url(#${uid}-wang)`} stroke="none" />
            <g fill="none" stroke="#e8a12e" strokeWidth={2.3} strokeLinecap="round">
              <path d="M53 23h14" />
              <path d="M51 27.5h18" />
              <path d="M53 32h14" />
              <path d="M60 20.5v14.5" />
            </g>
            {/* 旧疤（王者的履历） */}
            <g fill="none" stroke={ink} strokeWidth={1.5} strokeLinecap="round" opacity={0.7}>
              <path d="M71.5 43l4.5 3.5" />
              <path d="M74.5 41.5l3 6" />
            </g>
            <Seasonal season={season} x={84} y={30} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={39}
              eyeDX={8}
              eyeR={5.6}
              mouthY={49}
              mouthW={10}
              pupil="round"
              ink={ink}
              mouthBase="w"
            />
            <path d="M60 47.6L57.4 44.2L62.6 44.2Z" fill="#f4879b" stroke={ink} strokeWidth={1.4} strokeLinejoin="round" />
            <g fill="none" stroke={ink} strokeWidth={1.4} strokeLinecap="round" opacity={0.65}>
              <path d="M44 42l-8 -2" />
              <path d="M45 46l-8 2" />
              <path d="M76 42l8 -2" />
              <path d="M75 46l8 2" />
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
