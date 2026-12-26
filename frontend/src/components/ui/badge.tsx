import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type Variant = "default" | "secondary" | "outline" | "success" | "warning" | "destructive";

const variants: Record<Variant, string> = {
  default: "bg-primary/12 text-primary border border-primary/20",
  secondary: "bg-secondary text-secondary-foreground border border-border/60",
  outline: "border border-border bg-transparent text-muted-foreground",
  success: "bg-emerald-500/12 text-emerald-700 border border-emerald-500/20 dark:text-emerald-300",
  warning: "bg-amber-500/12 text-amber-700 border border-amber-500/20 dark:text-amber-300",
  destructive: "bg-destructive/12 text-destructive border border-destructive/20",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium leading-tight",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
