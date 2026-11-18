import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "motion/react";
import { animate, spring, stagger } from "animejs";
import { Droplets, Check } from "lucide-react";

import { PlantSprite } from "@/components/garden/PlantSprite";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { buildBeds, SPECIES_META, type PlantState } from "@/lib/botany";
import { useSeason } from "@/lib/season";
import { useScenePhase } from "@/lib/scene";
import type { Note } from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * QQ 农场式漫画农田：俯视网格，一块土垄格 = 一篇笔记。
 * - 格子里作物按阶段长大，成熟（已公开）头顶闪「可采收」星标
 * - 空格子是翻好的地，等着下一粒种子
 * - 稻草人/干草垛/浇水壶站场，蜗牛瓢虫巡逻，蝴蝶绕花
 */

/** 网格：3 行（畦A/B/C）× 5 列 */
const COLS = 5;
const GRID_X = 122;
const GRID_Y = 148;
const PLOT_W = 150;
const PLOT_H = 64;
const PLOT_DX = 172;
const ROW_DY = 112;
const BED_LETTERS = ["A", "B", "C"];

/** 漫画配色（土/草/木） */
const C = {
  soil: "#9c6b44",
  soilLight: "#b08356",
  soilDark: "#6b4226",
  furrow: "#7a4a2e",
  outline: "#4a3018",
  grass: "#8ec75f",
  grassDark: "#5e9a3e",
  grassBlade: "#4e8c34",
  wood: "#c99b6a",
  woodDark: "#8a5f3a",
  woodOutline: "#5a3a22",
  plank: "#e0b578",
  hay: "#ecc96a",
  hayDark: "#b9953e",
  metal: "#8aa5bd",
  shirt: "#7a9ec9",
};

/** 入场弹簧：轻质量、硬弹簧、轻微过冲 */
const POP_SPRING = spring({ mass: 1, stiffness: 85, damping: 11 });

const LEGEND: Array<{ state: PlantState; label: string }> = [
  { state: "sprout", label: "幼苗 · 刚记下" },
  { state: "bud", label: "生长 · 持续在写" },
  { state: "bloom", label: "开花 · 已公开" },
  { state: "wilted", label: "打蔫 · 荒了两周" },
];

