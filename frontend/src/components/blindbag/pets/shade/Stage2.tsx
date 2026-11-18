import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 暗甲虫王（shade · 成熟期）：钳角巨化成分叉巨颚（上下开合、齿向内），
 * 鞘翅覆夜纹甲片 + 金月纹章，翅缝透蓝光，六足生胫刺，左颊带疤。
 */
export default function ShadeStage2({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#2e1a5a";
  const elytron = (
    <g>
      <path
        d="M54 66C38 68 25 77 25 89C26 100 35 106 46 105C52 104 51 96 50 87L49 66Z"
        fill={`url(#${uid}-shell)`}
        stroke={ink}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {/* 夜纹甲片 */}
      <path d="M30 92q9 -9 20 -7l-1 8q-10 -1.5 -18 6z" fill="#4a2a90" opacity={0.85} stroke="none" />
      {/* 金色月纹（夜之纹章） */}
      <path d="M35 78a6.5 6.5 0 1 0 7 10.5a8.6 8.6 0 0 1 -7 -10.5z" fill="#ffd93d" opacity={0.95} stroke="none" />
      {/* 甲缘与铆点 */}
      <path d="M28 84q10 -7 20 -6" fill="none" stroke="#e6dbff" strokeWidth={1.6} opacity={0.5} strokeLinecap="round" />
      <circle cx={33} cy={97} r={1.5} fill="#e6dbff" opacity={0.7} />
      <circle cx={43} cy={99} r={1.2} fill="#e6dbff" opacity={0.6} />
    </g>
  );
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-shell`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9b6bff" />
          <stop offset="1" stopColor="#5f34b8" />
        </linearGradient>
        <linearGradient id={`${uid}-head`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b48aff" />
          <stop offset="1" stopColor="#6a3cc8" />
        </linearGradient>
        <radialGradient id={`${uid}-seam`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.4" stopColor="#8fc9ff" />
          <stop offset="1" stopColor="#5aa8f0" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${uid}-wing`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#bfe6ff" />
          <stop offset="1" stopColor="#5aa8f0" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={109} rx={34} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        <circle className="pt-fx-orbit" cx={60} cy={78} r={50} fill="none" stroke="#b493e0" strokeWidth={1.8} strokeDasharray="4 11" opacity={0.45} />
        <g className="pt-fx" fill="#b48aff" opacity={0.8} stroke="none">
          <circle cx={10} cy={32} r={2.4} />
          <circle cx={110} cy={38} r={2.8} />
          <circle cx={105} cy={16} r={1.8} />
          <circle cx={12} cy={84} r={1.7} />
        </g>

        <g className="pt-body">
          {/* 六足（带胫刺） */}
          <g className="pt-limb-l" fill="none" stroke="#3a2370" strokeWidth={3.6} strokeLinecap="round">
            <path d="M40 88q-16 0 -20 12" />
            <path d="M36 95q-13 3 -13 13" />
            <path d="M46 102q-6 3 -5 8" />
            <path d="M27 93l-4 -2.5" />
          </g>
          <g className="pt-limb-r" fill="none" stroke="#3a2370" strokeWidth={3.6} strokeLinecap="round">
            <path d="M80 88q16 0 20 12" />
            <path d="M84 95q13 3 13 13" />
            <path d="M74 102q6 3 5 8" />
            <path d="M93 93l4 -2.5" />
          </g>
          <g fill="#3a2370" stroke="none">
            <ellipse cx={20} cy={101} rx={3.4} ry={2.5} />
            <ellipse cx={23} cy={108.5} rx={3.4} ry={2.5} />
            <ellipse cx={41} cy={110} rx={3} ry={2.2} />
            <ellipse cx={100} cy={101} rx={3.4} ry={2.5} />
            <ellipse cx={97} cy={108.5} rx={3.4} ry={2.5} />
            <ellipse cx={79} cy={110} rx={3} ry={2.2} />
          </g>

          {/* 身体基底 */}
          <ellipse cx={60} cy={88} rx={28} ry={20} fill="#3a2370" stroke={ink} strokeWidth={3.1} />

          {/* 微张的蓝光翅膀 */}
          <g className="pt-tail">
            <path d="M57 72Q46 75 44 87Q43 97 52 100L57 95z" fill={`url(#${uid}-wing)`} stroke="#8fc9ff" strokeWidth={1.6} opacity={0.95} />
            <g transform="translate(120 0) scale(-1 1)">
              <path d="M57 72Q46 75 44 87Q43 97 52 100L57 95z" fill={`url(#${uid}-wing)`} stroke="#8fc9ff" strokeWidth={1.6} opacity={0.95} />
            </g>
            {/* 中缝蓝光 */}
            <ellipse cx={60} cy={88} rx={6} ry={21} fill={`url(#${uid}-seam)`} opacity={0.95} />
            <ellipse cx={60} cy={88} rx={2.2} ry={16} fill="#fff" opacity={0.8} />
            {/* 带夜纹的巨鞘翅 */}
            {elytron}
            <g transform="translate(120 0) scale(-1 1)">{elytron}</g>
          </g>

          {/* 头 + 分叉巨颚（上下开合） */}
          <g className="pt-head">
            <circle cx={60} cy={50} r={22} fill={`url(#${uid}-head)`} stroke={ink} strokeWidth={3} />
            {/* 上颚（向上开口，带分叉） */}
            <path
              d="M56 30C58 18 66 8 78 4C82 2.5 85 3 86 6C81 8 76 13 72 20C68 27 63 31 58 32Z"
              fill="#ffd93d"
              stroke={ink}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            {/* 上颚分叉齿 */}
            <path d="M74 8C79 4 84 3 87 5C84 8 80 11 76 12Z" fill="#ffd93d" stroke={ink} strokeWidth={2} strokeLinejoin="round" />
            {/* 上颚内齿 */}
            <g stroke={ink} strokeWidth={1.3} strokeLinecap="round" opacity={0.75}>
              <path d="M62 22l-2.8 1.6" />
              <path d="M66.5 16l-2.8 1.4" />
              <path d="M70.5 11l-2.6 1.6" />
            </g>
            {/* 下颚（向前下开口） */}
            <path
              d="M60 32C66 32 74 32 82 36C86 38 88 41 86 44C80 42 73 40 66 38C62 37 60 35 60 32Z"
              fill="#ffd93d"
              stroke={ink}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            {/* 下颚内齿 */}
            <g stroke={ink} strokeWidth={1.3} strokeLinecap="round" opacity={0.75}>
              <path d="M68 37.5l-0.5 -3" />
              <path d="M75 39.5l-0.8 -3" />
            </g>
            {/* 颚根甲节 */}
            <path d="M54 31q8 3.5 16 0" fill="none" stroke={ink} strokeWidth={2} opacity={0.5} strokeLinecap="round" />
            {/* 左颊战疤 */}
            <g stroke={ink} strokeWidth={1.9} strokeLinecap="round" opacity={0.75}>
              <path d="M47 55l-5 5" fill="none" />
              <path d="M44 52l-4 7" fill="none" />
            </g>
            <Seasonal season={season} x={92} y={52} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={53}
              eyeDX={11}
              eyeR={7.5}
              mouthY={66}
              mouthW={14}
              pupil="round"
              ink={ink}
              mouthBase="fang"
              cheek="#c9a2f4"
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 22l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 26l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M112 98l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
