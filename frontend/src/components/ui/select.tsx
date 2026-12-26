import type { SelectHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

/** 原生 select 的统一样式封装 */
export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "flex h-9 w-full rounded-xl border border-input bg-background px-3 py-1.5 text-sm transition-all",
        "focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
