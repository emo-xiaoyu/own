import { useEffect, useRef } from "react";

import type { Rarity } from "@/lib/blindbag/types";
import { cn } from "@/lib/utils";

/**
 * 电影级全屏「出金 / 出彩」抽奖演出（Retina Canvas 2D + 加法发光混合）：
 * - N / R    : 蔚蓝/翠绿柔和脉冲（0.65s，轻快不拖沓）
 * - SR       : 幻紫星辉冲天光柱（1.05s）
 * - SSR      : 「假紫变真金！」反转 + 金色冲天光柱 + 震屏 + 全屏金色流星礼花雨（1.65s）
 * - UR/幻/异色: 「假金变七彩极光！」反转 + 彩虹光柱 + 星河流星雨 + 神话降临大字（1.95s）
 * 全程支持点击屏幕任意位置一键跳过。
 */

export type CutsceneTier = "normal" | "sr" | "gold" | "rainbow";

export function cutsceneTierOf(rarities: Rarity[], hasShiny: boolean): CutsceneTier {
  if (hasShiny || rarities.includes("ur") || rarities.includes("hidden")) return "rainbow";
  if (rarities.includes("ssr")) return "gold";
  if (rarities.includes("sr")) return "sr";
  return "normal";
}

const TIER_META: Record<CutsceneTier, { title: string; sub: string; duration: number }> = {
  normal:  { title: "盲盒开启！",             sub: "BLIND BOX OPEN",         duration: 680 },
  sr:      { title: "✦ 紫光闪耀 · SR 珍稀 ✦", sub: "SUPER RARE DETECTED",    duration: 1080 },
  gold:    { title: "★ 出金啦 · 传说降临 ★",   sub: "LEGENDARY SSR PULL!!",   duration: 1680 },
  rainbow: { title: "✦ 神话极光 · 奇迹出彩 ✦", sub: "MYTHICAL / SHINY PULL!!", duration: 1950 },
};

const RAINBOW = ["#ff4d6d", "#ffb703", "#fde047", "#38ef7d", "#38bdf8", "#a855f7", "#f472b6"];

export function GachaCutscene({
  tier,
  onDone,
}: {
  tier: CutsceneTier;
  onDone: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(false);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      finish();
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      finish();
      return;
    }

    const W = window.innerWidth;
    const H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const cx = W / 2;
    const cy = H * 0.54;
    const duration = TIER_META[tier].duration;
    const startAt = performance.now();

    interface Spark {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      color: string;
      life: number;
      maxLife: number;
      gravity: number;
    }
    const sparks: Spark[] = [];
    let bursted = false;

    const pickColor = (t: number) => {
      if (tier === "rainbow") {
        // 前 32% 假装出金，随后反转七彩极光！
        if (t < 0.32) return "#fbbf24";
        return RAINBOW[Math.floor(Math.random() * RAINBOW.length)];
      }
      if (tier === "gold") {
        // 前 30% 假装紫光，随后反转璀璨金光！
        if (t < 0.3) return "#a855f7";
        return Math.random() < 0.3 ? "#fff3a1" : "#fbbf24";
      }
      if (tier === "sr") return Math.random() < 0.35 ? "#e9d5ff" : "#a855f7";
      return Math.random() < 0.4 ? "#bae6fd" : "#38bdf8";
    };

    const spawnBurst = (count: number, t: number) => {
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const spd = 3.5 + Math.random() * (tier === "rainbow" ? 13 : tier === "gold" ? 11 : 7);
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 2.5,
          r: 2.5 + Math.random() * 5.5,
          color: pickColor(t),
          life: 0,
          maxLife: 38 + Math.random() * 36,
          gravity: 0.12,
        });
      }
    };

    let rafId = 0;
    const tick = (now: number) => {
      const elapsed = now - startAt;
      const t = Math.min(1, elapsed / duration);

      ctx.clearRect(0, 0, W, H);

      // 电影级暗幕（出金/出彩时压暗四周突出光柱）
      const bgAlpha =
        tier === "normal"
          ? Math.sin(t * Math.PI) * 0.32
          : t < 0.82
            ? Math.min(0.74, t * 2.8)
            : Math.max(0, (1 - t) / 0.18) * 0.74;
      ctx.fillStyle = `rgba(10, 12, 22, ${bgAlpha})`;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const mainColor =
        tier === "rainbow"
          ? t < 0.32
            ? "#fbbf24"
            : RAINBOW[Math.floor(elapsed / 85) % RAINBOW.length]
          : tier === "gold"
            ? t < 0.3
              ? "#a855f7"
              : "#fbbf24"
            : tier === "sr"
              ? "#a855f7"
              : "#38bdf8";

      // 阶段 1 (0..0.34)：能量聚拢 + 冲天预兆
      if (t < 0.34) {
        const p = t / 0.34;
        const rad = 28 + p * 85;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, "rgba(255,255,255,0.95)");
        g.addColorStop(0.4, mainColor);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 阶段 2 (0.34..1.0)：光色反转爆发！冲天光柱 + 礼花雨 + 扩散光环
        if (!bursted) {
          bursted = true;
          spawnBurst(tier === "rainbow" ? 130 : tier === "gold" ? 95 : tier === "sr" ? 55 : 28, t);
        }

        const p = (t - 0.34) / 0.66;
        const fade = Math.max(0, 1 - p * 1.15);

        // 冲天光柱
        const beamW = (tier === "rainbow" ? 190 : tier === "gold" ? 150 : 90) * (1 - p * 0.55);
        const beamGrad = ctx.createLinearGradient(cx - beamW, 0, cx + beamW, 0);
        beamGrad.addColorStop(0, "rgba(0,0,0,0)");
        beamGrad.addColorStop(0.35, mainColor);
        beamGrad.addColorStop(0.5, `rgba(255,255,255,${fade})`);
        beamGrad.addColorStop(0.65, mainColor);
        beamGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = fade * 0.85;
        ctx.fillStyle = beamGrad;
        ctx.fillRect(cx - beamW, 0, beamW * 2, H);
        ctx.globalAlpha = 1;

        // 扩散冲击光环
        const ringR = 40 + p * Math.max(W, H) * 0.62;
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = (tier === "normal" ? 4 : 10) * fade;
        ctx.globalAlpha = fade;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // 持续飘落星屑
        if (fade > 0.2 && (tier === "gold" || tier === "rainbow")) {
          for (let k = 0; k < 3; k++) {
            sparks.push({
              x: Math.random() * W,
              y: -10,
              vx: (Math.random() - 0.5) * 2.2,
              vy: 4 + Math.random() * 5,
              r: 2 + Math.random() * 4,
              color: pickColor(t),
              life: 0,
              maxLife: 45,
              gravity: 0.04,
            });
          }
        }
      }

      // 渲染全部星屑粒子
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += 1;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.985;
        s.vy += s.gravity;
        const a = 1 - s.life / s.maxLife;
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 2.2);
        g.addColorStop(0, `rgba(255,255,255,${a})`);
        g.addColorStop(0.45, s.color);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        finish();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tier]);

  const meta = TIER_META[tier];

  return (
    <div
      className={cn("bx-cutscene", `is-${tier}`)}
      onClick={finish}
      role="presentation"
      title="点击跳过演出"
    >
      <canvas ref={canvasRef} className="bx-cutscene-canvas" />
      {tier !== "normal" && (
        <div className="bx-cutscene-banner">
          <strong>{meta.title}</strong>
          <span>{meta.sub}</span>
        </div>
      )}
      <span className="bx-cutscene-skip">点击任意处跳过</span>
    </div>
  );
}
