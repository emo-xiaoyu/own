import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";

import { InteractiveSpirit } from "@/components/blindbag/InteractiveSpirit";
import { SPIRIT_NO } from "@/lib/blindbag/spirits";
import { BODY_PLAN, RARITY, TYPES, type Rarity, type Spirit } from "@/lib/blindbag/types";
import { cn } from "@/lib/utils";

interface SpiritCardProps {
  spirit: Spirit;
  rarity: Rarity;
  index: number;
  open: boolean;
  /** 异色闪光 */
  shiny?: boolean;
  onOpen: () => void;
}

/** 封条下拉多少像素算撕开 */
const TAB_TEAR_AT = 44;

export function SpiritCard({ spirit, rarity, index, open, shiny = false, onOpen }: SpiritCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const tabRef = useRef<HTMLSpanElement>(null);
  const tabStart = useRef(0);
  const dragging = useRef(false);
  const tearing = useRef(false);
  const tearTimer = useRef(0);
  const bubbleTimer = useRef(0);

  const [line, setLine] = useState("");
  const [bubbleOn, setBubbleOn] = useState(false);
  const [poked, setPoked] = useState(false);

  useEffect(
    () => () => {
      window.clearTimeout(tearTimer.current);
      window.clearTimeout(bubbleTimer.current);
    },
    [],
  );

  const tearOpen = useCallback(() => {
    if (open || tearing.current) return;
    tearing.current = true;
    tabRef.current?.classList.add("is-torn");
    tearTimer.current = window.setTimeout(() => {
      tearing.current = false;
      onOpen();
    }, 400);
  }, [onOpen, open]);

  /** 点它一下：冒一句台词，并轻轻弹一下 */
  const poke = useCallback(() => {
    const lines = spirit.say;
    setLine(lines[Math.floor(Math.random() * lines.length)]);
    setBubbleOn(true);
    setPoked(true);
    window.clearTimeout(bubbleTimer.current);
    bubbleTimer.current = window.setTimeout(() => {
      setBubbleOn(false);
      setPoked(false);
    }, 1900);
  }, [spirit.say]);

  const activate = useCallback(() => {
    if (!open) {
      tearOpen();
      return;
    }
    poke();
  }, [open, poke, tearOpen]);

  // 全息偏色跟着指针走——直接写 CSS 变量，不触发重渲染
  const handleMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const el = cardRef.current;
      if (!el || !open) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty(
        "--bb-hx",
        `${(((event.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`,
      );
      el.style.setProperty(
        "--bb-hy",
        `${(((event.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`,
      );
    },
    [open],
  );

  const onTabDown = useCallback(
    (event: ReactPointerEvent<HTMLSpanElement>) => {
      if (open) return;
      event.stopPropagation();
      event.preventDefault();
      dragging.current = true;
      tabStart.current = event.clientY;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        /* 忽略 */
      }
    },
    [open],
  );

  const onTabMove = useCallback(
    (event: ReactPointerEvent<HTMLSpanElement>) => {
      if (!dragging.current) return;
      const tab = tabRef.current;
      if (!tab) return;

      const dy = event.clientY - tabStart.current;
      if (dy <= 0) return;

      tab.style.transition = "none";
      tab.style.transform = `translateY(${(dy * 0.85).toFixed(1)}px) rotate(${(dy * 0.05).toFixed(1)}deg)`;
      tab.style.opacity = String(Math.max(0, 1 - dy / 130));

      if (dy > TAB_TEAR_AT) {
        dragging.current = false;
        tab.style.transition = "";
        tab.style.transform = "";
        tab.style.opacity = "";
        tearOpen();
      }
    },
    [tearOpen],
  );

  const onTabUp = useCallback(() => {
    if (!dragging.current) return;
    dragging.current = false;
    const tab = tabRef.current;
    if (!tab) return;
    tab.style.transition = "";
    tab.style.transform = "";
    tab.style.opacity = "";
  }, []);

  const meta = TYPES[spirit.type];
  const plan = BODY_PLAN[spirit.plan];
  const no = SPIRIT_NO[spirit.id] ?? 0;
  const moves = spirit.moves[0];

  return (
    <article
      ref={cardRef}
      className={cn("bb-card", open && "is-open", poked && "is-poked", shiny && "is-shiny")}
      data-r={rarity}
      style={{ "--bb-i": index } as CSSProperties}
      onPointerMove={handleMove}
      onClick={activate}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          activate();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={open ? `${spirit.name} · ${RARITY[rarity].cn}` : "未拆开的卡牌，点击撕开"}
    >
      <div className="bb-card-shadow" />

      <div className="bb-card-inner">
        {/* 卡背：稀有度直接写在底色上，撕之前就知道这张不一般 */}
        <div className="bb-side bb-back" data-r={rarity}>
          <span className="bb-star" aria-hidden>
            ✦
          </span>
          <span className="bb-q">?</span>
          <span className="bb-mark">NO.{String(no).padStart(2, "0")}</span>
          <span
            ref={tabRef}
            className="bb-tab"
            onPointerDown={onTabDown}
            onPointerMove={onTabMove}
            onPointerUp={onTabUp}
            onPointerCancel={onTabUp}
          >
            撕 开
          </span>
        </div>

        {/* 卡面 */}
        <div
          className="bb-side bb-front"
          style={{ "--bb-attr": meta.bar } as CSSProperties}
        >
          <div className="bb-band">
            <span className="bb-attr">{meta.cn}</span>
            <span className="bb-plan" title={plan.cn}>
              {plan.cn}
            </span>
            <span className="bb-rar" data-r={rarity}>
              {RARITY[rarity].label}
            </span>
            <span className="bb-num">{no}</span>
          </div>

          <div className="bb-art">
            <InteractiveSpirit spirit={spirit} mode="card" seed={spirit.id} shiny={shiny} />
          </div>

          <div className="bb-foot">
            <span className="bb-name">
              {shiny && <i className="bb-shiny-star">✦</i>}
              {spirit.name}
            </span>
            <span className="bb-skill">{moves[0].name}</span>
          </div>

          {/* 技能表：2 技能 + 大招 */}
          <div className="bb-moves">
            {moves.map((mv, i) => (
              <span key={mv.name} className={cn("bb-move", i === 2 && "is-ult")} title={mv.desc}>
                <b>{i === 2 ? "★" : `技${i + 1}`}</b>
                {mv.name}
              </span>
            ))}
          </div>

          <div className="bb-holo" />
          <div className="bb-sheen" />
          <div className="bb-lines" />
        </div>
      </div>

      <div className={cn("bb-bubble", bubbleOn && "is-on")} aria-live="polite">
        {line}
      </div>
    </article>
  );
}
