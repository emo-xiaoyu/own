import { Fragment } from "react";

import { cn } from "@/lib/utils";

interface MarqueeProps {
  items: string[];
  className?: string;
  /** 一圈滚动时长（秒） */
  duration?: number;
}

/** 无限横向跑马灯：内容复制两份实现无缝循环，hover 暂停 */
export function Marquee({ items, className, duration = 30 }: MarqueeProps) {
  const row = (ariaHidden: boolean) => (
    <div
      aria-hidden={ariaHidden || undefined}
      className="marquee-row flex shrink-0 items-center gap-10 pr-10"
    >
      {items.map((item, i) => (
        <Fragment key={i}>
          <span className="whitespace-nowrap">{item}</span>
          <span aria-hidden className="text-jade/70">
            ✦
          </span>
        </Fragment>
      ))}
    </div>
  );

  return (
    <div
      className={cn(
        "marquee-mask relative flex overflow-hidden select-none",
        className,
      )}
      style={{ ["--marquee-duration" as string]: `${duration}s` }}
    >
      {row(false)}
      {row(true)}
    </div>
  );
}
