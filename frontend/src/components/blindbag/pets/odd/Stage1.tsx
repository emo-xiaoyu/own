import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 桌仔兽（odd · 成长期）：桌子长大，抽屉半开冒出淡紫梦雾，
 * 四条腿弯出弧度有了生气。
 */
export default function OddStage1({ mood = "normal", shiny = false, season }: PetProps) {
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

      <PetShadow cx={60} cy={102} rx={33} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        <g className="pt-fx" fill="#e6d6ff" opacity={0.8} stroke="none">
          <circle cx={14} cy={36} r={2} />
          <circle cx={106} cy={34} r={2.4} />
          <circle cx={102} cy={60} r={1.5} />
          <circle cx={16} cy={72} r={1.4} />
        </g>

        <g className="pt-body">
          {/* 弯腿（先画，桌沿压住腿根） */}
          <g className="pt-limb-l">
            <path d="M50 72q-4 10 0 20" fill="none" stroke={ink} strokeWidth={7} strokeLinecap="round" />
            <path d="M50 72q-4 10 0 20" fill="none" stroke="#6a3fc0" strokeWidth={4.5} strokeLinecap="round" />
          </g>
          <g className="pt-limb-r">
            <path d="M70 72q4 10 0 20" fill="none" stroke={ink} strokeWidth={7} strokeLinecap="round" />
            <path d="M70 72q4 10 0 20" fill="none" stroke="#6a3fc0" strokeWidth={4.5} strokeLinecap="round" />
          </g>
          <g className="pt-limb-l">
            <path d="M38 72q-6 12 1 24" fill="none" stroke={ink} strokeWidth={8} strokeLinecap="round" />
            <path d="M38 72q-6 12 1 24" fill="none" stroke="#9a6ff0" strokeWidth={5} strokeLinecap="round" />
          </g>
          <g className="pt-limb-r">
            <path d="M82 72q6 12 -1 24" fill="none" stroke={ink} strokeWidth={8} strokeLinecap="round" />
            <path d="M82 72q6 12 -1 24" fill="none" stroke="#9a6ff0" strokeWidth={5} strokeLinecap="round" />
          </g>

          {/* 桌身围板 + 半开抽屉 */}
          <rect x={30} y={52} width={60} height={22} rx={3} fill="#8a5ce8" stroke={ink} strokeWidth={2.6} />
          <rect x={44} y={55} width={30} height={5} fill="#3d1f6e" opacity={0.9} stroke="none" />
          <rect x={43} y={58} width={32} height={20} rx={3} fill="#b990f2" stroke={ink} strokeWidth={2.6} />
          <rect x={45.5} y={62} width={27} height={12} rx={2} fill="none" stroke={ink} strokeWidth={1.4} opacity={0.5} />
          <circle cx={59} cy={68} r={2.3} fill="#ffd93d" stroke={ink} strokeWidth={1.6} />

          {/* 桌面（脸） */}
          <g className="pt-head">
            <rect x={22} y={22} width={76} height={30} rx={10} fill={`url(#${uid}-top)`} stroke={ink} strokeWidth={3.1} />
            <rect x={26} y={25} width={68} height={9} rx={4.5} fill="#dcc4ff" opacity={0.85} stroke="none" />
            <Seasonal season={season} x={94} y={16} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={41}
              eyeDX={11}
              eyeR={7}
              mouthY={47.5}
              mouthW={13}
              pupil="round"
              ink={ink}
              mouthBase="w"
              cheek="#ffc4e2"
            />
          </g>
        </g>

        {/* 抽屉冒出的梦雾（画在桌身前） */}
        <g className="pt-fx" fill="#e6d9ff" stroke="none">
          <ellipse cx={52} cy={49} rx={6.5} ry={4} opacity={0.95} />
          <ellipse cx={61} cy={44} rx={5} ry={3.4} opacity={0.8} />
          <ellipse cx={46} cy={42} rx={3.6} ry={2.6} opacity={0.7} />
          <ellipse cx={66} cy={38} rx={2.6} ry={2} opacity={0.6} />
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 26l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 30l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M110 94l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
