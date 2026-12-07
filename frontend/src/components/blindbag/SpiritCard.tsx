import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";

import { InteractiveSpirit } from "@/components/blindbag/InteractiveSpirit";
import { playCry } from "@/lib/blindbag/art";
import { DIGIMON_ATTRS, DIGIMON_LEVELS, formatDigimonNo, type Digimon } from "@/lib/blindbag/digimon";
import { formatDexNo } from "@/lib/blindbag/spirits";
import {
  MOVE_CAT_META,
  RARITY,
  SERIES_BY_GEN,
  TYPES,
  type Pokemon,
  type Rarity,
} from "@/lib/blindbag/types";
import { cn } from "@/lib/utils";

interface SpiritCardProps {
  spirit?: Pokemon;
  digimon?: Digimon;
  rarity: Rarity;
  index: number;
  open: boolean;
  shiny?: boolean;
  onOpen: () => void;
}

const TAB_TEAR_AT = 44;

export function SpiritCard({ spirit, digimon, rarity, index, open, shiny = false, onOpen }: SpiritCardProps) {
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

  const actorName = digimon ? digimon.name : spirit!.name;
  const actorSay = digimon ? digimon.say : spirit!.say;
  const actorMoves = digimon ? digimon.moves : spirit!.moves;
  const actorNo = digimon ? formatDigimonNo(digimon.no) : formatDexNo(spirit!.dexId);
  const actorSub = digimon ? digimon.type : spirit!.genus;

  const tearOpen = useCallback(() => {
    if (open || tearing.current) return;
    tearing.current = true;
    tabRef.current?.classList.add("is-torn");
    tearTimer.current = window.setTimeout(() => {
      tearing.current = false;
      if (spirit) playCry(spirit.dexId);
      onOpen();
    }, 400);
  }, [onOpen, open, spirit]);

  const poke = useCallback(() => {
    const lines = actorSay;
    setLine(lines[Math.floor(Math.random() * lines.length)]);
    setBubbleOn(true);
    setPoked(true);
    window.clearTimeout(bubbleTimer.current);
    bubbleTimer.current = window.setTimeout(() => {
      setBubbleOn(false);
      setPoked(false);
    }, 1900);
  }, [actorSay]);

  const activate = useCallback(() => {
    if (!open) {
      tearOpen();
      return;
    }
    poke();
  }, [open, poke, tearOpen]);

  const handleMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const el = cardRef.current;
      if (!el || !open) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--bb-hx", `${(((event.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
      el.style.setProperty("--bb-hy", `${(((event.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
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

  const barColor = digimon ? DIGIMON_ATTRS[digimon.attr].color : TYPES[spirit!.type].bar;
  const genMeta = spirit ? SERIES_BY_GEN[spirit.gen] : undefined;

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
      aria-label={open ? `${actorName} · ${RARITY[rarity].cn}` : "未拆开的卡牌，点击撕开"}
    >
      <div className="bb-card-shadow" />

      <div className="bb-card-inner">
        {/* 卡背 */}
        <div className="bb-side bb-back" data-r={rarity}>
          <span className="bb-star" aria-hidden>✦</span>
          <span className="bb-q">?</span>
          <span className="bb-mark">{actorNo}</span>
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
          style={{ "--bb-attr": barColor } as CSSProperties}
        >
          <div className="bb-band">
            <span className="bb-type-group">
              {digimon ? (
                <>
                  <span className="bb-attr" style={{ background: DIGIMON_LEVELS[digimon.level].color, color: "#fff" }}>
                    {digimon.levelCn}
                  </span>
                  <span className="bb-attr" style={{ background: DIGIMON_ATTRS[digimon.attr].color, color: "#fff" }}>
                    {digimon.attrCn}
                  </span>
                </>
              ) : (
                spirit!.types.map((t) => (
                  <span
                    key={t}
                    className="bb-attr"
                    style={{ background: TYPES[t].color, color: "#fff" }}
                  >
                    {TYPES[t].cn}
                  </span>
                ))
              )}
            </span>
            {genMeta && <span className="bb-plan">{genMeta.region}</span>}
            <span className="bb-rar" data-r={rarity}>
              {RARITY[rarity].label}
            </span>
            <span className="bb-num">{actorNo}</span>
          </div>

          <div className="bb-art">
            <InteractiveSpirit
              spirit={spirit}
              digimon={digimon}
              mode="card"
              seed={digimon ? digimon.id : spirit!.id}
              shiny={shiny}
            />
          </div>

          <div className="bb-foot">
            <span className="bb-name">
              {shiny && <i className="bb-shiny-star">✦</i>}
              {actorName}
            </span>
            <span className="bb-skill">{actorSub}</span>
          </div>

          <div className="bb-moves">
            {actorMoves.slice(0, 3).map((mv) => (
              <span
                key={mv.id}
                className={cn("bb-move", mv.power >= 90 && "is-ult")}
                title={`${TYPES[mv.type].cn} · ${MOVE_CAT_META[mv.cat].cn}${mv.power ? ` · 威力 ${mv.power}` : ""}\n${mv.desc}`}
              >
                <b style={{ color: TYPES[mv.type].color }}>●</b>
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
