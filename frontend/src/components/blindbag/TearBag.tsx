import { useCallback, useEffect, useMemo, useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

import {
  bottomClip,
  createJag,
  EDGE_HALF,
  EDGE_THICKNESS,
  ripFrame,
  tearLine,
  TEAR_BASE,
  type JagPoint,
} from "@/lib/blindbag/tear";

interface TearBagProps {
  /** 袋面小字 */
  sub: string;
  hint: string;
  /** 撕到底的瞬间——父组件应立刻去抽卡，用动画时间盖住网络时间 */
  onRipStart: () => void;
  /** 飞散动画结束，父组件接管画面 */
  onRipped: () => void;
}

/** 撕过这个比例就认定撕开，否则回弹 */
const COMMIT_AT = 0.32;

const CRUMB_COLORS = ["#FFD93D", "#FFF3C4", "#E8B93A", "#fffdf6"];

const BURST_COLORS = ["#FFD93D", "#FF4B3E", "#4FB8F5", "#6FCF4B", "#fffdf6", "#FF6EC7"];

export function TearBag({ sub, hint, onRipStart, onRipped }: TearBagProps) {
  const jag = useMemo<JagPoint[]>(() => createJag(), []);

  const wrapRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const stillRef = useRef<HTMLDivElement>(null);
  const liftRef = useRef<HTMLDivElement>(null);
  const edgeRef = useRef<SVGPathElement>(null);
  const shadowRef = useRef<SVGPathElement>(null);
  const edgeBottomRef = useRef<SVGPathElement>(null);
  const guideRef = useRef<HTMLDivElement>(null);
  const hitRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);

  // 全部走 ref：拖拽时每帧只改 style，不进 React 渲染循环
  const progress = useRef(0);
  const maxDrag = useRef(0);
  const startX = useRef(0);
  const direction = useRef<1 | -1>(1);
  const locked = useRef(false);
  const phase = useRef<"idle" | "drag" | "opening" | "done">("idle");
  const timers = useRef<number[]>([]);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
  }, []);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  /** 把进度落到 DOM 上 */
  const applyRip = useCallback(
    (p: number, dir: 1 | -1) => {
      const lift = liftRef.current;
      const still = stillRef.current;
      const edge = edgeRef.current;
      const wrap = wrapRef.current;
      if (!lift || !still || !edge || !wrap) return;

      const frame = ripFrame(jag, p, dir);
      lift.style.clipPath = frame.liftClip;
      still.style.clipPath = frame.stillClip;
      edge.setAttribute("d", frame.liftEdge);

      const liftPx = Math.min(66, wrap.offsetWidth * 0.21);
      lift.style.transform = `translate3d(0,${(-p * liftPx).toFixed(1)}px,0) rotate(${(dir * p * 0.55).toFixed(2)}deg)`;

      if (guideRef.current) {
        guideRef.current.style.opacity = String(Math.max(0, 1 - p * 2.4));
      }
      progress.current = p;
    },
    [jag],
  );

  // 下片（锯齿以下）永远不动，挂载时固定一次
  useEffect(() => {
    if (bottomRef.current) bottomRef.current.style.clipPath = bottomClip(jag);
    // 下片的纸边 + 破口内侧的投影，撕开时它们都不动
    edgeBottomRef.current?.setAttribute("d", tearLine(jag, 0, 100, EDGE_HALF));
    shadowRef.current?.setAttribute("d", tearLine(jag, 0, 100, EDGE_HALF + 2.4));
  }, [jag]);

  const cleanup = useCallback(() => {
    wrapRef.current?.classList.remove("is-dragging", "is-ripping");
  }, []);

  /** 撕口前沿掉纸屑 */
  const crumb = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const xRatio = direction.current > 0 ? progress.current : 1 - progress.current;
    const x = rect.left + rect.width * xRatio;
    const y = rect.top + (rect.height * TEAR_BASE) / 100;

    for (let i = 0; i < 2; i++) {
      const bit = document.createElement("i");
      bit.className = "bb-particle";
      bit.style.left = `${x}px`;
      bit.style.top = `${y}px`;
      bit.style.width = `${4 + Math.random() * 5}px`;
      bit.style.height = `${3 + Math.random() * 5}px`;
      bit.style.background = CRUMB_COLORS[Math.floor(Math.random() * CRUMB_COLORS.length)];
      bit.style.setProperty("--bb-tx", `${(Math.random() * 70 - 35).toFixed(0)}px`);
      bit.style.setProperty("--bb-ty", `${(20 + Math.random() * 60).toFixed(0)}px`);
      bit.style.setProperty("--bb-rz", `${(Math.random() * 500 - 250).toFixed(0)}deg`);
      document.body.appendChild(bit);
      window.setTimeout(() => bit.remove(), 1200);
    }
  }, []);

  /** 爆开：纸屑四散 + 拟声词 */
  const burst = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + (rect.height * TEAR_BASE) / 100;

    for (let i = 0; i < 30; i++) {
      const bit = document.createElement("i");
      bit.className = "bb-particle";
      const angle = Math.random() * Math.PI * 2;
      const dist = 80 + Math.random() * 210;
      const size = 7 + Math.random() * 12;
      bit.style.left = `${cx}px`;
      bit.style.top = `${cy}px`;
      bit.style.width = `${size}px`;
      bit.style.height = `${size * (0.5 + Math.random() * 0.9)}px`;
      bit.style.background = BURST_COLORS[i % BURST_COLORS.length];
      bit.style.setProperty("--bb-tx", `${(Math.cos(angle) * dist).toFixed(1)}px`);
      bit.style.setProperty("--bb-ty", `${(Math.sin(angle) * dist * 0.95).toFixed(1)}px`);
      bit.style.setProperty("--bb-rz", `${(Math.random() * 900 - 450).toFixed(0)}deg`);
      document.body.appendChild(bit);
      window.setTimeout(() => bit.remove(), 1200);
    }

    const word = document.createElement("div");
    word.className = "bb-onoma";
    word.textContent = "BOOM!";
    word.style.left = `${cx}px`;
    word.style.top = `${cy}px`;
    word.style.fontSize = "clamp(40px, 7vw, 72px)";
    document.body.appendChild(word);
    window.setTimeout(() => word.remove(), 1150);
  }, []);

  const finish = useCallback(() => {
    if (phase.current === "opening" || phase.current === "done") return;
    phase.current = "opening";

    applyRip(1, direction.current);
    wrapRef.current?.classList.add("is-ripping");
    if (guideRef.current) guideRef.current.style.opacity = "0";

    // 先把请求发出去，袋子飞走的动画顺便当 loading
    onRipStart();
    burst();

    const lift = liftRef.current;
    const still = stillRef.current;
    const bottom = bottomRef.current;
    const ease = "transform .8s cubic-bezier(.36,.02,.7,.2), opacity .6s ease-in .12s";

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const dir = direction.current;
        if (lift) {
          lift.style.transition = ease;
          lift.style.transform = `translate3d(${-dir * 90}px,-150%,0) rotate(${-dir * 16}deg)`;
          lift.style.opacity = "0";
        }
        if (still) {
          still.style.transition = ease;
          still.style.transform = `translate3d(${-dir * 60}px,-118%,0) rotate(${-dir * 10}deg)`;
          still.style.opacity = "0";
        }
        if (bottom) {
          bottom.style.transition = ease;
          bottom.style.transform = `translate3d(${dir * 26}px,86%,0) rotate(${dir * 5}deg)`;
          bottom.style.opacity = "0";
        }
        slotRef.current?.classList.add("is-gone");
      });
    });

    later(() => {
      phase.current = "done";
      onRipped();
    }, 420);
  }, [applyRip, burst, later, onRipStart, onRipped]);

  const reset = useCallback(() => {
    phase.current = "idle";
    maxDrag.current = 0;
    locked.current = false;
    cleanup();
    if (liftRef.current) {
      liftRef.current.style.transition = "transform .42s cubic-bezier(.3,1.35,.5,1)";
      applyRip(0, direction.current);
      later(() => {
        if (liftRef.current) liftRef.current.style.transition = "";
      }, 440);
    }
    hintRef.current?.classList.remove("is-hidden");
  }, [applyRip, cleanup, later]);

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (phase.current !== "idle") return;
    phase.current = "drag";
    startX.current = event.clientX;
    locked.current = false;
    maxDrag.current = 0;
    wrapRef.current?.classList.add("is-dragging");
    hintRef.current?.classList.add("is-hidden");
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* 老浏览器不支持捕获，忽略 */
    }
  }, []);

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (phase.current !== "drag") return;

      const dx = event.clientX - startX.current;
      if (!locked.current) {
        if (Math.abs(dx) < 6) return;
        direction.current = dx >= 0 ? 1 : -1;
        locked.current = true;
      }

      const dragged = Math.abs(dx);
      if (dragged > maxDrag.current) maxDrag.current = dragged;

      const width = wrapRef.current?.offsetWidth ?? 1;
      const next = Math.min(1, maxDrag.current / (width * 0.78));
      const before = progress.current;

      applyRip(next, direction.current);
      if (next - before > 0.075) crumb();
      if (next >= 0.995) finish();
    },
    [applyRip, crumb, finish],
  );

  const onPointerUp = useCallback(() => {
    if (phase.current !== "drag") return;
    wrapRef.current?.classList.remove("is-dragging");
    if (progress.current > COMMIT_AT) finish();
    else reset();
  }, [finish, reset]);

  return (
    <div className="bb-bag-slot" ref={slotRef}>
      <div className="bb-bag-hold">
        <div className="bb-bag-wrap" ref={wrapRef}>
          <div className="bb-bag-shadow" />
          <div className="bb-bag-inner" />

          {/* 下片：锯齿以下，撕开时它纹丝不动 */}
          <div className="bb-bag-half is-bottom" ref={bottomRef}>
            <BagFace sub={sub} />
            <svg
              className="bb-tear-edge"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
            >
              <path
                ref={shadowRef}
                fill="none"
                stroke="#242a1e"
                strokeOpacity={0.22}
                strokeWidth={3.4}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <path
                ref={edgeBottomRef}
                fill="none"
                stroke="#fffdf6"
                strokeWidth={EDGE_THICKNESS}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* 未撕的上片 */}
          <div className="bb-bag-half" ref={stillRef}>
            <BagFace sub={sub} />
          </div>

          {/* 已撕开、被掀起的那片 */}
          <div className="bb-bag-half is-lift" ref={liftRef}>
            <BagFace sub={sub} />
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
            >
              <path
                ref={edgeRef}
                fill="none"
                stroke="#fffdf6"
                strokeWidth={EDGE_THICKNESS}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div className="bb-tear-guide" ref={guideRef} />

          <div
            className="bb-bag-hit"
            ref={hitRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onLostPointerCapture={onPointerUp}
          />
        </div>

        <div className="bb-hint" ref={hintRef}>
          <em>{hint}</em>
          <div className="bb-swipe" aria-hidden>
            <span>›</span>
            <span>›</span>
            <span>›</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 袋面内容——三片共用同一套，撕开后拼回原样 */
function BagFace({ sub }: { sub: string }) {
  return (
    <div className="bb-bag-face">
      <div className="bb-bag-body">
        <div className="bb-seal">
          <i className="l" />
          <span>TEAR ALONG HERE</span>
          <i className="r" />
        </div>
        <div className="bb-bag-title">SURPRISE!</div>
        <div className="bb-bag-sub">{sub}</div>
        <div className="bb-logo-ring">
          <span>?</span>
        </div>
        <div className="bb-foot-note">划开看看</div>
      </div>
    </div>
  );
}
