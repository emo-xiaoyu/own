import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 齿轮兽（gear · 成长期）：主齿轮变大，旁边咬合一个小齿轮，
 * 长出两条螺丝手臂（十字纹锐化），支脚更敦实。
 * 细节锐化：齿尖亮边、咬合记号、螺丝十字高光。
 */
export default function GearStage1({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#26344a";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-gear`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8bcd4" />
          <stop offset="1" stopColor="#5e7894" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={58} cy={97} rx={30} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        <g className="pt-fx" fill="#ffd93d" opacity={0.85} stroke="none">
          <circle cx={12} cy={38} r={1.9} />
          <circle cx={108} cy={44} r={2.2} />
          <circle cx={104} cy={22} r={1.5} />
          <circle cx={14} cy={74} r={1.4} />
          <path d="M18 60l0.7 1.6 1.6 0.7-1.6 0.7-0.7 1.6-0.7-1.6-1.6-0.7 1.6-0.7z" opacity={0.9} />
        </g>

        <g className="pt-body">
          {/* 咬合小齿轮（右，齿尖亮边 + 咬合记号） */}
          <g>
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <g key={a} transform={`rotate(${a} 92 78)`}>
                <rect x={89.5} y={63} width={5} height={7} rx={1.5} fill="#6f8aa6" stroke={ink} strokeWidth={2} />
                <path d="M90.4 64.6h3.2" stroke="#d9e4ef" strokeWidth={1.1} strokeLinecap="round" opacity={0.95} fill="none" />
              </g>
            ))}
            <circle cx={92} cy={78} r={11.5} fill="#7e93ac" stroke={ink} strokeWidth={2.4} />
            <circle cx={92} cy={78} r={3.2} fill="#5e7894" stroke={ink} strokeWidth={1.8} />
            <circle cx={92} cy={78} r={1.2} fill={ink} stroke="none" />
            {/* 咬合记号 */}
            <path d="M77 71q-2.5 1.5 -3.5 4" fill="none" stroke="#ffd93d" strokeWidth={1.6} strokeLinecap="round" opacity={0.85} />
          </g>

          {/* 螺丝手臂（十字纹 + 高光） */}
          <g className="pt-limb-l">
            <path d="M30 70q-11 6 -13 17" fill="none" stroke={ink} strokeWidth={8.5} strokeLinecap="round" />
            <path d="M30 70q-11 6 -13 17" fill="none" stroke="#7e93ac" strokeWidth={5.5} strokeLinecap="round" />
            <circle cx={17} cy={90} r={6} fill="#a8bcd4" stroke={ink} strokeWidth={2.5} />
            <path d="M14 90h6M17 87v6" stroke={ink} strokeWidth={1.9} strokeLinecap="round" fill="none" />
            <path d="M14.6 88.4h3.4M16.2 86.8v3.4" stroke="#e6eef6" strokeWidth={0.9} strokeLinecap="round" opacity={0.9} fill="none" />
          </g>
          <g className="pt-limb-r">
            <path d="M82 70q11 6 13 17" fill="none" stroke={ink} strokeWidth={8.5} strokeLinecap="round" />
            <path d="M82 70q11 6 13 17" fill="none" stroke="#7e93ac" strokeWidth={5.5} strokeLinecap="round" />
            <circle cx={95} cy={90} r={6} fill="#a8bcd4" stroke={ink} strokeWidth={2.5} />
            <path d="M92 90h6M95 87v6" stroke={ink} strokeWidth={1.9} strokeLinecap="round" fill="none" />
            <path d="M92.6 88.4h3.4M94.2 86.8v3.4" stroke="#e6eef6" strokeWidth={0.9} strokeLinecap="round" opacity={0.9} fill="none" />
          </g>

          {/* 敦实支脚 */}
          <g className="pt-limb-l">
            <rect x={34} y={84} width={18} height={10} rx={4.5} fill="#5e7894" stroke={ink} strokeWidth={2.6} />
            <path d="M39 89h7M38 87h4" stroke={ink} strokeWidth={1.4} opacity={0.5} strokeLinecap="round" fill="none" />
          </g>
          <g className="pt-limb-r">
            <rect x={60} y={84} width={18} height={10} rx={4.5} fill="#5e7894" stroke={ink} strokeWidth={2.6} />
            <path d="M65 89h7M70 87h4" stroke={ink} strokeWidth={1.4} opacity={0.5} strokeLinecap="round" fill="none" />
          </g>

          {/* 变大的主齿轮身（齿尖亮边） */}
          <g>
            {[0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => (
              <g key={a} transform={`rotate(${a} 56 54)`}>
                <rect x={50.5} y={9} width={11} height={12} rx={2.5} fill="#5e7894" stroke={ink} strokeWidth={2.4} />
                <path d="M52.6 11.6h6.8" stroke="#d9e4ef" strokeWidth={1.5} strokeLinecap="round" opacity={0.95} fill="none" />
              </g>
            ))}
          </g>
          <circle cx={56} cy={54} r={32} fill={`url(#${uid}-gear)`} stroke={ink} strokeWidth={3.1} />
          <path d="M31 41a29 29 0 0 1 14 -14" fill="none" stroke="#d9e4ef" strokeWidth={2.2} strokeLinecap="round" opacity={0.85} />
          <g fill="#7e93ac" stroke={ink} strokeWidth={1.6}>
            <circle cx={29} cy={54} r={1.8} />
            <circle cx={83} cy={54} r={1.8} />
            <circle cx={56} cy={27} r={1.8} />
            <circle cx={56} cy={81} r={1.8} />
          </g>
          <g fill="#e6eef6" stroke="none">
            <circle cx={28.5} cy={53.4} r={0.6} />
            <circle cx={82.5} cy={53.4} r={0.6} />
            <circle cx={55.5} cy={26.4} r={0.6} />
            <circle cx={55.5} cy={80.4} r={0.6} />
          </g>

          <g className="pt-head">
            <circle cx={56} cy={54} r={22} fill="#e8eef5" stroke={ink} strokeWidth={2.4} />
            <path d="M42 41a19 19 0 0 1 10 -7.5" fill="none" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" opacity={0.8} />
            <Seasonal season={season} x={26} y={30} />
            <Face
              uid={uid}
              mood={mood}
              cx={56}
              eyeY={51}
              eyeDX={0}
              eyeR={8.2}
              mouthY={66}
              mouthW={12}
              pupil="round"
              ink={ink}
              mouthBase="smile"
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 26l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 28l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M110 94l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
