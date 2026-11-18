import { Face, PetShadow, Seasonal, PET_VIEWBOX, usePetId, type PetProps } from "../petkit";

/**
 * 孢芽皇（mush · 究极期）：人形植物龙骑士——
 * 藤蔓铠甲身，肩部绽放花苞炮，右手藤蔓长鞭上举，
 * 背后叶翼披风，脚下花瓣法阵 + 环绕孢子光粒。
 * 头顶种子芽终成绽放花冠：种子 → 新芽 → 花苞 → 皇冠。
 */
export default function MushStage3({ mood = "normal", shiny = false, season }: PetProps) {
  const uid = usePetId();
  const ink = "#2e4a22";
  return (
    <svg className="bb-pet-svg" viewBox={PET_VIEWBOX} style={{ overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a5e06b" />
          <stop offset="1" stopColor="#4e9c34" />
        </linearGradient>
        <linearGradient id={`${uid}-leaf`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fd45f" />
          <stop offset="1" stopColor="#3c852a" />
        </linearGradient>
        <linearGradient id={`${uid}-cape`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4e9c3a" />
          <stop offset="1" stopColor="#27571d" />
        </linearGradient>
        {shiny && (
          <filter id={`${uid}-hue`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values="135" />
          </filter>
        )}
      </defs>

      {/* 花瓣法阵 */}
      <g className="pt-fx-rune" stroke="#ff9d5c" fill="none" opacity={0.65}>
        <ellipse cx={60} cy={110} rx={38} ry={9} strokeWidth={2} strokeDasharray="6 7" />
        <ellipse cx={60} cy={110} rx={25} ry={6} strokeWidth={1.4} strokeDasharray="3 5" />
      </g>
      <g fill="#ff9d5c" stroke="none" opacity={0.6}>
        <circle cx={24} cy={109} r={1.8} />
        <circle cx={96} cy={109} r={1.8} />
        <circle cx={43} cy={104} r={1.5} />
        <circle cx={77} cy={104} r={1.5} />
      </g>
      <PetShadow cx={60} cy={110} rx={30} />

      <g className="pt-root" filter="drop-shadow(0 0 9px #9fdc6a99)">
        <g filter={shiny ? `url(#${uid}-hue)` : undefined}>
          {/* 环绕孢子光粒 */}
          <g className="pt-fx-orbit" fill="#b7e39a" stroke="none">
            <circle cx={14} cy={50} r={2.8} opacity={0.95} />
            <circle cx={108} cy={38} r={2.4} opacity={0.8} />
            <circle cx={104} cy={80} r={2} opacity={0.65} />
            <circle cx={16} cy={28} r={1.7} opacity={0.5} />
          </g>

          <g className="pt-body">
            {/* 叶翼披风（背后两片大叶） */}
            <g className="pt-cape">
              <path d="M46 60q-25 4 -31 37q13 8 23 3q5 -19 8 -40z" fill={`url(#${uid}-cape)`} stroke={ink} strokeWidth={2.9} strokeLinejoin="round" />
              <path d="M22 90q10 -14 22 -24" fill="none" stroke="#27571d" strokeWidth={1.6} strokeLinecap="round" />
              <path d="M74 60q25 4 31 37q-13 8 -23 3q-5 -19 -8 -40z" fill={`url(#${uid}-cape)`} stroke={ink} strokeWidth={2.9} strokeLinejoin="round" />
              <path d="M98 90q-10 -14 -22 -24" fill="none" stroke="#27571d" strokeWidth={1.6} strokeLinecap="round" />
            </g>

            {/* 尾 + 尾尖叶 */}
            <g className="pt-tail">
              <path d="M88 92q18 3 20 -13" fill="none" stroke="#4e9c34" strokeWidth={8.5} strokeLinecap="round" />
              <path d="M106 81q10 -8 16 -4q-4 10 -15 8z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
            </g>

            {/* 双腿 */}
            <path d="M52 94v13" stroke="#3f7a2e" strokeWidth={8.5} strokeLinecap="round" fill="none" />
            <path d="M68 94v13" stroke="#3f7a2e" strokeWidth={8.5} strokeLinecap="round" fill="none" />
            <ellipse cx={50} cy={109} rx={7.5} ry={5} fill="#5fae3e" stroke={ink} strokeWidth={2.6} />
            <ellipse cx={70} cy={109} rx={7.5} ry={5} fill="#5fae3e" stroke={ink} strokeWidth={2.6} />
            <path d="M47 111l3 -4M51 111.5l3 -4" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />
            <path d="M67 111.5l3 -4M71 111l3 -4" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />

            {/* 藤蔓铠躯干 */}
            <path
              d="M44 98v-24a16 16 0 0 1 32 0v24z"
              fill={`url(#${uid}-b)`}
              stroke={ink}
              strokeWidth={3.2}
              strokeLinejoin="round"
            />
            <path d="M48 74l14 20M72 74l-14 20" stroke={ink} strokeWidth={2} opacity={0.35} fill="none" />
            {/* 胸口种子纹章 */}
            <path
              d="M60 74c2.6 3.8 4.2 5.8 4.2 7.8a4.2 3.8 0 0 1 -8.4 0c0 -2 1.6 -4 4.2 -7.8z"
              fill="#ff9d5c"
              stroke={ink}
              strokeWidth={2.2}
              strokeLinejoin="round"
            />
            {/* 腰带 + 种子大扣 */}
            <path d="M44 88h32" stroke={ink} strokeWidth={5.5} strokeLinecap="round" />
            <circle cx={60} cy={88.5} r={5.5} fill="#ff9d5c" stroke={ink} strokeWidth={2.3} />
            <path d="M60 83.5v-2.5" stroke={ink} strokeWidth={1.7} strokeLinecap="round" />

            {/* 肩部绽放花苞炮 */}
            <ellipse cx={40} cy={70} rx={10} ry={7.5} fill="#4e9c3a" stroke={ink} strokeWidth={2.9} />
            <ellipse cx={80} cy={70} rx={10} ry={7.5} fill="#4e9c3a" stroke={ink} strokeWidth={2.9} />
            <g>
              <path d="M40 57q-6.5 3.5 -6.5 9.5q0 5 6.5 5.5q6.5 -0.5 6.5 -5.5q0 -6 -6.5 -9.5z" fill="#ff9d5c" stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
              <path d="M35.5 60l-3.4 -3.4M44.5 60l3.4 -3.4" stroke={ink} strokeWidth={1.8} strokeLinecap="round" />
              <circle cx={40} cy={64} r={2.6} fill="#a35622" stroke={ink} strokeWidth={1.8} />
              <circle cx={40} cy={63.4} r={1} fill="#ffe14d" stroke="none" />
            </g>
            <g>
              <path d="M80 57q-6.5 3.5 -6.5 9.5q0 5 6.5 5.5q6.5 -0.5 6.5 -5.5q0 -6 -6.5 -9.5z" fill="#ff9d5c" stroke={ink} strokeWidth={2.5} strokeLinejoin="round" />
              <path d="M75.5 60l-3.4 -3.4M84.5 60l3.4 -3.4" stroke={ink} strokeWidth={1.8} strokeLinecap="round" />
              <circle cx={80} cy={64} r={2.6} fill="#a35622" stroke={ink} strokeWidth={1.8} />
              <circle cx={80} cy={63.4} r={1} fill="#ffe14d" stroke="none" />
            </g>

            {/* 左拳套 */}
            <g className="pt-limb-l">
              <path d="M43 64q-12 6 -13 20" fill="none" stroke="#3f7a2e" strokeWidth={7.5} strokeLinecap="round" />
              <path d="M35 71l4 3M32 77l4 3" stroke={ink} strokeWidth={1.6} strokeLinecap="round" opacity={0.5} fill="none" />
              <circle cx={29} cy={92} r={8.5} fill="#5fae3e" stroke={ink} strokeWidth={2.9} />
              <path d="M22 88l5 -1M22 93l5 -1M23 97l5 -1" stroke="#eaf7d8" strokeWidth={2.1} strokeLinecap="round" />
              <g fill="#fff" stroke={ink} strokeWidth={1.4} strokeLinejoin="round">
                <path d="M23 96.5l-2 5.4l5 -1.8z" />
                <path d="M28.5 98.5l0.4 5.4l4 -3z" />
                <path d="M34 96.8l3.6 4l1.6 -4.6z" />
              </g>
            </g>

            {/* 右手藤蔓长鞭上举 */}
            <g className="pt-limb-r">
              <path d="M77 62q13 -3 19 -17" fill="none" stroke="#3f7a2e" strokeWidth={7.5} strokeLinecap="round" />
              <circle cx={97} cy={41} r={8} fill="#5fae3e" stroke={ink} strokeWidth={2.9} />
              <path d="M91 37l5 -1M91 42l5 -1M90 46l5 -1" stroke="#eaf7d8" strokeWidth={2.1} strokeLinecap="round" />
              <g fill="#fff" stroke={ink} strokeWidth={1.4} strokeLinejoin="round">
                <path d="M91.5 36.5l-2 -5.4l5 1.8z" />
                <path d="M97 34.5l0.4 -5.4l4 3z" />
                <path d="M102.5 36.8l3.6 -4l1.6 4.6z" />
              </g>
              {/* 长鞭卷须 */}
              <path d="M97 33q3 -11 -6 -15q-9 -4 -13 3q-3 6 3 9" fill="none" stroke="#4e9c3a" strokeWidth={3.4} strokeLinecap="round" />
              <path d="M92 22l3 -3M85 20l-2 -3" stroke={ink} strokeWidth={1.6} strokeLinecap="round" />
              <path d="M80 31q-7 -2 -9 -8q7 -1 10 6z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={1.8} strokeLinejoin="round" />
              <circle cx={97} cy={41} r={13.5} fill="none" stroke="#9fdc6a" strokeWidth={2} strokeDasharray="4 5" opacity={0.75} />
            </g>

            <g className="pt-head">
              {/* 头侧叶耳（皇级） */}
              <path d="M39 38q-9 -4 -10 -12q9 1 12 9z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
              <path d="M81 38q9 -4 10 -12q-9 1 -12 9z" fill={`url(#${uid}-leaf)`} stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
              {/* 龙首 + 吻部 */}
              <circle cx={60} cy={40} r={22} fill={`url(#${uid}-b)`} stroke={ink} strokeWidth={3.2} />
              <ellipse cx={60} cy={54} rx={11.5} ry={8} fill="#eaf7d8" stroke={ink} strokeWidth={2.4} />
              <g fill={ink} opacity={0.55}>
                <circle cx={57.5} cy={52} r={1.1} />
                <circle cx={62.5} cy={52} r={1.1} />
              </g>
              {/* 身份标志终极：绽放花冠 */}
              <path d="M60 18v-7" stroke={ink} strokeWidth={2.4} strokeLinecap="round" fill="none" />
              <g fill="#ff9d5c" stroke={ink} strokeWidth={1.7}>
                <ellipse cx={60} cy={4.6} rx={2.7} ry={3.6} />
                <g transform="rotate(72 60 9)">
                  <ellipse cx={60} cy={4.6} rx={2.7} ry={3.6} />
                </g>
                <g transform="rotate(144 60 9)">
                  <ellipse cx={60} cy={4.6} rx={2.7} ry={3.6} />
                </g>
                <g transform="rotate(216 60 9)">
                  <ellipse cx={60} cy={4.6} rx={2.7} ry={3.6} />
                </g>
                <g transform="rotate(288 60 9)">
                  <ellipse cx={60} cy={4.6} rx={2.7} ry={3.6} />
                </g>
              </g>
              <circle cx={60} cy={9} r={2.8} fill="#ffd93d" stroke={ink} strokeWidth={2} />
              {/* 战损 */}
              <g stroke={ink} strokeWidth={1.9} strokeLinecap="round" opacity={0.8}>
                <path d="M78 47l5 -4" />
                <path d="M80 50l5 -4" />
              </g>
              <Seasonal season={season} x={92} y={38} />
              <Face
                uid={uid}
                mood={mood}
                cx={60}
                eyeY={47}
                eyeDX={10}
                eyeR={7.4}
                mouthY={57}
                mouthW={14}
                pupil="star"
                ink={ink}
                mouthBase="fang"
                cheek="#ffb98a"
              />
            </g>
          </g>
        </g>
      </g>

      {shiny && (
        <g className="pt-shiny-stars" fill="#fff" stroke="#ffd66e" strokeWidth={0.8}>
          <path d="M10 24l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
          <path d="M110 26l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
          <path d="M110 96l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" />
        </g>
      )}
    </svg>
  );
}
