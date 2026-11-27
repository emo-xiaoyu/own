import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { Dice5 } from "lucide-react";

import { gsap } from "@/lib/gsap";
import {
  fetchBasket,
  fetchGarden,
  harvestPlant,
  plantSeed,
  relTime,
  type BasketItem,
  type GardenPlant,
} from "@/lib/garden";
import { CropArt, SPECIES_LABEL, StageArt, type SpeciesId } from "@/components/garden/crops";
import { cn } from "@/lib/utils";

/**
 * 话园（温室花架）：把想说的话种成一盆果子。
 * 暖房里的木花架 + 陶土花盆——不再有菜地和栅栏。
 * 空盆写话种下（品种服务端随机、成熟前保密）→ 发芽/生长/开花 3 天 →
 * 头顶冒星星时点收获，果子飞进果篮，那句话当众揭晓并永久留存。
 */

const PLOT_VIEWBOX = "0 -6 120 156";
const OUT = "#5b4636";
const POT_PER_ROW = 6;

/* ---------- 小件：木牌 / 果篮 / 洒水壶 ---------- */

function GardenSign() {
  return (
    <svg viewBox="0 0 96 74" className="h-auto w-[62px]" aria-hidden>
      <line x1="48" y1="30" x2="48" y2="72" stroke="#8a5a44" strokeWidth="5" strokeLinecap="round" />
      <rect x="8" y="8" width="80" height="34" rx="7" fill="#c99862" stroke={OUT} strokeWidth="2.5" />
      <text x="48" y="31" textAnchor="middle" fontSize="15" fontWeight="700" fill="#4a382c" className="font-display">
        话园
      </text>
      <path d="M14 44 q10 8 22 2" fill="none" stroke="#7fb356" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="70" cy="48" r="3.4" fill="#e85d5d" stroke={OUT} strokeWidth="1.6" />
    </svg>
  );
}

function BasketArt() {
  return (
    <svg viewBox="0 0 120 92" className="h-auto w-[96px]" aria-hidden>
      <circle cx="42" cy="38" r="9" fill="#e85d5d" stroke={OUT} strokeWidth="2.4" />
      <circle cx="62" cy="32" r="10" fill="#f2a24d" stroke={OUT} strokeWidth="2.4" />
      <circle cx="80" cy="40" r="8.4" fill="#9a6bb5" stroke={OUT} strokeWidth="2.4" />
      <path d="M60 21 q2 -5 6 -6" fill="none" stroke="#5f9440" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M18 44 L102 44 L92 84 Q90 88 86 88 L34 88 Q30 88 28 84 Z" fill="#c99862" stroke={OUT} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M22 54 L98 54 M26 66 L94 66 M30 77 L90 77" stroke="#a4744a" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <path d="M34 44 Q60 18 86 44" fill="none" stroke="#8a5a44" strokeWidth="3.4" strokeLinecap="round" />
      <MiniFace x={62} y={34} s={0.85} />
    </svg>
  );
}

function MiniFace({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={-3.2} cy={0} r={1.5} fill="#4a382c" />
      <circle cx={3.2} cy={0} r={1.5} fill="#4a382c" />
      <path d="M-2.6 2.6 q2.6 2.8 5.2 0" fill="none" stroke="#4a382c" strokeWidth={1.4} strokeLinecap="round" />
    </g>
  );
}

function WateringCan() {
  return (
    <svg viewBox="0 0 110 84" className="h-auto w-[80px]" aria-hidden>
      <path d="M34 40 L12 22 L16 16 L38 32 Z" fill="#a8c8d8" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="13" cy="19" r="5.2" fill="#c2dce8" stroke={OUT} strokeWidth="2.2" />
      <path d="M30 34 Q30 28 36 28 L74 28 Q80 28 80 34 L76 70 Q75.5 76 70 76 L40 76 Q34.5 76 34 70 Z" fill="#a8c8d8" stroke={OUT} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M52 28 Q54 12 68 14 Q78 16 78 28" fill="none" stroke={OUT} strokeWidth="3.4" strokeLinecap="round" />
      <g fill="#8fb4c9">
        <circle cx="10" cy="8" r="1.8" opacity="0.9" />
        <circle cx="20" cy="4" r="1.5" opacity="0.7" />
        <circle cx="30" cy="7" r="1.3" opacity="0.5" />
      </g>
      <MiniFace x={55} y={48} s={1.1} />
    </svg>
  );
}

