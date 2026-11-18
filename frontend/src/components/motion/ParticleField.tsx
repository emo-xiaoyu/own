import { useEffect, useRef } from "react";

/**
 * 星座粒子力场：缓慢漂移的粒子 + 近距连线 + 鼠标斥力 + 偶发流星。
 * - DPR 自适应，ResizeObserver 跟随容器
 * - prefers-reduced-motion 时只绘制一帧静态星野
 * - 标签页隐藏时暂停 rAF
 */
export function ParticleField({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let width = 0;
    let height = 0;
    let raf = 0;
    let running = true;

    interface P {
      x: number; y: number;
      vx: number; vy: number;
      r: number;
      hue: number;   // 185 青 ~ 265 紫 之间取色
      phase: number; // 闪烁相位
      speed: number;
    }

    let particles: P[] = [];
    let shooting: { x: number; y: number; vx: number; vy: number; life: number } | null = null;
    let nextMeteorAt = performance.now() + 2500;
    const mouse = { x: -9999, y: -9999 };

    const spawn = (): P => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      r: 0.6 + Math.random() * 1.5,
      hue: 185 + Math.random() * 80,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.8,
    });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(50, Math.min(150, Math.round((width * height) / 11000)));
      particles = Array.from({ length: count }, spawn);
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      // 连线（O(n²) 但 n ≤ 150，开销可忽略）
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 110 * 110) {
            const alpha = (1 - Math.sqrt(d2) / 110) * 0.16;
            ctx.strokeStyle = `hsl(195 90% 70% / ${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // 粒子
      for (const p of particles) {
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t / 900 * p.speed + p.phase));
        ctx.fillStyle = `hsl(${p.hue} 85% 72% / ${tw})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();

        if (reduced) continue;

        p.x += p.vx;
        p.y += p.vy;

        // 鼠标斥力：靠近时轻推开
        const mdx = p.x - mouse.x;
        const mdy = p.y - mouse.y;
        const md2 = mdx * mdx + mdy * mdy;
        if (md2 < 130 * 130 && md2 > 0.01) {
          const md = Math.sqrt(md2);
          const force = ((130 - md) / 130) * 0.35;
          p.x += (mdx / md) * force;
          p.y += (mdy / md) * force;
        }

        // 环绕边界
        if (p.x < -8) p.x = width + 8;
        if (p.x > width + 8) p.x = -8;
        if (p.y < -8) p.y = height + 8;
        if (p.y > height + 8) p.y = -8;
      }

      // 流星
      if (!reduced) {
        if (!shooting && t > nextMeteorAt && width > 0) {
          shooting = {
            x: width * (0.25 + Math.random() * 0.6),
            y: height * Math.random() * 0.35,
            vx: -(4.5 + Math.random() * 2.5),
            vy: 2.2 + Math.random() * 1.4,
            life: 1,
          };
          nextMeteorAt = t + 4000 + Math.random() * 5000;
        }
        if (shooting) {
          const s = shooting;
          const grad = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 14, s.y - s.vy * 14);
          grad.addColorStop(0, `hsl(195 95% 80% / ${0.8 * s.life})`);
          grad.addColorStop(1, "hsl(195 95% 80% / 0)");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x - s.vx * 14, s.y - s.vy * 14);
          ctx.stroke();
          s.x += s.vx;
          s.y += s.vy;
          s.life -= 0.012;
          if (s.life <= 0 || s.x < -60 || s.y > height + 60) shooting = null;
        }
      }
    };

    const loop = (t: number) => {
      if (!running) return;
      draw(t);
      raf = requestAnimationFrame(loop);
    };

    resize();

    if (reduced) {
      draw(performance.now());
    } else {
      raf = requestAnimationFrame(loop);
    }

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };
    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!reduced) {
        running = true;
        raf = requestAnimationFrame(loop);
      }
    };

    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) draw(performance.now());
    });
    ro.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className={`pointer-events-none ${className}`} />;
}
