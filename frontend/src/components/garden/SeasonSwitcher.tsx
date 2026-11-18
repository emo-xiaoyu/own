import { motion } from "motion/react";

import { SEASONS, useSeason } from "@/lib/season";
import { cn } from "@/lib/utils";

/** 四季切换器：全站调色板换装，选择会记住 */
export function SeasonSwitcher({ className = "" }: { className?: string }) {
  const season = useSeason((s) => s.season);
  const setSeason = useSeason((s) => s.setSeason);

  return (
    <div
      role="group"
      aria-label="季节切换"
      className={cn("flex items-center gap-0.5 rounded-full border border-border p-0.5", className)}
    >
      {SEASONS.map(({ key, label, hint }) => {
        const active = season === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => setSeason(key)}
            aria-pressed={active}
            title={`${label}季 · ${hint}`}
            className={cn(
              "relative rounded-full px-2.5 py-1 text-xs transition-colors",
              active ? "font-semibold text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId="season-pill"
                className="absolute inset-0 -z-10 rounded-full bg-primary/15"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            {label}
          </button>
        );
      })}
    </div>
  );
}