/* ---------- 陶盆（经典花盆造型：短盆沿 + 强锥度盆身 + 托盘） ---------- */

/** 盆壳：地面影 → 托盘 → 盆身（形体阴影/釉光/饰线/印花） → 短盆沿 → 盆内壁 */
function PotShell() {
  return (
    <g>
      {/* 地面投影 */}
      <ellipse cx="60" cy="148" rx="36" ry="3.5" fill="#5b4636" opacity="0.08" />
      {/* 托盘 */}
      <path
        d="M28 140 L92 140 L88.5 147.5 Q88 149 86 149 L34 149 Q32 149 31.5 147.5 Z"
        fill="#b56844"
        stroke={OUT}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M33 143.6 L87 143.6" stroke="#9c5838" strokeWidth="1.4" strokeLinecap="round" opacity="0.45" />
      {/* 盆身（强锥度，土陶色） */}
      <path
        d="M38 96 L82 96 L75 136 Q74.4 139.5 70 139.5 L50 139.5 Q45.6 139.5 45 136 Z"
        fill="#cf7f56"
        stroke={OUT}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* 右侧形体阴影 */}
      <path
        d="M70 98 L81.5 97 L75 135.5 Q74.5 138.6 70 138.8 L64.5 138.8 Q68.6 138 69 134 Z"
        fill="#b56844"
        opacity="0.45"
      />
      {/* 左侧釉面高光 */}
      <ellipse cx="49" cy="118" rx="4.4" ry="13" fill="#ffffff" opacity="0.32" transform="rotate(7 49 118)" />
      {/* 奶油双饰线 */}
      <path d="M41.5 106 Q60 109.5 78.5 106" fill="none" stroke="#f2ddb8" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
      <path d="M42.5 112 Q60 115 77.5 112" fill="none" stroke="#f2ddb8" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
      {/* 叶片小印花 */}
      <g transform="translate(55.5 119.5)">
        <path d="M0.5 3.2 C 2 -0.4 5 -2.8 8.6 -3.4 C 7.6 0.6 4.6 3 1 3.4 Z" fill="#f2ddb8" opacity="0.9" />
        <path d="M1 3.4 q3.2 -2.8 6.6 -6.2" fill="none" stroke="#dda576" strokeWidth="1" strokeLinecap="round" />
      </g>
      {/* 短盆沿 */}
      <path d="M30 86 L90 86 L86 99 L34 99 Z" fill="#e5a276" stroke={OUT} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M32 88.4 L88 88.4" stroke="#f6c9a4" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
      <path d="M34.8 97.6 L85.2 97.6" stroke="#a95c3c" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
      {/* 盆内壁（暗） */}
      <ellipse cx="60" cy="86" rx="26" ry="7.6" fill="#6d4527" stroke={OUT} strokeWidth="2.4" />
    </g>
  );
}

/** 土面：最后画，盖住茎的入土点；带颗粒质感 */
function SoilTop() {
  return (
    <g>
      <ellipse cx="60" cy="87.4" rx="22.5" ry="6" fill="#7d5233" stroke={OUT} strokeWidth="2" />
      <circle cx="53" cy="86.5" r="1.1" fill="#5f3d26" />
      <circle cx="65.5" cy="89.5" r="0.9" fill="#5f3d26" />
      <circle cx="69" cy="85.5" r="0.9" fill="#5f3d26" />
      <circle cx="59.5" cy="84.2" r="0.8" fill="#a08054" />
      <path d="M45 86 Q51 84.2 58.5 84.8" fill="none" stroke="#8f6840" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
    </g>
  );
}

