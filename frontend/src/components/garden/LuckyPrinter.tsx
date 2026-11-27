import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, Printer, Sun, Ticket } from "lucide-react";

import { gsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/**
 * 幸运打印机：点一下机身，一张「今日祝福小票」从出纸口滑进下方取票槽。
 *
 * 布局零跳动：机身 + 取票槽是固定高度的舞台，小票全程只动 transform——
 * 从机身背后（槽顶裁切线之上）用 GSAP steps 缓动滑到位，像热敏小票一顿一顿吐纸；
 * 换新票时旧票顺着槽底滑走消失。身高永不变化，下方内容稳如泰山。
 * 流水号与张数记在 localStorage；祝福语料本地洗牌轮播，打完一轮重洗。
 */

/* ---------- 语料与配置 ---------- */

const BLESSINGS = [
  "愿你像春日的番茄苗，晒晒太阳就挂果。",
  "今天的你，比昨天多开了一朵花。",
  "好运正在温室里催芽，别急，快冒头了。",
  "愿世界温柔地给你浇水，而不是暴雨。",
  "打蔫了也没关系，园丁会来救你的。",
  "愿你的努力都是多年生植物，年年都回来。",
  "把烦恼堆进堆肥箱，明年会开出花来。",
  "愿你的心事都被暖房收留，慢慢长成故事。",
  "今日宜：晒太阳、多喝水、理直气壮地休息。",
  "你认真生活的样子，比花开还好看。",
  "愿好运像常春藤，缠着你不再走。",
  "风再大，温室里的新芽也不会知道。",
  "愿你口袋里的种子，都落在刚好会发芽的地方。",
  "保持热爱，荒地也会替你开花。",
  "愿你的疲惫今天到站，明天满血发芽。",
  "小小的你，正在长成大大的自己，恭喜。",
  "愿你被惦记，像向日葵被太阳惦记那样。",
  "今天也要理直气壮地喜欢自己呀。",
  "愿所有的「算了」，最后都变成「还好没放弃」。",
  "慢慢来，比较快——园丁说的。",
  "愿你今晚睡个好觉，梦里也有花开的声音。",
  "你的存在本身，就是这座园子的春天。",
  "愿你遇到的人，都像雨后初晴那么清爽。",
  "熬过的每一天，都在给未来的你施肥。",
  "愿你随口说的话，都被认真接住。",
  "花有花期，你也有，别催自己了。",
  "愿你的钱包像薄荷一样，越养越多。",
  "偶尔摆烂的植物也活得很好，你也是。",
  "愿明天推开窗，就有好消息在等你。",
  "你已经做得很好了，剩下的交给时间浇水。",
  "愿你走的每一步，都踩在松软的新土上。",
  "星星不会问你今天效率如何，它只管眨眼。",
  "愿你惦记的人，也在惦记你。",
  "这张小票的隐藏功能：摸一摸就变好运（试试）。",
  "愿你的冬天有暖气，心里有暖房。",
  "新芽不会焦虑自己长得慢，你也别。",
];

const LUCKY_COLORS = ["豆芽绿", "樱花粉", "天空蓝", "陶土橙", "暖阳金", "雪水白", "薄荷青", "浆果紫"];

type Phase = "idle" | "printing" | "done";
type Receipt = { no: number; text: string; stars: number; color: string; num: number; date: string };
type Counts = { day: string; total: number; today: number };

const LS_TOTAL = "lucky-print.total";
const LS_DAY = "lucky-print.day";
const LS_TODAY = "lucky-print.today";

/* 舞台几何（px）：机身 svg 240×150 压在槽顶，出纸口在 svg y=106，即槽内 y=36 */
const STAGE_W = 280;
const STAGE_H = 340;
const SLOT_TOP = 36; // 小票最终停留的槽内 y
const ZONE_H = 270; // 取票槽高度

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function readCounts(): Counts {
  const day = todayStr();
  try {
    const total = Number(localStorage.getItem(LS_TOTAL) ?? "0") || 0;
    const today = localStorage.getItem(LS_DAY) === day ? Number(localStorage.getItem(LS_TODAY) ?? "0") || 0 : 0;
    return { day, total, today };
  } catch {
    return { day, total: 0, today: 0 };
  }
}

function persistCounts(c: Counts) {
  try {
    localStorage.setItem(LS_TOTAL, String(c.total));
    localStorage.setItem(LS_DAY, c.day);
    localStorage.setItem(LS_TODAY, String(c.today));
  } catch {
    /* 隐身模式等场景下静默降级为不记忆 */
  }
}

const shuffled = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** 小票锯齿撕边路径（132 宽 × 11 齿） */
const ZIGZAG_D = (() => {
  let d = "M0 0 H132 V2";
  for (let i = 0; i < 11; i++) d += ` L${126 - i * 12} 8 L${120 - i * 12} 2`;
  return `${d} Z`;
})();

/* ---------- 小票 ---------- */

function ReceiptRow({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <p className="flex items-center justify-between">
      <span className="text-[#a08c74]">{k}</span>
      <span className="font-semibold text-[#5a4636]">{children}</span>
    </p>
  );
}

function ReceiptView({ r }: { r: Receipt }) {
  return (
    <div className="lp-in">
      <p className="text-center text-[10px] font-bold tracking-[0.22em] text-[#5a4636]">暖房 · 幸运小票</p>
      <p className="mt-1 whitespace-nowrap text-center text-[9px] text-[#a08c74]">
        No.{String(r.no).padStart(4, "0")} · {r.date}
      </p>
      <div className="my-1.5 border-t border-dashed border-[#d9c8ae]" />
      <p className="font-display text-center text-[13px] font-semibold leading-[1.55] tracking-wide">{r.text}</p>
      <div className="my-1.5 border-t border-dashed border-[#d9c8ae]" />
      <div className="space-y-0.5 text-[10.5px]">
        <ReceiptRow k="幸运指数">
          <span className="tracking-[0.12em]" style={{ color: "var(--gh-gold)" }}>
            {"★".repeat(r.stars)}
            <span className="opacity-40">{"☆".repeat(5 - r.stars)}</span>
          </span>
        </ReceiptRow>
        <ReceiptRow k="幸运颜色">{r.color}</ReceiptRow>
        <ReceiptRow k="幸运数字">{r.num}</ReceiptRow>
      </div>
      <div className="my-1.5 border-t border-dashed border-[#d9c8ae]" />
      <p className="pb-0.5 text-center text-[8.5px] tracking-[0.28em] text-[#b39d80]">GREENHOUSE · LUCKY</p>
    </div>
  );
}

/* ---------- 打印机插画 ---------- */

function MachineArt({
  phase,
  machineRef,
  sheetRef,
}: {
  phase: Phase;
  machineRef: React.RefObject<SVGSVGElement | null>;
  sheetRef: React.RefObject<SVGGElement | null>;
}) {
  return (
    <svg ref={machineRef} viewBox="0 0 240 150" className="block h-auto w-[240px]" aria-hidden>
      {/* 地面阴影 */}
      <ellipse cx="120" cy="138" rx="86" ry="6" fill="#5b4636" opacity="0.08" />
      {/* 待打的神秘白纸（打印时下探进纸） */}
      <g ref={sheetRef}>
        <g transform="rotate(-5 120 36)">
          <rect x="92" y="14" width="56" height="46" rx="3" fill="#fffdf6" stroke="#d9c8ae" strokeWidth="1.5" />
          <text x="120" y="43" textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--gh-terra)" className="font-display">
            ?
          </text>
          <line x1="104" y1="50" x2="136" y2="50" stroke="#e6d9c0" strokeWidth="2" strokeLinecap="round" />
          <line x1="108" y1="55" x2="132" y2="55" stroke="#e6d9c0" strokeWidth="2" strokeLinecap="round" />
        </g>
      </g>
      {/* 机身 */}
      <rect x="26" y="50" width="188" height="72" rx="16" fill="#fffdf6" stroke="var(--border)" strokeWidth="2" />
      {/* 状态小屏 */}
      <rect x="44" y="62" width="104" height="36" rx="8" fill="var(--gh-sky-soft)" />
      <text x="96" y="86" textAnchor="middle" fontSize="15" fontWeight="700" className="font-display" fill="var(--gh-leaf-deep)">
        {phase === "printing" ? "···" : phase === "done" ? "✿" : "?"}
      </text>
      {/* 打印键 + 指示灯 */}
      <circle cx="170" cy="80" r="9.5" fill="var(--gh-terra)" />
      <circle cx="167" cy="77" r="2.6" fill="#ffffff" opacity="0.45" />
      <circle cx="196" cy="80" r="4" fill="var(--gh-gold)" className={phase === "printing" ? "lp-led-on" : undefined} />
      {/* 出纸口 */}
      <rect x="44" y="106" width="152" height="11" rx="5.5" fill="#4a4038" />
      {/* 支脚 */}
      <rect x="38" y="120" width="26" height="12" rx="5" fill="var(--gh-soil)" />
      <rect x="176" y="120" width="26" height="12" rx="5" fill="var(--gh-soil)" />
    </svg>
  );
}

