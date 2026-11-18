import { useRef, type ReactNode, type CSSProperties } from "react";

import { cn } from "@/lib/utils";

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  /** 最大倾斜角度（deg） */
  max?: number;
}

/**
 * 指针跟随的 3D 倾斜卡片 + 移动眩光。
 * 通过 --rx/--ry/--mx/--my CSS 变量驱动，离开时弹性复位。
 */
export function TiltCard({ children, className, max = 6 }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    el.style.setProperty("--rx", `${(px - 0.5) * 2 * max}deg`);
    el.style.setProperty("--ry", `${(0.5 - py) * 2 * max}deg`);
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn(
        "tilt-card group/tilt relative transform-gpu will-change-transform",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** 卡片内的移动眩光层（需要 TiltCard 父级的 --mx/--my） */
export function TiltGlare({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover/tilt:opacity-100",
        className,
      )}
      style={
        {
          background:
            "radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), hsl(180 90% 75% / 0.10), transparent 65%)",
        } satisfies CSSProperties
      }
    />
  );
}
