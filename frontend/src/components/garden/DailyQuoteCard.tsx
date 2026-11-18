import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { RefreshCw, Sparkles } from "lucide-react";

import { getTodayQuote, refreshQuote, type Quote } from "@/lib/api";
import { cn } from "@/lib/utils";

/** 右上角状态徽章：今日进度 / 循环提示 */
function QuoteChip({ quote }: { quote: Quote }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium",
        quote.cycling ? "border-primary/40 bg-primary/10 text-primary" : "border-border bg-secondary/60 text-muted-foreground",
      )}
    >
      <Sparkles size={11} />
      {quote.cycling ? `今日 ${quote.total} 条 · 轮换中` : `今日 ${quote.total}/${quote.max_per_day} 条`}
    </span>
  );
}

/**
 * 每日一言：每天自动生成一条正能量名言（大模型优先，内置语料兜底）。
 * 点刷新换一条：不足 5 条生成新的，集满 5 条后循环轮换。
 */
export function DailyQuoteCard({ className = "" }: { className?: string }) {
  const qc = useQueryClient();
  const { data: quote, isError } = useQuery({
    queryKey: ["quote"],
    queryFn: getTodayQuote,
    staleTime: Infinity, // 当天内不重拉，刷新只走 mutation
  });

  const refresh = useMutation({
    mutationFn: refreshQuote,
    onSuccess: (data) => qc.setQueryData(["quote"], data),
  });

  const busy = refresh.isPending;

  return (
    <div
      className={cn(
        "relative flex items-center gap-4 overflow-hidden rounded-2xl border border-border bg-card px-5 py-4 sm:px-6",
        className,
      )}
    >
      {/* 花瓣色的呼吸光晕底 */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(120% 160% at 88% 50%, var(--gh-bloom-soft) 0%, transparent 55%)" }}
      />

      <div className="relative min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          <p className="text-[10px] font-semibold tracking-[0.32em] text-muted-foreground">DAILY · 今日一言</p>
          {quote && <QuoteChip quote={quote} />}
        </div>

        <p
          key={quote?.content ?? "empty"}
          className="font-display gh-quote-in mt-2 truncate text-lg font-semibold tracking-wide md:text-xl"
          title={quote?.content}
        >
          {isError ? "今天也要好好长大呀。" : quote ? quote.content : "园丁正在翻语料……"}
        </p>

        <p className="mt-1 truncate text-xs text-muted-foreground">
          {quote?.source ? `—— ${quote.source}` : "—— 暖房园丁"}
          {quote && <span className="ml-2 opacity-70">· {quote.from_ai ? "AI 生成" : "暖房语料"}</span>}
        </p>
      </div>

      <motion.button
        type="button"
        onClick={() => refresh.mutate()}
        disabled={busy || isError}
        whileHover={{ rotate: busy ? 0 : 12, scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        aria-label="换一句"
        title={quote?.cycling ? "今日已集满 5 条，点按在 5 条间轮换" : "再生成一句"}
        className="relative grid h-11 w-11 flex-none place-items-center rounded-full border border-border bg-background text-primary transition-colors hover:bg-secondary disabled:opacity-60"
      >
        <RefreshCw size={17} className={busy ? "animate-spin" : undefined} />
      </motion.button>
    </div>
  );
}
