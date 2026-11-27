/**
 * 话园作物图鉴：18 种水果/蔬菜/花的 SVG 插画 + 三个通用生长阶段。
 *
 * 坐标系约定：viewBox 0 0 120 130，地面在 y≈97（土垄顶），植株根部站在垄上。
 * <Mound> 是所有作物共用的土垄（田格与果篮图标用）；CropArt 只画植株本体。
 * 生长阶段（sprout/grow/bloom）是通用剪影——品种成熟才揭晓，保持惊喜感。
 */

export const SPECIES = [
  "strawberry", "apple", "cherry", "mandarin", "grape", "peach",
  "tomato", "carrot", "eggplant", "pumpkin", "corn", "chili",
  "sunflower", "tulip", "rose", "daisy", "dandelion", "lavender",
] as const;

export type SpeciesId = (typeof SPECIES)[number];

export const SPECIES_LABEL: Record<SpeciesId, string> = {
  strawberry: "草莓", apple: "苹果", cherry: "樱桃", mandarin: "橘子", grape: "葡萄", peach: "桃子",
  tomato: "番茄", carrot: "胡萝卜", eggplant: "茄子", pumpkin: "南瓜", corn: "玉米", chili: "辣椒",
  sunflower: "向日葵", tulip: "郁金香", rose: "玫瑰", daisy: "雏菊", dandelion: "蒲公英", lavender: "薰衣草",
};

/* ---------- 画图小工具 ---------- */

const OUT = "#5b4636";
const GREEN = "#7fb356";
const GREEN_D = "#5f9440";
const STEM = "#6f9b4c";

const line = (d: string, stroke = STEM, w = 3.2) => (
  <path d={d} fill="none" stroke={stroke} strokeWidth={w} strokeLinecap="round" />
);
const shape = (d: string, fill: string, sw = 2.6) => (
  <path d={d} fill={fill} stroke={OUT} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round" />
);
const dot = (cx: number, cy: number, r: number, fill: string) => <circle cx={cx} cy={cy} r={r} fill={fill} />;
const gleam = (cx: number, cy: number, rx: number, ry: number, rot = 0, op = 0.5) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#ffffff" opacity={op} transform={`rotate(${rot} ${cx} ${cy})`} />
);

/** 表情脸（画在果实/花头上） */
const Face = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {dot(-3.2, 0, 1.5, "#4a382c")}
    {dot(3.2, 0, 1.5, "#4a382c")}
    <path d="M-2.6 2.6 q2.6 2.8 5.2 0" fill="none" stroke="#4a382c" strokeWidth={1.4} strokeLinecap="round" />
    <ellipse cx={-6.4} cy={2.6} rx={2} ry={1.3} fill="#f2a9a0" opacity={0.6} />
    <ellipse cx={6.4} cy={2.6} rx={2} ry={1.3} fill="#f2a9a0" opacity={0.6} />
  </g>
);

/** 水滴形叶子：(x,y) 为叶柄起点，ang 角度（-90 朝上），len 长度 */
const Leaf = ({ x, y, len, ang, fill = GREEN }: { x: number; y: number; len: number; ang: number; fill?: string }) => {
  const d = `M0 0 C ${len * 0.38} ${-len * 0.16} ${len * 0.62} ${-len * 0.42} ${len * 0.72} ${-len * 0.62} C ${len * 0.3} ${-len * 0.56} ${len * 0.08} ${-len * 0.26} 0 0 Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${ang})`}>
      {shape(d, fill)}
      {line(`M${len * 0.1} ${-len * 0.06} L${len * 0.6} ${-len * 0.52}`, GREEN_D, 1.3)}
    </g>
  );
};

/** 土垄：田格与果篮图标共用 */
export function Mound() {
  return (
    <g>
      {shape("M12 122 Q12 97 60 97 Q108 97 108 122 Z", "#c9ae85")}
      {line("M24 107 Q60 97 96 107", "#a98d62", 2.2)}
      <g stroke={GREEN_D} strokeWidth={2} strokeLinecap="round" fill="none">
        <path d="M14 116 q-1 -7 2 -10" />
        <path d="M18 117 q2 -6 5 -8" />
        <path d="M104 115 q1 -7 -2 -10" />
        <path d="M100 116 q-2 -6 -5 -8" />
      </g>
    </g>
  );
}

