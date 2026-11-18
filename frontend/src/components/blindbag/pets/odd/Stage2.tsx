import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 桌仔王（odd · 成熟期）：桌面升格为垂帐华盖，
 * 抽屉全开星光涌出，四条腿长成鹿角状。
 */
export default function OddStage2({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#341a5e";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-top`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c2a1ff" />
          <stop offset="1" stopColor="#8a5ce8" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={103} rx={35} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        <g className="pt-fx" fill="#e6d6ff" opacity={0.8} stroke="none">
          <circle cx={14} cy={30} r={1.8} />
          <circle cx={106} cy={26} r={2.2} />
          <circle cx={14} cy={78} r={1.4} />
        </g>

        <g className="pt-body">
          {/* 鹿角状桌腿（先画，华盖压住腿根） */}
          <g className="pt-limb-l">
            <g fill="none" strokeLinecap="round">
              <path d="M40 62q-9 14 -7 36" stroke={ink} strokeWidth={8.5} />
              <path d="M40 62q-9 14 -7 36" stroke="#8a5ce8" strokeWidth={5.5} />
              <path d="M35 78q-8 -2 -11 -8" stroke={ink} strokeWidth={4.2} />
              <path d="M35 78q-8 -2 -11 -8" stroke="#8a5ce8" strokeWidth={2.6} />
              <path d="M34 89q-7 -1 -9 -6" stroke={ink} strokeWidth={4.2} />
              <path d="M34 89q-7 -1 -9 -6" stroke="#8a5ce8" strokeWidth={2.6} />
            </g>
            <circle cx={33} cy={99} r={3.2} fill="#6a3fc0" stroke={ink} strokeWidth={2.2} />
          </g>
          <g className="pt-limb-r">
            <g fill="none" strokeLinecap="round">
              <path d="M80 62q9 14 7 36" stroke={ink} strokeWidth={8.5} />
              <path d="M80 62q9 14 7 36" stroke="#8a5ce8" strokeWidth={5.5} />
              <path d="M85 78q8 -2 11 -8" stroke={ink} strokeWidth={4.2} />
              <path d="M85 78q8 -2 11 -8" stroke="#8a5ce8" strokeWidth={2.6} />
              <path d="M86 89q7 -1 9 -6" stroke={ink} strokeWidth={4.2} />
              <path d="M86 89q7 -1 9 -6" stroke="#8a5ce8" strokeWidth={2.6} />
            </g>
            <circle cx={87} cy={99} r={3.2} fill="#6a3fc0" stroke={ink} strokeWidth={2.2} />
          </g>

          {/* 桌身围板 + 全开抽屉 */}
          <rect x={30} y={42} width={60} height={22} rx={3} fill="#8a5ce8" stroke={ink} strokeWidth={2.4} />
          <rect x={44} y={48} width={32} height={22} fill="#3d1f6e" stroke="none" />
          <rect x={44} y={62} width={32} height={18} rx={3} fill="#b990f2" stroke={ink} strokeWidth={2.6} />
          <circle cx={60} cy={71} r={2.4} fill="#ffd93d" stroke={ink} strokeWidth={1.6} />

          {/* 华盖桌面（脸） */}
          <g className="pt-head">
            <rect x={20} y={16} width={80} height={26} rx={10} fill={`url(#${uid}-top)`} stroke={ink} strokeWidth={3.1} />
            <rect x={24} y={19} width={72} height={6} rx={3} fill="#dcc4ff" opacity={0.85} stroke="none" />
            <Seasonal season={season} x={96} y={12} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={32.5}
              eyeDX={10.5}
              eyeR={6.6}
              mouthY={38.5}
              mouthW={12}
              pupil="round"
              ink={ink}
              mouthBase="w"
              cheek="#ffc4e2"
            />
          </g>

          {/* 华盖垂帐（边缘垂帐，画在脸下方） */}
          <path
            d="M22 41L98 41L98 43Q90.4 53 82.8 43Q75.2 53 67.6 43Q60 53 52.4 43Q44.8 53 37.2 43Q29.6 53 22 43Z"
            fill="#ff9ec0"
            stroke={ink}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
        </g>

        {/* 抽屉涌出的星光 */}
        <g className="pt-fx" stroke="none">
          <path d="M52 82l1.2 2.6 2.6 1.2 -2.6 1.2 -1.2 2.6 -1.2 -2.6 -2.6 -1.2 2.6 -1.2z" fill="#fff" stroke="#ffd93d" strokeWidth={0.9} />
          <path d="M68 88l1 2.2 2.2 1 -2.2 1 -1 2.2 -1 -2.2 -2.2 -1 2.2 -1z" fill="#fff" stroke="#ffd93d" strokeWidth={0.8} opacity={0.9} />
          <circle cx={58} cy={94} r={1.5} fill="#ffe08a" opacity={0.95} />
          <circle cx={64} cy={84} r={1.2} fill="#ffe08a" opacity={0.85} />
          <circle cx={48} cy={90} r={1.1} fill="#fff" opacity={0.8} />
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 22l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 24l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M110 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