export function GardenBeds({
  notes,
  linkTo,
}: {
  notes: Note[];
  linkTo?: (n: Note) => string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [watered, setWatered] = useState(false);
  const prefersReduced = useReducedMotion();
  const season = useSeason((s) => s.season);
  const phase = useScenePhase();

  const isWinter = season === "winter";
  const isAutumn = season === "autumn";
  const faunaOut = isWinter || phase === "night"; // 怕冷的、夜里活动的都回家

  // 漫画场景按季节换草地色
  const grassFill = isWinter ? "#dfeccc" : isAutumn ? "#b7c96a" : C.grass;
  const grassEdge = isWinter ? "#a8bd92" : isAutumn ? "#8aa040" : C.grassDark;

  const beds = useMemo(() => buildBeds(notes, 3, COLS, linkTo), [notes, linkTo]);
  const thirstyCount = useMemo(
    () => beds.flatMap((b) => b.plants).filter((p) => p.state === "wilted").length,
    [beds],
  );
  const bloomCount = useMemo(
    () => beds.flatMap((b) => b.plants).filter((p) => p.state === "bloom").length,
    [beds],
  );
  /** 空花园也铺满翻好的地，比一个空盒子更有盼头 */
  const displayBeds = beds.length
    ? beds
    : [
        { name: "虚位以待", plants: [] },
        { name: "虚位以待", plants: [] },
        { name: "虚位以待", plants: [] },
      ];

  // 雨滴（浇水时靠 CSS 下三阵）
  const drops = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        cx: 90 + i * 54 + (i % 3) * 16,
        cy: 130 + (i % 4) * 68,
        delay: `${(i * 0.12).toFixed(2)}s`,
      })),
    [],
  );

  // 草丛（前景装饰）
  const tufts = useMemo(
    () =>
      [
        [16, 442], [108, 448], [262, 444], [398, 450], [548, 446],
        [698, 450], [828, 444], [952, 448], [60, 132], [946, 136],
      ] as Array<[number, number]>,
    [],
  );

  useGSAP(
    () => {
      const root = wrapRef.current;
      if (!root) return;
      const plants = Array.from(root.querySelectorAll<SVGGElement>("[data-plant]"));
      if (plants.length === 0) return;

      if (prefersReduced) return; // 保持可见即可

      gsap.set(plants, { opacity: 0, scale: 0 });
      ScrollTrigger.create({
        trigger: root,
        start: "top 82%",
        once: true,
        onEnter: () => {
          animate(plants, {
            opacity: 1,
            scale: 1,
            delay: stagger(80),
            duration: 500,
            ease: POP_SPRING,
          });
        },
      });

      // 蝴蝶绕着农田上空打转
      const fly = root.querySelector(".gh-butterfly");
      if (fly) {
        gsap.to(fly, {
          motionPath: {
            path: [
              { x: 0, y: 0 },
              { x: 60, y: -24 },
              { x: 130, y: -6 },
              { x: 70, y: 18 },
              { x: 0, y: 0 },
            ],
          },
          duration: 12,
          repeat: -1,
          ease: "none",
        });
      }
    },
    { scope: wrapRef, dependencies: [beds, prefersReduced] },
  );

  const water = () => {
    if (watered) return;
    setWatered(true);
    const root = wrapRef.current;
    if (!root || prefersReduced) return;
    const wilted = Array.from(root.querySelectorAll<SVGGElement>("[data-plant-wilted]"));
    if (wilted.length) {
      animate(wilted, {
        keyframes: [{ scale: 1.14, duration: 220, ease: "out(2)" }, { scale: 1, duration: 320, ease: "out(3)" }],
        delay: stagger(120),
      });
    }
  };

  /** 稻草人（QQ农场必备岗哨） */
  const scarecrow = (x: number, y: number) => (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 46V0" stroke={C.woodDark} strokeWidth={6} strokeLinecap="round" />
      <path d="M-24 10H24" stroke={C.woodDark} strokeWidth={5} strokeLinecap="round" />
      {/* 衣服 */}
      <path d="M-12 12q12 -6 24 0l3 22h-30z" fill={C.shirt} stroke={C.outline} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M-9 22h20" stroke={C.outline} strokeWidth={1.6} opacity={0.5} />
      {/* 补丁 */}
      <rect x={4} y={18} width={8} height={8} rx={1.5} fill="#c9a86a" stroke={C.outline} strokeWidth={1.2} transform="rotate(12 8 22)" />
      {/* 麻布头 + 草帽 */}
      <circle cx={0} cy={-4} r={11} fill="#e8c88e" stroke={C.outline} strokeWidth={2.5} />
      <path d="M-15 -12q15 -10 30 0l-2 5q-13 -7 -26 0z" fill={C.hay} stroke={C.outline} strokeWidth={2.4} strokeLinejoin="round" />
      {/* 缝线表情 */}
      <path d="M-5 -6l3 3M5 -6l-3 3M-4 1q4 3 8 0" fill="none" stroke={C.outline} strokeWidth={1.6} strokeLinecap="round" />
      <circle cx={14} cy={-16} r={2} fill="#ffd93d" stroke={C.outline} strokeWidth={1} />
    </g>
  );

  /** 一块土垄格（col/row 定位，plant 可空） */
  const plotCell = (
    col: number,
    row: number,
    plant: (typeof beds)[0]["plants"][0] | null,
    bedName: string,
  ) => {
    const x = GRID_X + col * PLOT_DX;
    const y = GRID_Y + row * ROW_DY;
    const w = PLOT_W;
    const h = PLOT_H;
    return (
      <g key={`${row}-${col}`}>
        {/* 土垄格（翻好的地） */}
        <rect x={x} y={y} width={w} height={h} rx={14} fill={C.soil} stroke={C.outline} strokeWidth={3} />
        {/* 垄沟纹理 */}
        <path
          d={`M${x + 10} ${y + 20} q ${(w - 20) / 2} 6 ${w - 20} 0`}
          fill="none"
          stroke={C.furrow}
          strokeWidth={3}
          strokeLinecap="round"
          opacity={0.9}
        />
        <path
          d={`M${x + 10} ${y + 38} q ${(w - 20) / 2} 6 ${w - 20} 0`}
          fill="none"
          stroke={C.furrow}
          strokeWidth={3}
          strokeLinecap="round"
          opacity={0.9}
        />
        {/* 土坷垃 */}
        <circle cx={x + 14} cy={y + 52} r={2.6} fill={C.soilDark} />
        <circle cx={x + w - 16} cy={y + 52} r={2.2} fill={C.soilDark} />
        {/* 冬：格面积雪 */}
        {isWinter && <rect x={x + 4} y={y - 3} width={w - 8} height={10} rx={5} fill="#ffffff" opacity={0.9} />}
        {/* 秋：落叶 */}
        {isAutumn && (
          <path
            d={`M${x + w * 0.75} ${y + h - 10} c 2 -2.4 5.2 -2.4 7 0 c -1.8 2.4 -5 2.4 -7 0 Z`}
            fill="#c2622f"
            transform={`rotate(-30 ${x + w * 0.75} ${y + h - 10})`}
          />
        )}

        {plant ? (
          <g>
            {/* 植物（站格子中央，脚下小土堆） */}
            <g transform={`translate(${x + w / 2} ${y + 6})`}>
              <ellipse cx={0} cy={2} rx={13} ry={4} fill={C.soilDark} opacity={0.85} />
              <g transform={`scale(${SPECIES_META[plant.species].scale})`}>
                <g
                  data-plant
                  data-plant-wilted={plant.state === "wilted" ? "" : undefined}
                  style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
                >
                  <Link to={plant.href} aria-label={plant.tip} style={{ outline: "none" }}>
                    <title>{plant.tip}</title>
                    <PlantSprite state={plant.state} species={plant.species} />
                  </Link>
                </g>
              </g>
              {/* 成熟（已公开）：QQ农场式「可采收」闪烁星标 */}
              {plant.state === "bloom" && (
                <g className="qq-ready" transform={`translate(22 -52)`}>
                  <circle cx={0} cy={0} r={11} fill="#ffd93d" stroke={C.outline} strokeWidth={2.2} />
                  <path d="M0 -6l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8z" fill="#e8641e" stroke="none" />
                </g>
              )}
              {/* 打蔫提示牌（浇水后隐去） */}
              {plant.state === "wilted" && (
                <g className="dry-tag" transform={`translate(26 -88)`}>
                  <rect x="-30" y="-13" width="60" height="24" rx="12" fill="var(--gh-terra-soft)" stroke="var(--gh-terra)" strokeWidth="1.4" />
                  <text textAnchor="middle" y="4" fontSize="12" fill="var(--gh-terra)">
                    缺水了
                  </text>
                </g>
              )}
            </g>
          </g>
        ) : (
          /* 空格：冒一点绿意等着种子 */
          !isWinter && (
            <g transform={`translate(${x + w / 2} ${y + h - 14})`} opacity={0.85}>
              <path d="M0 0v-6" stroke={C.grassBlade} strokeWidth={2} strokeLinecap="round" />
              <path d="M0 -3q-5 -4 -7 -1" fill="none" stroke={C.grassBlade} strokeWidth={1.8} strokeLinecap="round" />
            </g>
          )
        )}
        {/* 行首木牌（第一列格子外左侧） */}
        {col === 0 && (
          <g transform={`translate(${x - 118} ${y + 10}) rotate(-1.5)`}>
            <rect x={0} y={12} width={8} height={34} rx={3} fill={C.woodDark} stroke={C.woodOutline} strokeWidth={2.4} />
            <rect x={-4} y={0} width={104} height={26} rx={7} fill={C.plank} stroke={C.woodOutline} strokeWidth={2.6} />
            <rect x={-4} y={3} width={104} height={7} rx={3.5} fill="#f0cd90" stroke="none" />
            <circle cx={4} cy={13} r={1.5} fill={C.woodOutline} />
            <circle cx={96} cy={13} r={1.5} fill={C.woodOutline} />
            <text x={48} y={18} fontSize={13} fontWeight={700} textAnchor="middle" fill={C.woodOutline}>
              畦 {BED_LETTERS[row]} · {bedName}
            </text>
          </g>
        )}
      </g>
    );
  };

  return (
    <div ref={wrapRef}>
      <div className={cn("rounded-2xl border border-border bg-card px-2 pb-1 pt-2", watered && "watered")}>
        <svg
          viewBox="0 0 1000 462"
          className="block h-auto w-full"
          role="img"
          aria-label="QQ农场式漫画农田：网格土垄格上种着笔记植物，成熟会闪可采收星标"
        >
          {/* 雨滴层 */}
          <g className="gh-rain">
            {drops.map((d, i) => (
              <circle key={i} className="drop" cx={d.cx} cy={d.cy} r={2.6} fill="var(--gh-sky)" style={{ animationDelay: d.delay }} />
            ))}
          </g>

          {/* 木栅栏（农田后缘） */}
          <g>
            <rect x={-8} y={78} width={1016} height={13} rx={6} fill={C.wood} stroke={C.woodOutline} strokeWidth={2.6} />
            <rect x={-8} y={104} width={1016} height={13} rx={6} fill={C.wood} stroke={C.woodOutline} strokeWidth={2.6} />
            {[28, 152, 276, 400, 524, 648, 772, 896, 972].map((x) => (
              <g key={x}>
                <rect x={x} y={62} width={16} height={72} rx={5} fill={C.woodDark} stroke={C.woodOutline} strokeWidth={2.6} />
                <circle cx={x + 8} cy={67} r={2.2} fill={C.plank} />
              </g>
            ))}
          </g>

          {/* 草地大场 */}
          <rect x={4} y={118} width={992} height={336} rx={26} fill={grassFill} stroke={grassEdge} strokeWidth={3} />
          <rect x={12} y={124} width={976} height={18} rx={9} fill={grassEdge} opacity={0.28} />

          {/* 干草垛（左角） */}
          <g transform="translate(14 128)">
            <circle cx={22} cy={22} r={22} fill={C.hay} stroke={C.hayDark} strokeWidth={2.8} />
            <path d="M4 22h36M6 14q16 6 32 0M6 30q16 -6 32 0" fill="none" stroke={C.hayDark} strokeWidth={2} />
            <circle cx={60} cy={30} r={17} fill="#f0d585" stroke={C.hayDark} strokeWidth={2.8} />
            <path d="M46 30h28M48 23q13 5 25 0" fill="none" stroke={C.hayDark} strokeWidth={1.8} />
          </g>

          {/* 浇水壶（右下角） */}
          <g transform="translate(940 380)">
            <rect x={0} y={14} width={32} height={28} rx={8} fill={C.metal} stroke={C.woodOutline} strokeWidth={2.6} />
            <path d="M0 20q-11 -2 -10 -11l6 -1" fill="none" stroke={C.woodOutline} strokeWidth={2.7} strokeLinecap="round" />
            <path d="M2 16q-4 4 -3 9" fill="none" stroke={C.woodOutline} strokeWidth={2.5} strokeLinecap="round" />
            <path d="M32 20q15 2 9 15" fill="none" stroke={C.woodOutline} strokeWidth={2.9} strokeLinecap="round" />
            <ellipse cx={16} cy={14} rx={9} ry={3} fill={C.metal} stroke={C.woodOutline} strokeWidth={2.2} />
          </g>

          {/* 农田网格：3 行 × 5 列 */}
          {displayBeds.map((bed, row) =>
            Array.from({ length: COLS }, (_, col) => plotCell(col, row, bed.plants[col] ?? null, bed.name)),
          )}

          {/* 草丛（前景） */}
          {tufts.map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`} opacity={isWinter ? 0.5 : 0.95}>
              <path
                d="M0 0q-1.5 -9 -5 -11M3.5 0q0.5 -10 4 -13M7 0q2.5 -8 6 -9"
                fill="none"
                stroke={isWinter ? "#9ab88a" : C.grassBlade}
                strokeWidth={2.4}
                strokeLinecap="round"
              />
            </g>
          ))}

          {/* 稻草人（左下角田边岗哨） */}
          {scarecrow(58, 352)}

          {/* ---- 农场住户 ---- */}
          {faunaOut ? null : (
            <g transform="translate(210 448) scale(1.15)">
              <g className="gh-snail">
                <path d="M0 8 C 0 5.5 2 4.5 5 4.5 H19 C 22.5 4.5 24 6 23.5 8 Z" fill="var(--gh-terra)" />
                <circle
                  cx="11"
                  cy="0.5"
                  r="6"
                  fill="var(--gh-gold)"
                  stroke="color-mix(in srgb, var(--gh-gold) 55%, black)"
                  strokeWidth="0.9"
                />
                <path
                  d="M11 0.5 m-3.4 0 a3.4 3.4 0 1 1 3.4 3.4 a2.1 2.1 0 1 1 2.1 -2.1"
                  fill="none"
                  stroke="color-mix(in srgb, var(--gh-gold) 55%, black)"
                  strokeWidth="1"
                />
                <path
                  d="M20.5 4.5 C 20.7 2.5 21.6 1 22.6 -0.2 M18.4 4.5 C 18.2 2.5 17.8 1.4 17.2 0.4"
                  stroke="var(--gh-terra)"
                  strokeWidth="1"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            </g>
          )}
          {faunaOut ? null : (
            <g transform="translate(706 446) scale(2.2)">
              <g className="gh-bug-crawl">
                <ellipse cx="0" cy="0" rx="4.6" ry="3.8" fill="var(--destructive)" stroke="rgba(0,0,0,.45)" strokeWidth="0.5" />
                <path d="M-4.6 0 H4.6" stroke="rgba(0,0,0,.45)" strokeWidth="0.7" />
                <circle cx="-4.7" cy="0" r="1.9" fill="var(--foreground)" />
                <circle cx="-0.9" cy="-1.6" r="1.0" fill="rgba(0,0,0,.6)" />
                <circle cx="1.8" cy="1.4" r="1.0" fill="rgba(0,0,0,.6)" />
                <circle cx="2.4" cy="-1.7" r="0.8" fill="rgba(0,0,0,.6)" />
              </g>
            </g>
          )}
          {bloomCount > 0 && !faunaOut && (
            <g transform="translate(560 128)">
              <g className="gh-butterfly">
                <ellipse className="gh-wing-l" cx="-6.5" cy="-2.5" rx="7.5" ry="5" fill="var(--gh-bloom)" transform="rotate(-16)" />
                <ellipse className="gh-wing-r" cx="6.5" cy="-2.5" rx="7.5" ry="5" fill="var(--gh-bloom)" opacity=".8" transform="rotate(16)" />
                <path d="M0 -5 V5" stroke="var(--foreground)" strokeWidth="1.4" strokeLinecap="round" />
              </g>
            </g>
          )}
        </svg>

        {/* 图例 + 浇水 */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-2 pb-3 pt-2">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {LEGEND.map(({ state, label }) => (
              <span key={state} className="inline-flex items-center gap-1.5">
                <svg width="15" height="18" viewBox="-14 -70 28 72" aria-hidden>
                  <PlantSprite state={state} />
                </svg>
                {label}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <span aria-live="polite" className="text-xs text-muted-foreground">
              {watered
                ? "雨过天晴，打蔫的都挺回来了"
                : notes.length === 0
                  ? "地都翻好了，就等第一粒种子"
                  : thirstyCount > 0
                    ? `${thirstyCount} 格在等水`
                    : bloomCount > 0
                      ? `${bloomCount} 株成熟可采收 ✓`
                      : "园子水分充足"}
            </span>
            <button
              type="button"
              onClick={water}
              disabled={watered || thirstyCount === 0}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-all",
                watered
                  ? "cursor-default bg-secondary text-secondary-foreground"
                  : "bg-primary text-primary-foreground hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/25",
              )}
            >
              {watered ? <Check size={15} /> : <Droplets size={15} />}
              {watered ? "已浇水" : "浇水"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