/** 花架木板 */
function ShelfPlank() {
  return (
    <div className="relative mx-2 mt-0.5" aria-hidden>
      <div
        className="h-[13px] rounded-full"
        style={{
          background: "linear-gradient(180deg, #e2bc90 0%, #c99862 68%, #b9885a 100%)",
          boxShadow: "0 3px 0 rgba(91,70,54,0.16), inset 0 1px 0 rgba(255,252,246,0.55)",
        }}
      />
    </div>
  );
}

/** 连盆带果的完整小景（飞行克隆用） */
function PlantedPot({ species }: { species: SpeciesId }) {
  return (
    <>
      <PotShell />
      <g transform="translate(0 -10)" className="mg-sway">
        <CropArt species={species} />
      </g>
      <SoilTop />
    </>
  );
}

/* ---------- 盆位 ---------- */

function Plot({
  plant,
  onPlot,
  plotRef,
}: {
  plant?: GardenPlant;
  onPlot: (plant?: GardenPlant) => void;
  plotRef: (id: number | null, el: HTMLElement | null) => void;
}) {
  const ready = plant?.stage === "ready";
  const label = !plant
    ? "空盆：点一下，种一句话"
    : ready
      ? `可收获！${plant.author ?? "有人"}种下的话熟了`
      : `${plant.author ?? "有人"}的种子，约 ${plant.hours_left} 小时后成熟`;
  return (
    <button
      type="button"
      onClick={() => onPlot(plant)}
      ref={(el) => plotRef(plant?.id ?? null, el)}
      aria-label={label}
      title={label}
      className="rounded-2xl p-0.5 outline-none transition-transform duration-200 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-primary/60"
    >
      <svg viewBox={PLOT_VIEWBOX} className="block h-auto w-full">
        <PotShell />
        {plant &&
          (plant.stage === "ready" ? (
            <g transform="translate(0 -10)" className="mg-sway">
              <CropArt species={plant.species as SpeciesId} />
            </g>
          ) : (
            <g transform="translate(0 -10)">
              <StageArt stage={plant.stage} />
            </g>
          ))}
        <SoilTop />
        {!plant && (
          <g opacity={0.55}>
            <circle cx="60" cy="56" r="11" fill="#fffdf6" stroke={OUT} strokeWidth="2.2" />
            <path d="M60 50 L60 62 M54 56 L66 56" stroke={OUT} strokeWidth="2.6" strokeLinecap="round" />
          </g>
        )}
        {ready && (
          <g transform="translate(96 40)">
            <path
              className="qq-ready"
              d="M0 -8 L2.2 -2.6 L8 -2.2 L3.6 1.6 L5 7.4 L0 4.2 L-5 7.4 L-3.6 1.6 L-8 -2.2 L-2.2 -2.6 Z"
              fill="var(--gh-gold)"
              stroke={OUT}
              strokeWidth="1.6"
            />
          </g>
        )}
      </svg>
      <span
        className={cn(
          "mt-0.5 block truncate text-center text-[10px] leading-tight",
          ready ? "font-semibold text-primary" : "text-muted-foreground/75",
        )}
      >
        {!plant ? "种一句" : ready ? "可收获 ✨" : `${plant.hours_left}h 后熟`}
      </span>
    </button>
  );
}

/* ---------- 主组件 ---------- */

