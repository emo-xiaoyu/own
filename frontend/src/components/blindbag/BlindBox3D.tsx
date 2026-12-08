import { useCallback, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";

import { cn } from "@/lib/utils";

/**
 * 真·六面体 3D 潮玩盲盒：
 * - 严格按几何中心无缝拼接前/后/左/右/顶/底 6 个面（W=188, H=206, D=88）
 * - 支持按住鼠标自由拖拽 360° 旋转把玩盲盒，松手带阻尼回正
 * - 支持「🎲 摇一摇听声」物理晃动 + 「长按/点击开盒」蓄力震颤 + 顶盖 115° 掀开透光
 */

const SHAKE_HINTS_PK = [
  "晃起来沉甸甸的……里面似乎藏着大家伙！",
  "盒子里传来微弱的静电噼啪声 ⚡",
  "隐约听见一阵温柔的龙啸声 🐉",
  "轻轻一摇，里面发出清脆的星光回响 ✦",
  "感觉很轻盈，像是一只会飞的小家伙！",
  "盒壁有点暖暖的，难道是火属性？🔥",
];

const SHAKE_HINTS_DM = [
  "数码信号强烈波动……检测到高阶数据体！",
  "盒内传出金属装甲碰撞的清脆回响 ⚙️",
  "隐约浮现出疫苗种的蓝白圣光 ✦",
  "数码核心正在共鸣，似乎有究极体气息！",
  "里面咔哒作响，好像是一只活泼的成长期！",
];

export interface BlindBox3DProps {
  universe: "pokemon" | "digimon";
  title: string;
  sub: string;
  accent: string;
  mascotUrl: string;
  busy?: boolean;
  onOpenBox: () => void;
}

export function BlindBox3D({
  universe,
  title,
  sub,
  accent,
  mascotUrl,
  busy = false,
  onOpenBox,
}: BlindBox3DProps) {
  const [rot, setRot] = useState({ rx: -14, ry: -24 });
  const [dragging, setDragging] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [opening, setOpening] = useState(false);
  const [hint, setHint] = useState("");
  const dragRef = useRef({ on: false, px: 0, py: 0, moved: 0 });
  const hintTimer = useRef(0);

  const onDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (opening || busy) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = { on: true, px: e.clientX, py: e.clientY, moved: 0 };
      setDragging(true);
    },
    [opening, busy],
  );

  const onMove = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.on) return;
    const dx = e.clientX - d.px;
    const dy = e.clientY - d.py;
    d.px = e.clientX;
    d.py = e.clientY;
    d.moved += Math.abs(dx) + Math.abs(dy);
    setRot((prev) => ({
      rx: Math.max(-55, Math.min(35, prev.rx - dy * 0.45)),
      ry: prev.ry + dx * 0.65,
    }));
  }, []);

  const triggerOpen = useCallback(() => {
    if (opening || busy) return;
    setOpening(true);
    setHint("");
    setRot({ rx: -18, ry: -18 });
    window.setTimeout(() => {
      onOpenBox();
      window.setTimeout(() => setOpening(false), 520);
    }, 440);
  }, [opening, busy, onOpenBox]);

  const onUp = useCallback(() => {
    const d = dragRef.current;
    if (!d.on) return;
    d.on = false;
    setDragging(false);
    // 没怎么拖动 = 单击直接开盒；拖动旋转后自动优雅回正
    if (d.moved < 8) {
      triggerOpen();
    } else {
      setRot({ rx: -14, ry: -24 });
    }
  }, [triggerOpen]);

  const doShake = () => {
    if (shaking || opening || busy) return;
    setShaking(true);
    const pool = universe === "digimon" ? SHAKE_HINTS_DM : SHAKE_HINTS_PK;
    setHint(pool[Math.floor(Math.random() * pool.length)]);
    window.clearTimeout(hintTimer.current);
    window.setTimeout(() => setShaking(false), 560);
    hintTimer.current = window.setTimeout(() => setHint(""), 2600);
  };

  return (
    <div className="bx-stage" style={{ "--bx-accent": accent } as CSSProperties}>
      <div className={cn("bx-hint-bubble", hint && "is-on")} aria-live="polite">
        {hint || "拖拽可 360° 旋转盲盒，点击立即开启"}
      </div>

      {/* 真·六面体 3D 盲盒 */}
      <div
        className={cn(
          "bx-cube-wrap",
          dragging && "is-dragging",
          shaking && "is-shaking",
          opening && "is-opening",
          universe === "digimon" && "is-digimon",
        )}
        style={{ "--bx-rx": `${rot.rx.toFixed(1)}deg`, "--bx-ry": `${rot.ry.toFixed(1)}deg` } as CSSProperties}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        role="button"
        tabIndex={0}
        aria-label={`拖拽旋转或点击开启 ${title}`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            triggerOpen();
          }
        }}
      >
        <div className="bx-cube">
          {/* 1. 正面 */}
          <div className="bx-f bx-f-front">
            <div className="bx-front-top">
              <span className="bx-badge">{universe === "digimon" ? "DIGIMON" : "POKÉMON"}</span>
              <span className="bx-edition">4 CAPSULES</span>
            </div>
            <div className="bx-emblem">
              <img src={mascotUrl} alt="" className="bx-mascot" draggable={false} />
              <span className="bx-ring" aria-hidden />
            </div>
            <div className="bx-front-title">
              <strong>{title}</strong>
              <small>{sub}</small>
            </div>
            <div className="bx-foil-band">✦ BLIND BOX EDITION ✦</div>
            <div className="bx-gloss" aria-hidden />
          </div>

          {/* 2. 背面 */}
          <div className="bx-f bx-f-back">
            <span className="bx-back-logo">?</span>
            <small>{universe === "digimon" ? "DIGITAL WORLD" : "POKÉDEX SERIES"}</small>
          </div>

          {/* 3. 右侧面 */}
          <div className="bx-f bx-f-right">
            <span className="bx-side-text">SURPRISE · 4 PULLS</span>
          </div>

          {/* 4. 左侧面 */}
          <div className="bx-f bx-f-left">
            <span className="bx-side-text">{universe === "digimon" ? "DIGI-BOX" : "POKÉ-BOX"}</span>
          </div>

          {/* 5. 顶盖（开盒时向后 112° 掀开并透出金光） */}
          <div className="bx-f bx-f-top">
            <span className="bx-top-seal">{universe === "digimon" ? "DIGI" : "POKÉ"}</span>
          </div>

          {/* 6. 底面 */}
          <div className="bx-f bx-f-bottom" />

          {/* 盒内核心光（掀盖时亮起） */}
          <div className="bx-inner-glow" aria-hidden />
        </div>

        <div className="bx-floor-shadow" aria-hidden />
      </div>

      <span className="bx-drag-tip">按住盲盒可 360° 拖拽旋转 · 点击直接开盒</span>

      <div className="bx-actions">
        <button type="button" className="bx-btn bx-btn-shake" onClick={doShake} disabled={opening || busy}>
          🎲 摇一摇听声
        </button>
        <button type="button" className="bx-btn bx-btn-open" onClick={triggerOpen} disabled={opening || busy}>
          {opening || busy ? "✨ 正在开盒…" : "🎁 开启盲盒（4连抽）"}
        </button>
      </div>
    </div>
  );
}
