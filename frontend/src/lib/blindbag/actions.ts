import { gsap } from "@/lib/gsap";
import { MOVE_CAT_META, TYPES, type PokemonMove, type PokemonType } from "./types";

/**
 * 原版宝可梦游戏级 Canvas 2D 柔光粒子 & 招式形态还原引擎。
 *
 * 使用 Retina 2x Canvas + 加法发光混合（lighter）+ 径向柔光渐变 + 运动拖尾，
 * 并根据原版招式名称/属性/分类精准还原 6 种正版演出形态：
 *   1. beam     — 光束/激光/高压喷射（十万伏特、喷射火焰、水炮、冰冻光束、日光束、破坏光线等）
 *   2. bolt     — 天降分形真闪电（打雷、伏特攻击、放电、电磁炮等）
 *   3. meteor   — 天降流星/暴风雪/岩崩/大范围轰炸（流星群、暴风雪、尖石攻击、画龙点睛、地震等）
 *   4. orb      — 凝聚发光能量球发射与爆裂（暗影球、波导弹、能量球、污泥炸弹、月亮之力等）
 *   5. slash    — 高速残影近身新月刀光/爪击/拳风（叶刃、龙爪、暗影爪、近身战、彗星拳、咬碎等）
 *   6. status   — 柔和魔法阵光环 + 螺旋上升辉光粒子流（龙之舞、剑舞、充电、自我再生、光墙等）
 */

export function fxColorOf(type: PokemonType | string): string {
  return (TYPES as Record<string, { color: string }>)[type]?.color ?? "#ffd93d";
}

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Archetype = "beam" | "bolt" | "meteor" | "orb" | "slash" | "status";

/** 根据招式中文名、属性和分类还原最贴合原版游戏的视觉形态 */
function classifyMove(move: PokemonMove): Archetype {
  if (move.cat === "status") return "status";
  const n = move.name;

  if (/打雷|落雷|雷击|伏特|放电|电磁|十万伏特/.test(n) || (move.type === "electric" && move.cat === "special")) {
    return /十万伏特|光炮|光线/.test(n) ? "beam" : "bolt";
  }
  if (/光线|光束|光炮|水炮|水枪|喷射火焰|火焰|日光束|波动|吐息|激流|急冻|冰冻|极光|精神强念|精神击破|冲浪|浊流|热风|暴风/.test(n)) {
    return "beam";
  }
  if (/流星|暴风雪|冰雹|雪|岩崩|尖石|地震|落石|画龙点睛|大字爆|爆炎|喷火|天降|陨|飞叶风暴|花瓣/.test(n)) {
    return "meteor";
  }
  if (/球|弹|炮|炸弹|星星|月亮|闪耀|鬼火|孢子|种子|毒液|泡沫/.test(n)) {
    return "orb";
  }
  if (move.cat === "physical") return "slash";
  return "orb";
}

/** 十六进制色转 rgba */
function hexRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const num = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

