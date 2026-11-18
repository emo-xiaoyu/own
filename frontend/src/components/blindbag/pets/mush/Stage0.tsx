import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 孢芽（mush · 幼崽期）：草系 · 植物龙方向。
 * 绿色圆润小龙崽：头大身小，短尾带叶，背上两枚叶棘，
 * 头顶一颗橙色种子芽——身份标志，随进化一路升华成花冠。
 * 三件套：种子芽（头）/ 叶棘（背）/ 白爪尖三爪。
 */
export default function MushStage0({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#2e4a22";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a5e06b" />
          <stop offset="1" stopColor="#5fae3e" />
        </linearGradient>
        <linearGradient id={`${uid}-leaf`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fd45f" />
          <stop offset="1" stopColor="#4e9c3a" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      <PetShadow cx={60} cy={108} rx={26} />
      <g className="pt-root" filter={shiny ? `url(#${uid}-hue)` : undefined}>
        {/* 漂浮孢子 */}
        <g className="pt-fx" fill="#b7e39a" opacity={0.75} stroke="none">
          <circle cx={15} cy={44} r={2} />
          <circle cx={104} cy={54} r={2.6} />
          <circle cx={99} cy={30} r={1.7} />
          <circle cx={22} cy={66} r={1.4} />
        </g>

        <g className="pt-body">
          {/* 短尾 + 尾尖小叶 */}
          <g className="pt-tail">
            <path d="M79 95q13 1 14 -9" fill="none" stroke="#5fae3e" strokeWidth={7} strokeLinecap="round" />
            <path d="M92 87q9 1 11 -6q-9 -3 -11 6z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={2.2} strokeLinejoin="round" />
          </g>

          {/* 背上两枚叶棘（画在身子后） */}
          <g fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={2.3} strokeLinejoin="round">
            <path d="M48 76q-9 -6 -11 -16q9 2 15 14z" />
            <path d="M72 76q9 -6 11 -16q-9 2 -15 14z" />
          </g>

          {/* 爪足 */}
          <g className="pt-limb-l">
            <ellipse cx={51} cy={104} rx={7} ry={5.5} fill="#5fae3e" stroke={ink} strokeWidth={2.6} />
            <path d="M48 106l2 -3M52 106.5l2 -3" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />
          </g>
          <g className="pt-limb-r">
            <ellipse cx={69} cy={104} rx={7} ry={5.5} fill="#5fae3e" stroke={ink} strokeWidth={2.6} />
            <path d="M66 106.5l2 -3M70 106l2 -3" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />
          </g>

          {/* 头大身小圆龙崽 */}
          <ellipse cx={60} cy={88} rx={19} ry={16} fill={`url(#${uid}-b)`} stroke={ink} strokeWidth={3.1} />
          <ellipse cx={60} cy={93} rx={11} ry={9.5} fill="#eaf7d8" stroke={ink} strokeWidth={2} opacity={0.95} />

          {/* 小爪手（三爪白爪尖） */}
          <g className="pt-limb-l">
            <circle cx={38} cy={86} r={6} fill="#a5e06b" stroke={ink} strokeWidth={2.5} />
            <g fill="#fff" stroke={ink} strokeWidth={1.3} strokeLinejoin="round">
              <path d="M33.5 90l-1.6 4.6l4.2 -1.4z" />
              <path d="M38 91.6l0.6 4.6l3.4 -2.6z" />
              <path d="M42.4 89.8l3 3.4l1.4 -4z" />
            </g>
          </g>
          <g className="pt-limb-r">
            <circle cx={82} cy={86} r={6} fill="#a5e06b" stroke={ink} strokeWidth={2.5} />
            <g fill="#fff" stroke={ink} strokeWidth={1.3} strokeLinejoin="round">
              <path d="M86.5 90l1.6 4.6l-4.2 -1.4z" />
              <path d="M82 91.6l-0.6 4.6l-3.4 -2.6z" />
              <path d="M77.6 89.8l-3 3.4l-1.4 -4z" />
            </g>
          </g>

          <g className="pt-head">
            {/* 大脑袋 */}
            <circle cx={60} cy={50} r={23} fill={`url(#${uid}-b)`} stroke={ink} strokeWidth={3.1} />
            {/* 头侧叶耳 */}
            <path d="M39 42q-9 -4 -10 -12q9 1 12 9z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={2.3} strokeLinejoin="round" />
            <path d="M81 42q9 -4 10 -12q-9 1 -12 9z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={2.3} strokeLinejoin="round" />
            {/* 身份标志：头顶种子芽 */}
            <path d="M60 27v-8" stroke={ink} strokeWidth={2.4} strokeLinecap="round" fill="none" />
            <path d="M60 24q-7 -5 -12 -3q3 6 12 3z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={1.9} strokeLinejoin="round" />
            <path d="M60 24q7 -5 12 -3q-3 6 -12 3z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={1.9} strokeLinejoin="round" />
            <path
              d="M60 5c3.4 5 5.4 7.6 5.4 10a5.4 4.9 0 0 1 -10.8 0c0 -2.4 2 -5 5.4 -10z"
              fill="#ff9d5c"
              stroke={ink}
              strokeWidth={2.3}
              strokeLinejoin="round"
            />
            <circle cx={58} cy={14} r={1.3} fill="#fff" opacity={0.85} stroke="none" />
            <Seasonal season={season} x={88} y={44} />
            <Face
              uid={uid}
              mood={mood}
              cx={60}
              eyeY={54}
              eyeDX={9.5}
              eyeR={7.6}
              mouthY={67}
              mouthW={12}
              pupil="round"
              ink={ink}
              mouthBase="fang"
              cheek="#ffb98a"
            />
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M14 32l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M105 24l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M106 92l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