export function MessageGarden({ className = "" }: { className?: string }) {
  const qc = useQueryClient();
  const prefersReduced = useReducedMotion();

  const { data: garden } = useQuery({
    queryKey: ["garden-plants"],
    queryFn: fetchGarden,
    staleTime: 15_000,
    refetchInterval: 60_000,
  });
  const { data: basket } = useQuery({
    queryKey: ["garden-basket"],
    queryFn: fetchBasket,
    staleTime: 20_000,
    refetchInterval: 120_000,
  });

  const [plantOpen, setPlantOpen] = useState(false);
  const [basketOpen, setBasketOpen] = useState(false);
  const [reading, setReading] = useState<BasketItem | null>(null);
  const [fly, setFly] = useState<{ item: BasketItem; from: DOMRect } | null>(null);
  const [notice, setNotice] = useState("");
  const [moodTick, setMoodTick] = useState(0);

  const plotEls = useRef(new Map<number, HTMLElement>());
  const flyRef = useRef<HTMLDivElement>(null);
  const basketBtnRef = useRef<HTMLButtonElement>(null);
  const pendingDrop = useRef<number | null>(null);

  const plants = garden?.plants ?? [];
  /* 熟的排前面（优先展示），其余按种下时间 */
  const sorted = useMemo(() => {
    const ready = plants.filter((p) => p.stage === "ready");
    const rest = plants.filter((p) => p.stage !== "ready").sort((a, b) => a.planted_at.localeCompare(b.planted_at));
    return [...ready, ...rest];
  }, [plants]);
  const plotCount = Math.min(garden?.capacity ?? 12, Math.max(12, sorted.length + 1));
  const plots: Array<GardenPlant | undefined> = Array.from({ length: plotCount }, (_, i) => sorted[i]);
  const shelfRows = useMemo(() => {
    const rows: Array<Array<GardenPlant | undefined>> = [];
    for (let i = 0; i < plots.length; i += POT_PER_ROW) rows.push(plots.slice(i, i + POT_PER_ROW));
    return rows;
  }, [plots]);

  /* ---------- 种下 ---------- */
  const plantMut = useMutation({
    mutationFn: plantSeed,
    onSuccess: (p) => {
      setPlantOpen(false);
      pendingDrop.current = p.id;
      qc.invalidateQueries({ queryKey: ["garden-plants"] });
    },
    onError: (e: unknown) => setNotice(pickErr(e, "种下了，但好像被风吹跑了……再试一次")),
  });

  /* 新盆落地的小动画（等列表刷新后找到盆位） */
  useEffect(() => {
    if (pendingDrop.current == null) return;
    const id = pendingDrop.current;
    const t = setTimeout(() => {
      const el = plotEls.current.get(id);
      pendingDrop.current = null;
      if (!el || prefersReduced) return;
      gsap.fromTo(
        el.querySelector("svg"),
        { y: -30, scale: 0.55, transformOrigin: "50% 96%" },
        { y: 0, scale: 1, duration: 0.55, ease: "back.out(1.9)" },
      );
    }, 420);
    return () => clearTimeout(t);
  }, [plants, prefersReduced]);

  /* ---------- 收获仪式 ---------- */
  const [harvestingId, setHarvestingId] = useState<number | null>(null);
  const doHarvest = async (plant: GardenPlant) => {
    if (harvestingId) return;
    setHarvestingId(plant.id);
    const el = plotEls.current.get(plant.id);
    try {
      const item = await harvestPlant(plant.id);
      qc.invalidateQueries({ queryKey: ["garden-plants"] });
      if (prefersReduced || !el) {
        setReading(item);
        qc.invalidateQueries({ queryKey: ["garden-basket"] });
        return;
      }
      /* 盆子弹一下，果子沿弧线飞进果篮 */
      gsap.timeline()
        .fromTo(
          el.querySelector("svg"),
          { scale: 1 },
          {
            scale: 1.12,
            transformOrigin: "50% 92%",
            duration: 0.14,
            yoyo: true,
            repeat: 1,
            onComplete: () => setFly({ item, from: el.getBoundingClientRect() }),
          },
        );
    } catch (e) {
      setNotice(pickErr(e, "晚了一步，这颗果子刚被别人摘走"));
    } finally {
      setHarvestingId(null);
    }
  };

  /* 果子飞行 → 落篮 → 铺开信纸 */
  useEffect(() => {
    if (!fly || !flyRef.current) return;
    const to = basketBtnRef.current?.getBoundingClientRect();
    const from = fly.from;
    const dx = to ? to.left + to.width / 2 - (from.left + from.width / 2) : 0;
    const dy = to ? to.top + to.height / 2 - (from.top + from.height / 2) : -160;
    const tl = gsap.timeline({
      onComplete: () => {
        setReading(fly.item);
        setFly(null);
        qc.invalidateQueries({ queryKey: ["garden-basket"] });
      },
    });
    tl.fromTo(
      flyRef.current,
      { xPercent: 0, yPercent: 0, scale: 1, rotation: 0, opacity: 1 },
      { x: dx * 0.42, y: dy - 90, scale: 0.85, rotation: -10, duration: 0.38, ease: "power2.out" },
    ).to(flyRef.current, { x: dx, y: dy, scale: 0.18, rotation: 6, opacity: 0.25, duration: 0.42, ease: "power2.in" });
    return () => {
      tl.kill();
    };
  }, [fly, qc]);

  /* 果篮 chip 弹一下 */
  useEffect(() => {
    if (!basketBtnRef.current || !basket) return;
    gsap.fromTo(
      basketBtnRef.current,
      { scale: 0.92 },
      { scale: 1, duration: 0.4, ease: "back.out(2.4)", transformOrigin: "50% 50%" },
    );
  }, [basket?.total]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  /* 心情轮播：盆栽们每 6 秒随机换一种表情和碎碎念 */
  useEffect(() => {
    const t = setInterval(() => setMoodTick((v) => v + 1), 6000);
    return () => clearInterval(t);
  }, []);

  void moodTick; // 心情轮播节拍：变化时重渲染所有盆栽气泡

  const onPlot = (plant?: GardenPlant) => {
    if (!plant) {
      setPlantOpen(true);
      return;
    }
    if (plant.stage === "ready") void doHarvest(plant);
  };

  return (
    <div className={cn("relative w-full", className)}>
      {/* ---------- 区头 ---------- */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.35em]" style={{ color: "var(--gh-leaf)" }}>
            MESSAGE GARDEN · 话园
          </p>
          <h2 className="font-display mt-2 text-2xl font-semibold tracking-wide md:text-3xl">把想说的话，种成一盆果子</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            写一句话当种子，品种是随机的；24 小时后开花结果，收获那一刻话就揭晓，永久留在果篮里
          </p>
        </div>
        <motion.button
          type="button"
          ref={basketBtnRef}
          onClick={() => setBasketOpen(true)}
          whileHover={{ scale: 1.04, y: -2 }}
          whileTap={{ scale: 0.96 }}
          aria-label="打开果篮"
          className="relative inline-flex items-center gap-2.5 rounded-full border border-border bg-card py-1.5 pl-1.5 pr-4 shadow-sm"
        >
          <BasketArt />
          <span className="text-sm">
            果篮 <b className="tabular-nums text-primary">{basket?.total ?? 0}</b> 句
          </span>
        </motion.button>
      </div>

      {notice && (
        <p role="alert" className="mb-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          {notice}
        </p>
      )}

      {/* ---------- 温室花架 ---------- */}
      <div
        className="relative overflow-hidden rounded-3xl border border-border px-3 pb-3 pt-4 md:px-6 md:pb-4"
        style={{ background: "linear-gradient(180deg, #fdf4e6 0%, #fbeee0 55%, #f8e7d4 100%)" }}
      >
        {/* 淡粉晨光 */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(90% 64% at 50% 0%, rgba(244,160,188,0.16) 0%, transparent 62%)" }}
        />
        {/* 玻璃窗棂（只点出暖房感，不压到花盆） */}
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-12 w-full md:h-14"
          viewBox="0 0 100 14"
          preserveAspectRatio="none"
        >
          <g stroke="#e3cdb0" strokeWidth="0.6" opacity="0.4" vectorEffect="non-scaling-stroke">
            {[14, 30, 46, 62, 78, 94].map((x) => (
              <line key={x} x1={x} y1={0} x2={x} y2={14} />
            ))}
            <line x1={0} y1={10} x2={100} y2={10} />
          </g>
        </svg>

        {/* 花架：每层一排陶盆 + 木板 */}
        <div className="relative mt-1 flex flex-col gap-1">
          {shelfRows.map((rowPlots, r) => (
            <div key={r}>
              <div className="grid grid-cols-3 gap-x-1 sm:grid-cols-6 md:gap-x-2">
                {rowPlots.map((p, i) => (
                  <Plot
                    key={p?.id ?? `empty-${r}-${i}`}
                    plant={p}
                    onPlot={onPlot}
                    plotRef={(id, el) => {
                      if (id && el) plotEls.current.set(id, el);
                      else if (id) plotEls.current.delete(id);
                    }}
                  />
                ))}
              </div>
              <ShelfPlank />
            </div>
          ))}
        </div>

        {/* 架下：木牌 · 提示 · 洒水壶 */}
        <div className="relative mt-2 flex items-end justify-between gap-3">
          <GardenSign />
          <p className="pb-1 text-center text-xs text-[#8d7a6e]">
            种子是随机品种 · 熟了会闪星星 · 收获后话就留在果篮，谁都能翻着看
          </p>
          <WateringCan />
        </div>
      </div>

      {/* ---------- 飞行的果子 ---------- */}
      {fly && (
        <div
          ref={flyRef}
          className="pointer-events-none fixed z-[95] w-16"
          style={{ left: fly.from.left + fly.from.width / 2 - 32, top: fly.from.top + fly.from.height / 2 - 40 }}
        >
          <svg viewBox={PLOT_VIEWBOX} className="block h-auto w-full">
            <PlantedPot species={fly.item.species as SpeciesId} />
          </svg>
        </div>
      )}

      {/* ---------- 弹层：种下一句话 ---------- */}
      {plantOpen && (
        <PlantDialog
          busy={plantMut.isPending}
          onClose={() => setPlantOpen(false)}
          onSubmit={(message, author) => plantMut.mutate({ message, author })}
        />
      )}

      {/* ---------- 弹层：果篮 ---------- */}
      {basketOpen && (
        <Overlay onClose={() => setBasketOpen(false)} label="果篮">
          <div className="flex max-h-[76vh] w-[min(460px,92vw)] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center gap-2.5 border-b border-border px-5 py-3.5">
              <svg viewBox="0 0 120 92" className="h-auto w-9" aria-hidden>
                <path d="M18 44 L102 44 L92 84 Q90 88 86 88 L34 88 Q30 88 28 84 Z" fill="#c99862" stroke={OUT} strokeWidth="3" />
                <MiniFace x={60} y={62} s={1.2} />
              </svg>
              <div>
                <p className="font-display text-lg font-semibold leading-tight">果篮</p>
                <p className="text-xs text-muted-foreground">收获过的话都在这里 · 共 {basket?.total ?? 0} 句</p>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
              {(basket?.items ?? []).length === 0 ? (
                <p className="px-6 py-14 text-center text-sm text-muted-foreground">
                  果篮还空着——去种下第一句话，一天后就能收获了
                </p>
              ) : (
                (basket?.items ?? []).map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => {
                      setBasketOpen(false);
                      setReading(it);
                    }}
                    className="flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-accent/50"
                  >
                    <svg viewBox="22 18 76 106" className="mt-0.5 h-auto w-11 flex-none">
                      <CropArt species={it.species as SpeciesId} />
                    </svg>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm leading-snug">{it.message}</span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {SPECIES_LABEL[it.species as SpeciesId]} · {it.author || "路过的园丁"} · {relTime(it.harvested_at)}
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </Overlay>
      )}

      {/* ---------- 弹层：读信 ---------- */}
      {reading && <ReadingCard item={reading} onClose={() => setReading(null)} />}
    </div>
  );
}

/* ---------- 种话弹窗 ---------- */

function PlantDialog({ busy, onClose, onSubmit }: { busy: boolean; onClose: () => void; onSubmit: (message: string, author: string) => void }) {
  const [message, setMessage] = useState("");
  const [author, setAuthor] = useState(() => {
    try {
      return localStorage.getItem("gh-garden-name") ?? "";
    } catch {
      return "";
    }
  });
  return (
    <Overlay onClose={onClose} label="种下一句话">
      <div className="w-[min(420px,92vw)] rounded-2xl border border-border bg-card p-6 shadow-2xl">
        <p className="text-xs font-semibold tracking-[0.32em]" style={{ color: "var(--gh-leaf)" }}>
          PLANT A SENTENCE · 种下一句话
        </p>
        <h3 className="font-display mt-2 text-xl font-semibold">这句话，会在暖房里慢慢长成果子</h3>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, 120))}
          rows={4}
          autoFocus
          placeholder="写一段想说的话：给未来的自己、给路过的人、给这座园子……"
          className="mt-4 w-full resize-none rounded-xl border border-border bg-background px-3.5 py-3 text-sm leading-relaxed outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/40"
        />
        <p className="mt-1 text-right text-[11px] tabular-nums text-muted-foreground">{message.length}/120</p>
        <div className="mt-3 flex items-center gap-2">
          <input
            value={author}
            onChange={(e) => setAuthor(e.target.value.slice(0, 16))}
            placeholder="署名（可空）"
            className="w-36 rounded-full border border-border bg-background px-3.5 py-1.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/40"
          />
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Dice5 size={14} />
            品种随机，熟了才知道
          </span>
        </div>
        <div className="mt-5 flex justify-end gap-2.5">
          <button type="button" onClick={onClose} className="rounded-full border border-border px-5 py-2 text-sm text-muted-foreground hover:bg-secondary">
            先不种
          </button>
          <button
            type="button"
            disabled={busy || !message.trim()}
            onClick={() => {
              try {
                localStorage.setItem("gh-garden-name", author.trim());
              } catch {
                /* ignore */
              }
              onSubmit(message.trim(), author.trim());
            }}
            className="rounded-full bg-primary px-6 py-2 text-sm font-medium text-primary-foreground shadow-md shadow-primary/20 transition-opacity disabled:opacity-50"
          >
            {busy ? "下种中……" : "种下去"}
          </button>
        </div>
      </div>
    </Overlay>
  );
}