/* ---------- 主组件 ---------- */

export function LuckyPrinter({ className = "" }: { className?: string }) {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [counts, setCounts] = useState<Counts>(readCounts);

  const machineRef = useRef<SVGSVGElement>(null);
  const sheetRef = useRef<SVGGElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const queueRef = useRef<number[]>([]);
  const busyRef = useRef(false);

  /** 祝福语洗牌轮播：打完一轮再重洗，避免连续撞句 */
  const nextBlessing = () => {
    if (!queueRef.current.length) queueRef.current = shuffled(BLESSINGS.map((_, i) => i));
    return BLESSINGS[queueRef.current.pop()!];
  };

  const makeReceipt = (no: number): Receipt => ({
    no,
    text: nextBlessing(),
    stars: 3 + Math.floor(Math.random() * 3),
    color: LUCKY_COLORS[Math.floor(Math.random() * LUCKY_COLORS.length)],
    num: 1 + Math.floor(Math.random() * 99),
    date: todayStr(),
  });

  /* 出票动画：内容就位后量高，纯 transform 从机身背后滑进取票槽（零重排） */
  useLayoutEffect(() => {
    if (phase !== "printing" || !receipt) return;
    const paper = paperRef.current;
    const inner = innerRef.current;
    if (!paper || !inner) return;

    if (prefersReduced) {
      gsap.set(paper, { clipPath: "inset(0% 0% 0% 0%)", y: 0, rotation: -1.3 });
      busyRef.current = false;
      setPhase("done");
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        busyRef.current = false;
        setPhase("done");
      },
    });
    tl.set(paper, { y: 0, rotation: -1.3, transformOrigin: "top center", opacity: 1, clipPath: "inset(0% 0% 100% 0%)" })
      /* 进纸：顶上的白纸往里送一口 */
      .to(sheetRef.current, { y: 10, duration: 0.18, ease: "power2.in" })
      .to(sheetRef.current, { y: 0, duration: 0.26, ease: "back.out(2.2)" })
      /* 机身轻抖 + 小票一顿一顿吐出：纸顶固定在出纸口，clip-path 从上往下揭（零重排） */
      .to(
        machineRef.current,
        { rotation: 0.7, duration: 0.09, ease: "none", repeat: 15, yoyo: true, transformOrigin: "50% 88%" },
        0.18,
      )
      .to(paper, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.5, ease: "steps(10)" }, 0.34)
      /* 出纸时纸身微微震颤 */
      .to(paper, { y: 0.7, duration: 0.07, ease: "none", yoyo: true, repeat: 19 }, 0.34)
      .to(machineRef.current, { rotation: 0, duration: 0.18, ease: "power2.out" }, ">+0.05");
    return () => {
      tl.kill();
    };
  }, [phase, receipt, prefersReduced]);

  /** 换新票：记数 → 换内容 → 进入 printing 让 GSAP 接管 */
  const swap = () => {
    const fresh = readCounts();
    const day = todayStr();
    const next: Counts = {
      day,
      total: fresh.total + 1,
      today: fresh.day === day ? fresh.today + 1 : 1,
    };
    persistCounts(next);
    setCounts(next);
    setReceipt(makeReceipt(next.total));
    setPhase("printing");
  };

  const print = () => {
    if (busyRef.current) return;
    busyRef.current = true;
    /* 减动效：跳过旧票滑走，直接换新票 */
    if (prefersReduced || phase !== "done" || !paperRef.current) {
      swap();
      return;
    }
    /* 旧票顺着取票槽滑走掉进「筐」里，再进新纸 */
    gsap.to(paperRef.current, { y: 300, rotation: 7, opacity: 0, duration: 0.55, ease: "power2.in", onComplete: swap });
  };

  const chip =
    phase === "printing"
      ? { text: "打印中……", hot: true }
      : phase === "done"
        ? { text: `今日 ${counts.today} 张 · 累计 ${counts.total} 张`, hot: false }
        : { text: "待机 · 点一下出票", hot: false };

  return (
    <div className={cn("relative overflow-hidden rounded-2xl border border-border bg-card p-6", className)}>
      <div className="relative mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.35em]" style={{ color: "var(--gh-terra)" }}>
            LUCKY PRINT · 幸运打印机
          </p>
          <h3 className="font-display mt-2 text-xl font-semibold tracking-wide md:text-2xl">叮——今日祝福，打印给你</h3>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium",
            chip.hot ? "border-primary/40 bg-primary/10 text-primary" : "border-border bg-secondary/60 text-muted-foreground",
          )}
        >
          <Printer size={11} />
          {chip.text}
        </span>
      </div>

      <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto_1fr]">
        {/* 说明书 */}
        <div className="hidden md:block">
          <p className="text-[10px] font-semibold tracking-[0.32em] text-muted-foreground">说明书 · MANUAL</p>
          <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
            {["按下打印机，吐一张今日祝福", "一天不限张数，好运管够", "小票是限定款，概不退换"].map((s, i) => (
              <li key={s} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full border border-border text-[10px] font-semibold text-primary">
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ul>
        </div>

        {/* 固定高度舞台：机身 + 取票槽，打印全程不撑开布局 */}
        <div className="relative mx-auto" style={{ width: STAGE_W, height: STAGE_H }}>
          {/* 取票槽（小票从机身背后滑进来） */}
          <div
            className="absolute inset-x-0 overflow-hidden rounded-2xl border border-border/70"
            style={{
              top: 80,
              height: ZONE_H,
              background: "color-mix(in srgb, var(--secondary) 45%, transparent)",
              boxShadow: "inset 0 2px 12px rgba(0,0,0,0.05)",
            }}
          >
            <span className="absolute bottom-2.5 right-3 text-[9px] font-semibold tracking-[0.28em] text-muted-foreground/50">
              OUT · 取票口
            </span>

            {/* 空态：小票落点的虚线剪影 */}
            {!receipt && (
              <div
                className="absolute left-1/2 flex items-center justify-center rounded-md border-2 border-dashed border-border/80"
                style={{ top: SLOT_TOP, width: 132, height: 186, marginLeft: -66 }}
              >
                <p className="text-[10px] tracking-[0.3em] text-muted-foreground/45">等待出票</p>
              </div>
            )}

            {/* 小票：只在 y 轴上移动，顶部永远压在机身后面 */}
            {receipt && (
              <div
                ref={paperRef}
                aria-live="polite"
                className="pointer-events-none absolute left-1/2 w-[132px] rounded-[3px]"
                style={{
                  top: SLOT_TOP,
                  marginLeft: -66,
                  clipPath: "inset(0% 0% 100% 0%)",
                  filter: "drop-shadow(0 6px 9px rgba(91, 70, 54, 0.22))",
                  willChange: "transform, clip-path",
                }}
              >
                <div ref={innerRef} className={cn("bg-[#fffdf6] px-3 pt-2", phase === "done" && "lp-sway")}>
                  <ReceiptView r={receipt} />
                  <svg viewBox="0 0 132 8" width="132" height="8" className="block" aria-hidden>
                    <path d={ZIGZAG_D} fill="#fffdf6" />
                  </svg>
                </div>
              </div>
            )}
          </div>

          {/* 机身（压在取票槽上沿，出纸口正对槽内 SLOT_TOP） */}
          <motion.button
            type="button"
            onClick={print}
            disabled={phase === "printing"}
            whileHover={{ scale: 1.03, y: -2 }}
            whileTap={{ scale: 0.96, y: 0 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
            aria-label="打印一张幸运小票"
            aria-busy={phase === "printing"}
            title="点一下，打一张祝福小票"
            className="absolute left-1/2 top-0 z-10 -ml-[120px] block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:cursor-wait disabled:opacity-100"
          >
            <MachineArt phase={phase} machineRef={machineRef} sheetRef={sheetRef} />
          </motion.button>
        </div>

        {/* 打印档案 */}
        <div className="hidden md:block">
          <p className="text-[10px] font-semibold tracking-[0.32em] text-muted-foreground">打印档案 · STATS</p>
          <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground md:text-right">
            <li className="flex items-center justify-end gap-2">
              已打出 <b className="tabular-nums text-foreground">{counts.total}</b> 张小票
              <Ticket size={14} style={{ color: "var(--gh-terra)" }} />
            </li>
            <li className="flex items-center justify-end gap-2">
              今日好运 <b className="tabular-nums text-foreground">{counts.today}</b> 张
              <Sun size={14} style={{ color: "var(--gh-gold)" }} />
            </li>
            <li className="flex items-center justify-end gap-2">
              状态：纸张充足
              <Check size={14} style={{ color: "var(--gh-leaf)" }} />
            </li>
          </ul>
        </div>
      </div>

      <p className="relative mt-4 text-center text-xs text-muted-foreground md:hidden">点一下打印机，吐一张今日祝福小票</p>
    </div>
  );
}
