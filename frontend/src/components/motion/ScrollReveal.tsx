import { useRef, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";

import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  /** 入场位移距离（px） */
  y?: number;
  delay?: number;
}

/** GSAP ScrollTrigger 驱动的滚动进场容器 */
export function ScrollReveal({ children, className, y = 40, delay = 0 }: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  useGSAP(
    () => {
      if (!ref.current) return;
      if (prefersReduced) {
        gsap.set(ref.current, { opacity: 1, y: 0 });
        return;
      }
      gsap.fromTo(
        ref.current,
        { opacity: 0, y },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          delay,
          ease: "power3.out",
          scrollTrigger: { trigger: ref.current, start: "top 86%", once: true },
        },
      );
    },
    { scope: ref, dependencies: [prefersReduced] },
  );

  return (
    <div ref={ref} className={cn("opacity-0", className)}>
      {children}
    </div>
  );
}