/* ---------- 各作物本体（根部站在 y≈97 的垄顶上） ---------- */

const berryFruit = (
  <>
    {shape("M0 -7 C 6 -7 8.4 -2 6.2 3 C 4.4 7.4 2 10.4 0 11.6 C -2 10.4 -4.4 7.4 -6.2 3 C -8.4 -2 -6 -7 0 -7 Z", "#e85d5d")}
    {shape("M-4.6 -6.2 l1.6 2.2 l-2.6 0.4 Z M4.6 -6.2 l-1.6 2.2 l2.6 0.4 Z M0 -7.4 l0 2.6 Z", GREEN_D, 1.4)}
    {dot(-2.4, -1.6, 0.85, "#ffe3a3")}
    {dot(2.4, 0.2, 0.85, "#ffe3a3")}
    {dot(0, 4.6, 0.85, "#ffe3a3")}
    {gleam(-2.6, -3.4, 2.4, 1.6, -30)}
  </>
);

const ART: Record<SpeciesId, React.ReactNode> = {
  strawberry: (
    <g>
      {line("M60 96 C 60 88 60 82 60 74")}
      <Leaf x={60} y={78} len={18} ang={-155} />
      <Leaf x={60} y={78} len={18} ang={-25} />
      <Leaf x={60} y={84} len={14} ang={30} fill={GREEN_D} />
      <g transform="translate(42 84) rotate(-12) scale(1.18)">{berryFruit}</g>
      <g transform="translate(78 87) rotate(14) scale(1.05)">{berryFruit}</g>
      <g transform="translate(60 56)">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx={0} cy={-4.8} rx={2.8} ry={3.6} fill="#fffdf6" stroke={OUT} strokeWidth={1.8} transform={`rotate(${a})`} />
        ))}
        <circle cx={0} cy={0} r={2.3} fill="#f2b53c" />
      </g>
      <Face x={42} y={88} s={1} />
    </g>
  ),
  apple: (
    <g>
      {line("M60 96 C 59 86 58 76 58 66", "#9a6b4f", 7)}
      {shape("M60 64 C 40 64 32 52 36 40 C 40 28 56 24 66 28 C 84 24 94 36 90 50 C 87 61 76 66 60 64 Z", GREEN)}
      <circle cx={48} cy={52} r={7} fill="#e85d5d" stroke={OUT} strokeWidth={2.6} />
      <circle cx={70} cy={46} r={6.4} fill="#e85d5d" stroke={OUT} strokeWidth={2.6} />
      <circle cx={58} cy={68} r={6.6} fill="#e85d5d" stroke={OUT} strokeWidth={2.6} />
      {line("M48 45 q0 -3 2 -5", "#7a4a2b", 1.8)}
      {line("M70 39.5 q0 -3 2 -4", "#7a4a2b", 1.8)}
      {line("M58 61.5 q0 -3 2 -4", "#7a4a2b", 1.8)}
      {gleam(45.6, 49.6, 2.6, 1.8, -32)}
      {gleam(67.8, 43.8, 2.3, 1.6, -32)}
      {gleam(55.6, 65.6, 2.4, 1.7, -32)}
      <Leaf x={88} y={34} len={12} ang={-60} fill={GREEN_D} />
      <Face x={48} y={54} s={0.9} />
    </g>
  ),
  cherry: (
    <g>
      {line("M60 62 C 52 66 48 72 45 78", GREEN_D, 2.4)}
      {line("M60 62 C 66 68 70 74 72 80", GREEN_D, 2.4)}
      <Leaf x={60} y={60} len={14} ang={-100} />
      <Leaf x={60} y={60} len={13} ang={-55} fill={GREEN_D} />
      <circle cx={45} cy={84} r={8} fill="#d9463e" stroke={OUT} strokeWidth={2.6} />
      <circle cx={72} cy={86} r={7.2} fill="#d9463e" stroke={OUT} strokeWidth={2.6} />
      {gleam(42.4, 81.2, 2.8, 1.9, -32)}
      {gleam(69.8, 83.6, 2.4, 1.6, -32)}
      {line("M56 58 q3 -4 7 -5", GREEN_D, 2)}
      <Face x={45} y={86} s={0.9} />
    </g>
  ),
  mandarin: (
    <g>
      {shape("M60 88 C 42 88 34 78 36 68 C 38 58 50 52 60 54 C 70 52 82 58 84 68 C 86 78 78 88 60 88 Z", GREEN)}
      <circle cx={50} cy={74} r={8.6} fill="#f2a24d" stroke={OUT} strokeWidth={2.6} />
      <circle cx={68} cy={76} r={8} fill="#f2a24d" stroke={OUT} strokeWidth={2.6} />
      <circle cx={59} cy={60} r={7.6} fill="#f2a24d" stroke={OUT} strokeWidth={2.6} />
      {dot(46.6, 70.4, 1, "#d9822b")}
      {dot(53, 78, 1, "#d9822b")}
      {dot(64.6, 72.6, 1, "#d9822b")}
      {dot(71, 79.6, 1, "#d9822b")}
      {gleam(47.4, 71.2, 3, 2, -32)}
      {gleam(65.6, 73.2, 2.7, 1.8, -32)}
      <Leaf x={85} y={58} len={12} ang={-38} fill={GREEN_D} />
      <Face x={50} y={76} s={0.85} />
    </g>
  ),
  grape: (
    <g>
      {line("M60 60 C 58 52 62 46 60 40", STEM, 2.6)}
      <Leaf x={60} y={44} len={14} ang={-120} />
      <Leaf x={60} y={44} len={13} ang={-45} fill={GREEN_D} />
      <path d="M66 46 q6 -2 8 -7" fill="none" stroke={GREEN_D} strokeWidth={1.8} strokeLinecap="round" />
      {[[48, 60], [60, 58], [72, 60], [53, 70], [66, 69], [60, 80]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={5.8} fill="#9a6bb5" stroke={OUT} strokeWidth={2.6} />
      ))}
      {gleam(45.8, 57.8, 2, 1.4, -32)}
      {gleam(57.8, 55.8, 2, 1.4, -32)}
      <Face x={60} y={60} s={0.72} />
    </g>
  ),
  peach: (
    <g>
      {line("M60 96 C 60 90 60 84 60 78", "#9a6b4f", 5.4)}
      {line("M60 82 C 52 78 46 74 42 68", "#9a6b4f", 3.8)}
      {line("M60 82 C 68 78 74 74 78 68", "#9a6b4f", 3.8)}
      <g transform="translate(40 58)">
        {shape("M0 -10 C 7 -10 10.6 -4.6 9 1.4 C 7.6 6.6 3.6 10 0 11 C -3.6 10 -7.6 6.6 -9 1.4 C -10.6 -4.6 -7 -10 0 -10 Z", "#f7b1a3")}
        {line("M0 -10 q1 6 0.2 20.4", "#e08a7e", 1.4)}
        <path d="M0 -10 q-1.6 -3.4 -5 -4 M0 -10 q1.6 -3.4 5 -4" fill="none" stroke={GREEN_D} strokeWidth={2} strokeLinecap="round" />
        {gleam(-3.4, -4.4, 3.2, 2.2, -30)}
      </g>
      <g transform="translate(78 60) scale(0.82)">
        {shape("M0 -10 C 7 -10 10.6 -4.6 9 1.4 C 7.6 6.6 3.6 10 0 11 C -3.6 10 -7.6 6.6 -9 1.4 C -10.6 -4.6 -7 -10 0 -10 Z", "#f7b1a3")}
        {line("M0 -10 q1 6 0.2 20.4", "#e08a7e", 1.4)}
        {gleam(-3.4, -4.4, 3.2, 2.2, -30)}
      </g>
      <Leaf x={74} y={68} len={14} ang={-140} />
      <Leaf x={46} y={68} len={12} ang={-35} fill={GREEN_D} />
      <Face x={40} y={60} s={1} />
    </g>
  ),
  tomato: (
    <g>
      {line("M60 96 C 60 84 60 72 60 58", STEM, 3.4)}
      <Leaf x={60} y={84} len={16} ang={-145} />
      <Leaf x={60} y={76} len={15} ang={-30} />
      <g transform="translate(46 78)">
        {line("M10 0 L4 -4", STEM, 2.2)}
        <circle cx={0} cy={0} r={9.6} fill="#ec6a5f" stroke={OUT} strokeWidth={2.6} />
        {shape("M-5 -7 l2.4 3 l-3.4 0.6 Z M0 -9 l0 3.6 M5 -7 l-2.4 3 l3.4 0.6 Z", GREEN_D, 1.6)}
        {gleam(-2.8, -2.8, 3.4, 2.2, -32)}
      </g>
      <g transform="translate(71 66)">
        <circle cx={0} cy={0} r={8.2} fill="#ec6a5f" stroke={OUT} strokeWidth={2.6} />
        {shape("M-4.4 -6 l2 2.6 l-3 0.5 Z M0 -7.6 l0 3.2 M4.4 -6 l-2 2.6 l3 0.5 Z", GREEN_D, 1.6)}
        {gleam(-2.6, -2.4, 2.8, 1.8, -32)}
      </g>
      <Face x={46} y={80} s={0.85} />
    </g>
  ),
  carrot: (
    <g>
      <g transform="translate(52 72) rotate(-14) scale(1.15)">
        {shape("M0 -6 C 7 -6 11 -1 9 6 C 7.4 11 4 15 1.6 17.6 C -1 14 -5 9.6 -6.6 4 C -8.4 -2 -5 -6 0 -6 Z", "#f28c3e")}
        {line("M-4.4 1.6 q5 2 10.4 0.6", "#d9702a", 1.4)}
        {line("M-3.6 7.4 q4.4 1.8 8.6 0.2", "#d9702a", 1.4)}
        {gleam(-2.6, -2, 2.6, 1.8, -30)}
        <Leaf x={0} y={-6} len={14} ang={-80} fill={GREEN_D} />
        <Leaf x={0} y={-6} len={13} ang={-40} />
        <Leaf x={0} y={-6} len={12} ang={-120} fill={GREEN_D} />
      </g>
      <g transform="translate(82 90)">
        <Leaf x={0} y={2} len={12} ang={-70} fill={GREEN_D} />
        <Leaf x={0} y={2} len={11} ang={-110} />
        <Leaf x={0} y={2} len={10} ang={-35} fill={GREEN_D} />
      </g>
      <Face x={52} y={82} s={0.9} />
    </g>
  ),
  eggplant: (
    <g>
      {line("M60 96 C 60 88 59 80 58 72", STEM, 3.2)}
      <Leaf x={60} y={86} len={15} ang={-140} />
      <Leaf x={60} y={78} len={14} ang={-25} />
      <g transform="translate(47 80) rotate(10) scale(1.12)">
        {shape("M0 -8 C 5.6 -8 8 -2 7 4.6 C 6.2 10.6 3 16.4 0.4 19.4 C -3 17.8 -6.2 12 -7 5.4 C -8 -1.6 -5.4 -8 0 -8 Z", "#8a5bb0")}
        {shape("M-4.4 -7.2 l4.4 -3.6 l4.4 3.6 l-1.6 2.2 l-2.8 -1.6 l-2.8 1.6 Z", GREEN_D)}
        {gleam(-2.6, -2.6, 2.6, 5, 12)}
      </g>
      <g transform="translate(71 72) rotate(-10) scale(0.95)">
        {shape("M0 -8 C 5.6 -8 8 -2 7 4.6 C 6.2 10.6 3 16.4 0.4 19.4 C -3 17.8 -6.2 12 -7 5.4 C -8 -1.6 -5.4 -8 0 -8 Z", "#8a5bb0")}
        {shape("M-4.4 -7.2 l4.4 -3.6 l4.4 3.6 l-1.6 2.2 l-2.8 -1.6 l-2.8 1.6 Z", GREEN_D)}
        {gleam(-2.6, -2.6, 2.6, 5, 12)}
      </g>
      <Face x={47} y={86} s={0.9} />
    </g>
  ),
  pumpkin: (
    <g>
      {line("M22 112 C 30 106 38 104 46 104", GREEN_D, 2.4)}
      <Leaf x={30} y={108} len={12} ang={-150} />
      <path d="M92 108 q7 -3 8 -9 q0.5 -3.4 -2.4 -3.6 q-2.4 -0.2 -2 2.4" fill="none" stroke={GREEN_D} strokeWidth={1.8} strokeLinecap="round" />
      <g transform="translate(60 90)">
        <ellipse cx={0} cy={0} rx={26} ry={18} fill="#ef9d3f" stroke={OUT} strokeWidth={2.6} />
        <path d="M-13 -16.6 C -17 -6 -17 6 -13 16.6 M0 -18 C -3 -6 -3 6 0 18 M13 -16.6 C 17 -6 17 6 13 16.6" fill="none" stroke="#c97b25" strokeWidth={2} />
        {shape("M-3 -17.4 q3 -4 6 0 l-1.4 3 l-3.2 0 Z", "#6d8f3e")}
        <path d="M9 -18 q4 -6 9 -6" fill="none" stroke={GREEN_D} strokeWidth={1.8} strokeLinecap="round" />
        {gleam(-12, -7, 6, 4.4, -24)}
        <Face x={0} y={0} s={1.15} />
      </g>
    </g>
  ),
  corn: (
    <g>
      {line("M58 96 C 58 76 58 56 58 36", STEM, 4)}
      <Leaf x={58} y={88} len={22} ang={-118} />
      <Leaf x={58} y={78} len={22} ang={-55} />
      <Leaf x={58} y={62} len={19} ang={-125} />
      {line("M58 36 l-4 -9 M58 36 l1 -10 M58 36 l5 -8", "#e8b23e", 2)}
      <g transform="translate(73 62) rotate(16) scale(1.18)">
        {shape("M0 -13 C 6.6 -13 9.6 -6 9 2 C 8.4 8.6 5 13.6 0 15.6 C -5 13.6 -8.4 8.6 -9 2 C -9.6 -6 -6.6 -13 0 -13 Z", "#f4c542")}
        {dot(-3.6, -7, 1.15, "#d9a52b")}
        {dot(2.8, -8.4, 1.15, "#d9a52b")}
        {dot(0.4, -2.6, 1.15, "#d9a52b")}
        {dot(-4.6, 0.6, 1.15, "#d9a52b")}
        {dot(3.4, -1.4, 1.15, "#d9a52b")}
        {dot(-1, 5.6, 1.15, "#d9a52b")}
        {dot(4.2, 4.6, 1.15, "#d9a52b")}
        {shape("M-7 9 C -10.6 2.6 -10.6 -6.4 -6.6 -12.6 C -4.4 -6 -4.4 2 -5.4 9.6 Z", GREEN_D)}
        {gleam(-3.4, -9.4, 2.6, 1.7, -32)}
      </g>
      <Face x={73} y={59} s={0.9} />
    </g>
  ),
  chili: (
    <g>
      {line("M60 96 C 60 88 60 80 60 72", STEM, 3)}
      <Leaf x={60} y={84} len={15} ang={-140} />
      <Leaf x={60} y={76} len={14} ang={-30} />
      <g transform="translate(47 78) rotate(12) scale(1.2)">
        {line("M0 -8 q0 -3 0 -5", GREEN_D, 2)}
        {shape("M0 -6 C 4.4 -6 6.4 0 5.6 5.4 C 5 10 2.6 15 0.4 18.4 C -2.6 16.6 -5 11 -5.4 5.6 C -5.8 0 -4 -6 0 -6 Z", "#e0523f")}
        {gleam(-1.6, -1, 1.9, 4.6, 10)}
      </g>
      <g transform="translate(66 82) rotate(-10) scale(1.05)">
        {line("M0 -8 q0 -3 0 -5", GREEN_D, 2)}
        {shape("M0 -6 C 4.4 -6 6.4 0 5.6 5.4 C 5 10 2.6 15 0.4 18.4 C -2.6 16.6 -5 11 -5.4 5.6 C -5.8 0 -4 -6 0 -6 Z", "#e0523f")}
        {gleam(-1.6, -1, 1.9, 4.6, 10)}
      </g>
      <Face x={47} y={84} s={0.85} />
    </g>
  ),
  sunflower: (
    <g>
      {line("M60 96 C 60 80 60 62 60 46", STEM, 4)}
      <Leaf x={60} y={84} len={20} ang={-130} />
      <Leaf x={60} y={72} len={19} ang={-45} />
      <g transform="translate(60 34)">
        {Array.from({ length: 14 }, (_, i) => (
          <ellipse key={i} cx={0} cy={-15} rx={4.6} ry={9.4} fill="#f6c344" stroke={OUT} strokeWidth={2.2} transform={`rotate(${i * (360 / 14)})`} />
        ))}
        <circle cx={0} cy={0} r={10.6} fill="#8a5a38" stroke={OUT} strokeWidth={2.6} />
        {dot(-3, -2, 1, "#6d4426")}
        {dot(2.6, -3.6, 1, "#6d4426")}
        {dot(4, 1.6, 1, "#6d4426")}
        {dot(-1.6, 3.4, 1, "#6d4426")}
        {dot(0.6, 0.4, 1, "#6d4426")}
        <Face x={0} y={2} s={1} />
      </g>
    </g>
  ),
  tulip: (
    <g>
      {line("M60 96 C 60 84 60 72 60 62", STEM, 3.2)}
      {shape("M58 96 C 48 88 44 76 46 64 C 52 72 56 82 58 92 Z", GREEN)}
      {shape("M62 96 C 72 88 76 76 74 64 C 68 72 64 82 62 92 Z", GREEN)}
      <g transform="translate(60 50)">
        {shape("M-11 2 C -13 -8 -8.6 -17 -4.6 -19 C -2.4 -14.4 2.4 -14.4 4.6 -19 C 8.6 -17 13 -8 11 2 C 8 8.6 -8 8.6 -11 2 Z", "#ef8fae")}
        <path d="M-4.6 -18.6 C -6 -10 -6.4 -2 -5.6 4 M4.6 -18.6 C 6 -10 6.4 -2 5.6 4" fill="none" stroke="#d96a92" strokeWidth={1.5} strokeLinecap="round" />
        <Face x={0} y={2} s={1} />
      </g>
    </g>
  ),
  rose: (
    <g>
      {line("M60 96 C 60 86 60 76 60 66", STEM, 3.2)}
      <Leaf x={60} y={86} len={14} ang={-135} />
      <Leaf x={60} y={78} len={13} ang={-30} />
      <g transform="translate(60 52)">
        <circle cx={0} cy={0} r={14.6} fill="#e06a8a" stroke={OUT} strokeWidth={2.6} />
        <path d="M0 -13 C 8 -13 13 -7 13 0 C 13 8 7 13 0 13 C -7 13 -13 8 -13 0 C -13 -6 -9 -11 -3 -12" fill="none" stroke="#c74a70" strokeWidth={2.4} strokeLinecap="round" />
        <path d="M0 -7 C 4.4 -7 7.6 -3.6 7.6 0.6 C 7.6 5 4 7.6 0 7.6 C -3.6 7.6 -7 5 -7 1.4" fill="none" stroke="#c74a70" strokeWidth={2.2} strokeLinecap="round" />
        <circle cx={0} cy={0} r={2.8} fill="#c74a70" />
        <Face x={0} y={1} s={0.8} />
      </g>
    </g>
  ),
  daisy: (
    <g>
      {line("M60 96 C 58 84 56 72 54 60", STEM, 2.8)}
      {line("M62 96 C 68 86 72 76 76 68", STEM, 2.6)}
      <Leaf x={60} y={88} len={13} ang={-140} />
      <g transform="translate(52 48)">
        {Array.from({ length: 10 }, (_, i) => (
          <ellipse key={i} cx={0} cy={-9.4} rx={3} ry={7} fill="#fffdf6" stroke={OUT} strokeWidth={2} transform={`rotate(${i * 36})`} />
        ))}
        <circle cx={0} cy={0} r={5.4} fill="#f2b53c" stroke={OUT} strokeWidth={2.2} />
        <Face x={0} y={2} s={0.8} />
      </g>
      <g transform="translate(78 60) scale(0.7)">
        {Array.from({ length: 10 }, (_, i) => (
          <ellipse key={i} cx={0} cy={-9.4} rx={3} ry={7} fill="#fffdf6" stroke={OUT} strokeWidth={2} transform={`rotate(${i * 36})`} />
        ))}
        <circle cx={0} cy={0} r={5.4} fill="#f2b53c" stroke={OUT} strokeWidth={2.2} />
      </g>
    </g>
  ),
  dandelion: (
    <g>
      {line("M58 96 C 57 84 57 72 57 58", STEM, 2.6)}
      <Leaf x={56} y={96} len={15} ang={-155} fill={GREEN_D} />
      <Leaf x={60} y={96} len={14} ang={-25} fill={GREEN_D} />
      <g transform="translate(57 44)">
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i * 36) * (Math.PI / 180);
          return (
            <g key={i}>
              <line x1={0} y1={0} x2={+(Math.cos(a) * 11).toFixed(1)} y2={+(Math.sin(a) * 11).toFixed(1)} stroke="#cfc2ab" strokeWidth={1.3} />
              <circle cx={+(Math.cos(a) * 13.8).toFixed(1)} cy={+(Math.sin(a) * 13.8).toFixed(1)} r={3.9} fill="#fffdf6" stroke={OUT} strokeWidth={1.6} />
            </g>
          );
        })}
        <circle cx={0} cy={0} r={3.8} fill="#d9cdb8" />
        <Face x={0} y={2} s={0.62} />
      </g>
      <g transform="translate(89 26)" opacity={0.85}>
        {dot(0, 4, 2.2, "#fffdf6")}
        <g stroke="#cfc2ab" strokeWidth={1.2}>
          <line x1={0} y1={2} x2={-4.4} y2={-4} />
          <line x1={0} y1={2} x2={0} y2={-5.4} />
          <line x1={0} y1={2} x2={4.4} y2={-4} />
        </g>
      </g>
      <g transform="translate(34 28)" opacity={0.7}>
        {dot(0, 4, 2, "#fffdf6")}
        <g stroke="#cfc2ab" strokeWidth={1.2}>
          <line x1={0} y1={2} x2={-3.6} y2={-3.6} />
          <line x1={0} y1={2} x2={0} y2={-4.8} />
          <line x1={0} y1={2} x2={3.6} y2={-3.6} />
        </g>
      </g>
    </g>
  ),
  lavender: (
    <g>
      {[[-15, 56, -12], [-5, 66, -5], [5, 62, 4], [14, 50, 12]].map(([dx, h, rot], gi) => (
        <g key={gi} transform={`translate(${60 + dx} 96) rotate(${rot})`}>
          {line(`M0 0 C ${dx * 0.15} ${-h * 0.4} ${-dx * 0.12} ${-h * 0.72} 0 ${-h}`, STEM, 2.2)}
          {[-h + 4, -h + 10, -h + 16, -h + 22, -h + 28].map((y, i) => (
            <ellipse key={i} cx={i % 2 ? -2.3 : 2.3} cy={y} rx={2.7} ry={4.2} fill="#9a7bc9" stroke={OUT} strokeWidth={1.5} />
          ))}
        </g>
      ))}
      <Face x={65} y={38} s={0.5} />
    </g>
  ),
};