/* ---------- 读信（收获揭晓 / 果篮点开） ---------- */

function ReadingCard({ item, onClose }: { item: BasketItem; onClose: () => void }) {
  return (
    <Overlay onClose={onClose} label="读一句收获的话">
      <div className="lp-in w-[min(360px,92vw)]">
        <div className="overflow-hidden rounded-[4px] shadow-2xl" style={{ filter: "drop-shadow(0 14px 26px rgba(60,45,30,0.3))" }}>
          <div className="bg-[#fffdf6] px-6 pb-2 pt-5 text-[#5a4636]">
            <p className="text-center text-[10px] font-bold tracking-[0.3em]">果篮来信 · 第 {item.id} 号果子</p>
            <div className="mx-auto mt-3 w-fit rounded-2xl border border-[#e4d7bf] bg-[#fbf4e6] px-3 py-1">
              <svg viewBox="22 16 76 108" className="h-auto w-20">
                <CropArt species={item.species as SpeciesId} />
              </svg>
            </div>
            <p className="mt-2 text-center text-xs" style={{ color: "#a08c74" }}>
              {SPECIES_LABEL[item.species as SpeciesId]} · {item.author || "路过的园丁"} 种的
            </p>
            <div className="my-3 border-t border-dashed border-[#d9c8ae]" />
            <p className="font-display text-center text-[17px] font-semibold leading-relaxed">{item.message}</p>
            <div className="my-3 border-t border-dashed border-[#d9c8ae]" />
            <p className="pb-1 text-center text-[10px] tracking-[0.24em] text-[#b39d80]">
              写下于话语成熟之时 · {relTime(item.harvested_at)}
            </p>
          </div>
          <svg viewBox="0 0 132 8" className="block w-full" preserveAspectRatio="none" aria-hidden>
            <path d={ZIGZAG} fill="#fffdf6" />
          </svg>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mx-auto mt-4 block rounded-full bg-primary px-7 py-2 text-sm font-medium text-primary-foreground shadow-md shadow-primary/20"
        >
          收下啦
        </button>
      </div>
    </Overlay>
  );
}

const ZIGZAG = (() => {
  let d = "M0 0 H132 V2";
  for (let i = 0; i < 11; i++) d += ` L${126 - i * 12} 8 L${120 - i * 12} 2`;
  return `${d} Z`;
})();

/* ---------- 通用遮罩 ---------- */

function Overlay({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      role="dialog"
      aria-label={label}
      className="fixed inset-0 z-[94] flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="contents">
        {children}
      </div>
    </div>
  );
}

function pickErr(e: unknown, fallback: string): string {
  const detail = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
  return detail || fallback;
}