/** 绘制带柔光外晕的发光圆球 */
function drawGlowCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha = 1) {
  if (r <= 0.5 || alpha <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,255,255,${alpha})`);
  g.addColorStop(0.32, hexRgba(color, alpha * 0.9));
  g.addColorStop(0.68, hexRgba(color, alpha * 0.35));
  g.addColorStop(1, hexRgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** 分形中点位移生成逼真自然闪电折线 */
function fractalBolt(x1: number, y1: number, x2: number, y2: number, disp: number, depth = 4): Array<[number, number]> {
  if (depth === 0) return [[x1, y1], [x2, y2]];
  const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * disp;
  const my = (y1 + y2) / 2 + (Math.random() - 0.5) * disp * 0.35;
  const left = fractalBolt(x1, y1, mx, my, disp * 0.55, depth - 1);
  const right = fractalBolt(mx, my, x2, y2, disp * 0.55, depth - 1);
  return [...left.slice(0, -1), ...right];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
  drag: number;
  gravity: number;
}

/** 在宠物中心挂载 Retina Canvas 并运行 ~1.05s 的 60fps 柔光粒子动画 */
function runCanvasVfx(root: HTMLElement, move: PokemonMove, archetype: Archetype, color: string, dir: -1 | 1) {
  root.querySelectorAll(".gh-fx-canvas").forEach((n) => n.remove());
  const W = 280;
  const H = 220;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement("canvas");
  canvas.className = "gh-fx-canvas";
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  root.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }
  ctx.scale(dpr, dpr);

  const cx = W / 2;
  const cy = H / 2;
  const strong = move.power >= 90;
  const particles: Particle[] = [];
  const durationMs = strong ? 1050 : 880;
  const startAt = performance.now();

  const spawnP = (x: number, y: number, vx: number, vy: number, r: number, maxLife: number, c = color, gravity = 0) => {
    particles.push({ x, y, vx, vy, r, life: 0, maxLife, color: c, drag: 0.96, gravity });
  };

  // 预生成流星 / 闪电参数
  const meteors = Array.from({ length: strong ? 7 : 5 }, (_, i) => ({
    delay: i * 0.08,
    sx: cx - 105 + i * 34 + (Math.random() - 0.5) * 20,
    sy: 8,
    ex: cx - 35 + i * 28 + (Math.random() - 0.5) * 24,
    ey: cy + 28 + (Math.random() - 0.5) * 32,
    hitDone: false,
  }));

  let bolts: Array<Array<[number, number]>> = [];
  let boltTick = 0;

  let rafId = 0;
  const tick = (now: number) => {
    const elapsed = now - startAt;
    const t = Math.min(1, elapsed / durationMs);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (dir === -1) {
      // 朝左发射：水平镜像坐标系，使所有光束/能量球/斩击/流星严格朝宝可梦正前方
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
    }
    ctx.globalCompositeOperation = "lighter";

    if (archetype === "beam") {
      // 阶段 1 (0..0.28): 精灵身前蓄能发光核 + 向内吸入粒子
      // 阶段 2 (0.28..0.85): 高能白芯渐变光束发射 + 边缘火花
      const ox = cx - 22;
      const oy = cy - 4;
      if (t < 0.3) {
        const p = t / 0.3;
        drawGlowCircle(ctx, ox, oy, 8 + p * 26, color, 0.9);
        if (Math.random() < 0.7) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 34 + Math.random() * 24;
          spawnP(ox + Math.cos(ang) * dist, oy + Math.sin(ang) * dist, -Math.cos(ang) * 2.6, -Math.sin(ang) * 2.6, 3.2, 16, "#ffffff");
        }
      } else {
        const p = Math.min(1, (t - 0.3) / 0.55);
        const fade = t > 0.75 ? Math.max(0, 1 - (t - 0.75) / 0.25) : 1;
        const len = Math.min(1, p * 2.4) * (W - ox + 10);
        const beamH = (strong ? 26 : 18) * (0.85 + Math.sin(elapsed * 0.045) * 0.18) * fade;

        // 外层霓虹光晕
        const grad = ctx.createLinearGradient(ox, oy - beamH, ox, oy + beamH);
        grad.addColorStop(0, hexRgba(color, 0));
        grad.addColorStop(0.28, hexRgba(color, 0.75 * fade));
        grad.addColorStop(0.5, `rgba(255,255,255,${0.95 * fade})`);
        grad.addColorStop(0.72, hexRgba(color, 0.75 * fade));
        grad.addColorStop(1, hexRgba(color, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(ox, oy - beamH, len, beamH * 2, beamH);
        ctx.fill();

        // 发射口耀斑
        drawGlowCircle(ctx, ox + 4, oy, beamH * 1.45, color, fade);
        // 沿途喷射电离粒子
        if (fade > 0.25) {
          for (let k = 0; k < 2; k++) {
            const px = ox + Math.random() * len;
            spawnP(px, oy + (Math.random() - 0.5) * beamH, 2.5 + Math.random() * 3, (Math.random() - 0.5) * 2.8, 2.5 + Math.random() * 3.5, 18, k === 0 ? color : "#ffffff");
          }
        }
      }
    } else if (archetype === "bolt") {
      // 分形递归真闪电：每 55ms 刷新一次分支电弧，极具真实电流感
      const fade = t > 0.7 ? Math.max(0, 1 - (t - 0.7) / 0.3) : 1;
      if (elapsed - boltTick > 55 && t < 0.75) {
        boltTick = elapsed;
        bolts = [
          fractalBolt(cx - 12 + (Math.random() - 0.5) * 26, 6, cx + (Math.random() - 0.5) * 24, cy + 36, 48, 4),
          fractalBolt(cx + 22 + (Math.random() - 0.5) * 26, 12, cx - 8 + (Math.random() - 0.5) * 26, cy + 32, 42, 4),
        ];
        // 落点溅射电弧火星
        for (let k = 0; k < 5; k++) {
          const ang = Math.random() * Math.PI * 2;
          spawnP(cx, cy + 26, Math.cos(ang) * (2 + Math.random() * 4), Math.sin(ang) * (1.5 + Math.random() * 3) - 2, 3, 20, "#fff3a1", 0.12);
        }
      }
      // 地面柔光
      drawGlowCircle(ctx, cx, cy + 26, 56 * fade, color, 0.75 * fade);
      for (const pts of bolts) {
        for (const [lw, stroke] of [[9, hexRgba(color, 0.45 * fade)], [4.5, hexRgba("#ffe66d", 0.9 * fade)], [2, `rgba(255,255,255,${fade})`]] as const) {
          ctx.beginPath();
          pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
          ctx.lineWidth = lw;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.strokeStyle = stroke;
          ctx.stroke();
        }
      }
    } else if (archetype === "meteor") {
      // 天降流星 / 暴风雪 / 烈焰岩弹：带柔和拖尾斜落并在落点绚丽爆裂
      for (const m of meteors) {
        const mt = (t - m.delay) / 0.42;
        if (mt < 0 || mt > 1.2) continue;
        const p = Math.min(1, mt);
        const x = m.sx + (m.ex - m.sx) * p;
        const y = m.sy + (m.ey - m.sy) * p;
        if (mt <= 1) {
          // 发光拖尾
          const tx = m.sx + (m.ex - m.sx) * Math.max(0, p - 0.28);
          const ty = m.sy + (m.ey - m.sy) * Math.max(0, p - 0.28);
          const grad = ctx.createLinearGradient(tx, ty, x, y);
          grad.addColorStop(0, hexRgba(color, 0));
          grad.addColorStop(0.7, hexRgba(color, 0.85));
          grad.addColorStop(1, "#ffffff");
          ctx.strokeStyle = grad;
          ctx.lineWidth = strong ? 9 : 6.5;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(x, y);
          ctx.stroke();
          drawGlowCircle(ctx, x, y, strong ? 18 : 13, color, 0.95);
        } else if (!m.hitDone) {
          m.hitDone = true;
          for (let k = 0; k < 10; k++) {
            const ang = (k / 10) * Math.PI * 2 + Math.random() * 0.4;
            const spd = 1.6 + Math.random() * 3.4;
            spawnP(m.ex, m.ey, Math.cos(ang) * spd, Math.sin(ang) * spd - 0.8, 3 + Math.random() * 4, 24, k % 3 === 0 ? "#ffffff" : color, 0.08);
          }
        }
      }
    } else if (archetype === "orb") {
      // 立体柔光能量球（暗影球/波导弹/能量球/月亮之力）：凝聚旋转 → 高速推出 → 烟花爆裂
      const ox = cx - 18;
      const oy = cy - 4;
      if (t < 0.35) {
        const p = t / 0.35;
        drawGlowCircle(ctx, ox, oy, 8 + p * (strong ? 32 : 24), color, 0.95);
        if (Math.random() < 0.8) {
          const ang = elapsed * 0.02 + Math.random() * Math.PI * 2;
          spawnP(ox + Math.cos(ang) * 34, oy + Math.sin(ang) * 34, -Math.cos(ang) * 2.2, -Math.sin(ang) * 2.2, 3.2, 16, color);
        }
      } else if (t < 0.72) {
        const p = (t - 0.35) / 0.37;
        const ease = p * p;
        const bx = ox + ease * 116;
        const by = oy - Math.sin(p * Math.PI) * 14;
        drawGlowCircle(ctx, bx, by, strong ? 34 : 26, color, 0.98);
        spawnP(bx - 6, by + (Math.random() - 0.5) * 12, -1.5, (Math.random() - 0.5) * 1.6, 4 + Math.random() * 4, 18, color);
        if (p > 0.92 && particles.length < 40) {
          for (let k = 0; k < 18; k++) {
            const ang = (k / 18) * Math.PI * 2;
            const spd = 2 + Math.random() * 4.5;
            spawnP(bx, by, Math.cos(ang) * spd, Math.sin(ang) * spd, 3.5 + Math.random() * 4.5, 26, k % 3 === 0 ? "#ffffff" : color);
          }
        }
      }
    } else if (archetype === "slash") {
      // 柔光新月斩击（叶刃/龙爪/暗影爪/近身战/彗星拳）
      const slashes = strong ? 3 : 2;
      for (let i = 0; i < slashes; i++) {
        const st = (t - 0.14 - i * 0.14) / 0.32;
        if (st < 0 || st > 1) continue;
        const alpha = Math.sin(st * Math.PI);
        ctx.save();
        ctx.translate(cx + 18, cy - 4);
        ctx.rotate((-0.7 + i * 0.9) + st * 0.35);
        ctx.scale(0.65 + st * 0.6, 0.65 + st * 0.6);

        // 弯月斩光
        const grad = ctx.createLinearGradient(-56, 0, 56, 0);
        grad.addColorStop(0, hexRgba(color, 0));
        grad.addColorStop(0.5, hexRgba(color, 0.9 * alpha));
        grad.addColorStop(0.75, `rgba(255,255,255,${alpha})`);
        grad.addColorStop(1, hexRgba(color, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-58, -6);
        ctx.quadraticCurveTo(0, -34, 58, 6);
        ctx.quadraticCurveTo(0, -14, -58, -6);
        ctx.fill();
        ctx.restore();

        if (st > 0.35 && st < 0.55) {
          for (let k = 0; k < 4; k++) {
            const ang = Math.random() * Math.PI * 2;
            spawnP(cx + 18, cy - 4, Math.cos(ang) * 4.2, Math.sin(ang) * 4.2, 3, 18, k === 0 ? "#ffffff" : color);
          }
        }
      }
    } else {
      // 变化招式（status）：旋转半透明魔法阵圆环 + 螺旋上升柔光星尘
      const fade = t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : Math.min(1, t * 4);
      for (let i = 0; i < 2; i++) {
        const ry = cy + 32 - ((t * 90 + i * 45) % 90);
        const ra = (1 - Math.abs(ry - cy) / 56) * fade;
        if (ra > 0.02) {
          ctx.strokeStyle = hexRgba(color, ra * 0.85);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(cx, ry, 44, 13, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      if (t < 0.78 && Math.random() < 0.85) {
        const ang = elapsed * 0.015 + Math.random() * Math.PI * 2;
        spawnP(cx + Math.cos(ang) * 34, cy + 32, Math.cos(ang + 1.4) * 0.7, -2.4 - Math.random() * 1.4, 3.5 + Math.random() * 3, 28, Math.random() < 0.35 ? "#ffffff" : color);
      }
    }

    // 更新并绘制全部柔光粒子
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += 1;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      const alpha = 1 - p.life / p.maxLife;
      drawGlowCircle(ctx, p.x, p.y, p.r * (0.6 + alpha * 0.7), p.color, alpha);
    }

    ctx.restore();
    if (t < 1 || particles.length > 0) {
      rafId = requestAnimationFrame(tick);
    } else {
      canvas.remove();
    }
  };

  rafId = requestAnimationFrame(tick);
  // 兜底清理
  window.setTimeout(() => {
    cancelAnimationFrame(rafId);
    canvas.remove();
  }, durationMs + 700);
}

/** 招式名横幅 */
function spawnBanner(root: HTMLElement, move: PokemonMove, color: string) {
  root.querySelectorAll(".gh-ult-banner").forEach((n) => n.remove());
  const banner = document.createElement("span");
  banner.className = "gh-ult-banner";
  const tCn = TYPES[move.type]?.cn ?? "";
  const catCn = MOVE_CAT_META[move.cat]?.cn ?? "";
  banner.textContent = move.power
    ? `${tCn} · ${move.name} (${move.power})`
    : `${tCn} · ${move.name} (${catCn})`;
  banner.style.setProperty("--ult-c", color);
  root.appendChild(banner);
  gsap.fromTo(
    banner,
    { y: 8, opacity: 0, scale: 0.72 },
    {
      y: -26,
      opacity: 1,
      scale: 1,
      duration: 0.22,
      ease: "back.out(2.2)",
      onComplete: () => {
        gsap.to(banner, {
          y: -44,
          opacity: 0,
          duration: 0.3,
          delay: 0.75,
          ease: "power1.in",
          onComplete: () => banner.remove(),
        });
      },
    },
  );
}

/** 统一施放原版招式：精准动作编排 + 60fps 柔光 Canvas 粒子特效（dir: -1=朝左默认，1=朝右） */
export function playMoveFx(root: HTMLElement, move: PokemonMove, floorY: number, dir: -1 | 1 = -1) {
  if (reduced()) return;
  const color = fxColorOf(move.type);
  const body = root.querySelector<HTMLElement>(".gh-pet-body") ?? root;
  const archetype = classifyMove(move);
  const isStrong = move.power >= 90;
  const isGroundPet = root.classList.contains("is-ground");

  gsap.killTweensOf(body, "x,y,scaleX,scaleY,rotation");
  root.classList.add("is-acting");
  const done = () => root.classList.remove("is-acting");

  spawnBanner(root, move, color);
  runCanvasVfx(root, move, archetype, color, dir);

  if (archetype === "slash") {
    const tl = gsap.timeline({ onComplete: done });
    tl.to(body, { x: -16 * dir, scaleX: 1.15, scaleY: 0.82, duration: 0.14, ease: "power2.in" })
      .to(body, { x: 40 * dir, scaleX: 1.22, scaleY: 0.86, rotation: 10 * dir, duration: 0.12, ease: "power3.out" })
      .to(body, { x: 34 * dir, rotation: -3 * dir, duration: 0.08 })
      .to(body, { x: 0, scaleX: 1, scaleY: 1, rotation: 0, duration: 0.36, ease: "elastic.out(1, 0.45)" });
    return;
  }

  if (archetype === "status") {
    const tl = gsap.timeline({ onComplete: done });
    tl.to(body, { y: -16, scale: 1.12, rotation: -6 * dir, duration: 0.22, ease: "power2.out" })
      .to(body, { y: -6, rotation: 6 * dir, duration: 0.18, ease: "sine.inOut" })
      .to(body, { y: 0, scale: 1, rotation: 0, duration: 0.32, ease: "bounce.out" });
    return;
  }

  // beam / bolt / meteor / orb：蓄能微跃 → 向背后后坐震动 → 优雅回落
  const tl = gsap.timeline({ onComplete: done });
  if (isGroundPet) {
    tl.to(root, { y: floorY - (isStrong ? 28 : 16), duration: 0.22, ease: "power2.out" });
  }
  tl.to(body, { y: isGroundPet ? 0 : -14, scale: 1.14, duration: 0.22, ease: "power2.out" }, isGroundPet ? "<" : 0)
    .to(body, { x: -10 * dir, scaleX: 0.92, scaleY: 1.1, duration: 0.1, ease: "power2.out" })
    .to(body, { x: 4 * dir, duration: 0.08 })
    .to(body, { x: 0, y: 0, scale: 1, scaleX: 1, scaleY: 1, duration: 0.3, ease: "power2.inOut" }, "+=0.22");
  if (isGroundPet) {
    tl.to(root, { y: floorY, duration: 0.32, ease: "bounce.out" }, "<0.04");
  }
}

/** 羁绊问候 */
export function playGreet(root: HTMLElement, dir: -1 | 1) {
  if (reduced()) return;
  const body = root.querySelector(".gh-pet-body") ?? root;
  gsap
    .timeline()
    .to(body, { rotation: dir * 10, y: -10, duration: 0.15, ease: "power1.out" })
    .to(body, { rotation: 0, y: 0, duration: 0.24, ease: "bounce.out" });
}