/** 成熟作物（不含土垄；搭配 <Mound> 使用） */
export function CropArt({ species }: { species: SpeciesId }) {
  return <>{ART[species]}</>;
}

/* ---------- 通用生长阶段（品种揭晓前；嫩芽带随机表情） ---------- */

export type StageFaceVariant = "happy" | "giggle" | "surprised" | "shy" | "sleepy";
const FACE_VARIANTS: StageFaceVariant[] = ["happy", "giggle", "surprised", "shy", "sleepy"];

const STAGE_FACE_INK = "#4a382c";

/** 五种小表情，按 plant.id 稳定随机（刷新不变） */
function StageFace({ variant, x, y, s = 1 }: { variant: StageFaceVariant; x: number; y: number; s?: number }) {
  const ink = STAGE_FACE_INK;
  const mouth = "M-2.4 2.6 q2.4 2.6 4.8 0";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {variant === "happy" && (
        <>
          {dot(-3.2, 0, 1.5, ink)}
          {dot(3.2, 0, 1.5, ink)}
          <path d={mouth} fill="none" stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
        </>
      )}
      {variant === "giggle" && (
        <>
          <path d="M-4.6 0.4 q1.6 -2.6 3.2 0" fill="none" stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
          <path d="M1.4 0.4 q1.6 -2.6 3.2 0" fill="none" stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
          <path d="M-2.2 2.8 q2.2 2.4 4.4 0" fill="none" stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
        </>
      )}
      {variant === "surprised" && (
        <>
          {dot(-3.2, 0, 1.5, ink)}
          {dot(3.2, 0, 1.5, ink)}
          <circle cx={0} cy={3.2} r={1.9} fill={ink} />
        </>
      )}
      {variant === "shy" && (
        <>
          <path d="M-4.8 0.6 q1.6 1.8 3.2 0" fill="none" stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
          <path d="M1.6 0.6 q1.6 1.8 3.2 0" fill="none" stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
          <path d="M-1.4 3 q1.4 1.1 2.8 0" fill="none" stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
          <ellipse cx={-6.2} cy={2.4} rx={2} ry={1.3} fill="#f2a9a0" opacity={0.65} />
          <ellipse cx={6.2} cy={2.4} rx={2} ry={1.3} fill="#f2a9a0" opacity={0.65} />
        </>
      )}
      {variant === "sleepy" && (
        <>
          <path d="M-4.8 -0.4 q1.6 2.2 3.2 0" fill="none" stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
          <path d="M1.6 -0.4 q1.6 2.2 3.2 0" fill="none" stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
          <path d="M-1.6 3 q1.6 1.2 3.2 0" fill="none" stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
          <text x={6.4} y={-4.4} fontSize={6.5} fontWeight={700} fill="#a08c74" className="font-display">
            z
          </text>
          <text x={10} y={-8} fontSize={5} fontWeight={700} fill="#a08c74" opacity={0.7} className="font-display">
            z
          </text>
        </>
      )}
    </g>
  );
}

/** 每种表情配一句气泡里露出的心情文字 */
const MOOD_PHRASES: Record<StageFaceVariant, string> = {
  happy: "今天超开心",
  giggle: "嘻嘻嘻",
  surprised: "哇!!",
  shy: "别看我嘛",
  sleepy: "呼……zzz",
};

/** 聊天气泡：随机表情在气泡里，下面露出一句心情文字；尾巴指向嫩芽 */
function MoodBubble({ variant, x, y }: { variant: StageFaceVariant; x: number; y: number }) {
  const phrase = MOOD_PHRASES[variant];
  const w = Math.max(42, phrase.length * 8.5 + 12);
  const h = 36;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="mg-q">
        <path
          d={`M-6 ${h / 2 - 0.8} L0 ${h / 2 + 7} L6 ${h / 2 - 0.8} Z`}
          fill="#fffdf6"
          stroke={OUT}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={9} fill="#fffdf6" stroke={OUT} strokeWidth={2} />
        <rect x={-5.5} y={h / 2 - 3.2} width={11} height={4} fill="#fffdf6" />
        <StageFace variant={variant} x={0} y={-4.5} s={0.68} />
        <text x={0} y={12.5} textAnchor="middle" fontSize={8} fontWeight={600} fill="#6d5a48" className="font-display">
          {phrase}
        </text>
      </g>
    </g>
  );
}

/** sprout（0-8h）/ grow（8-16h）/ bloom（16-24h）的通用植株；表情随机取，调用方按节拍重渲染即随机轮换 */
export function StageArt({ stage }: { stage: "sprout" | "grow" | "bloom" }) {
  const face = FACE_VARIANTS[Math.floor(Math.random() * FACE_VARIANTS.length)];
  return (
    <g className="mg-sway">
      {stage === "sprout" && (
        <g>
          {line("M60 96 q0 -6 0 -12", STEM, 2.6)}
          <g transform="translate(60 85)">
            {shape("M0 0 C -6 -2 -10 -7 -10 -12 C -4 -10 -1 -5 0 0 Z", GREEN)}
            {shape("M0 0 C 6 -2 10 -7 10 -12 C 4 -10 1 -5 0 0 Z", GREEN_D)}
          </g>
          <MoodBubble variant={face} x={60} y={40} />
        </g>
      )}
      {stage === "grow" && (
        <g>
          {line("M60 96 C 60 84 60 72 60 60", STEM, 3.2)}
          <Leaf x={60} y={86} len={16} ang={-142} />
          <Leaf x={60} y={76} len={15} ang={-28} />
          <Leaf x={60} y={66} len={12} ang={-108} fill={GREEN_D} />
          <MoodBubble variant={face} x={60} y={26} />
        </g>
      )}
      {stage === "bloom" && (
        <g>
          {line("M60 96 C 60 84 60 72 60 60", STEM, 3.2)}
          <Leaf x={60} y={86} len={16} ang={-140} />
          <Leaf x={60} y={78} len={14} ang={-26} />
          <g transform="translate(60 50)">
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx={0} cy={-7} rx={4.2} ry={6.2} fill="#f4b8c8" stroke={OUT} strokeWidth={2} transform={`rotate(${a})`} />
            ))}
            <circle cx={0} cy={0} r={3.8} fill="var(--gh-gold)" stroke={OUT} strokeWidth={1.4} />
          </g>
          <MoodBubble variant={face} x={60} y={13} />
        </g>
      )}
    </g>
  );
}
