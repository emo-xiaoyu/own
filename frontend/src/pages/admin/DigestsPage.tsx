import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";

import { MarkdownView } from "@/components/MarkdownView";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

interface DigestItem {
  id: number;
  kind: "daily" | "weekly" | "custom";
  title: string;
  period_start: string;
  period_end: string;
  summary_md: string;
  stats: {
    notes_updated?: number;
    todos_completed?: number;
    todos_pending?: number;
    project_tasks_active?: number;
    learning_items?: number;
    days?: number;
  };
  created_at: string;
}

export function DigestsPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { data: digests = [] } = useQuery({
    queryKey: ["digests"],
    queryFn: async () => (await api.get<DigestItem[]>("/digests")).data,
  });

  useEffect(() => {
    if (selectedId === null && digests.length > 0) {
      setSelectedId(digests[0].id);
    } else if (selectedId !== null && !digests.some((d) => d.id === selectedId)) {
      setSelectedId(digests[0]?.id ?? null);
    }
  }, [digests, selectedId]);

  const generate = useMutation({
    mutationFn: (payload: { kind: "daily" | "weekly"; days: number }) =>
      api.post<DigestItem>("/digests/generate", payload),
    onSuccess: (resp) => {
      qc.invalidateQueries({ queryKey: ["digests"] });
      setSelectedId(resp.data.id);
    },
  });

  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/digests/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["digests"] });
    },
  });

  const current = digests.find((d) => d.id === selectedId) ?? null;

  return (
    <div className="space-y-6">
      {/* 顶部标题与一键生成按钮 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Sparkles size={22} className="text-primary" />
            自动复盘总结
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            自动汇总你的笔记、待办完成情况、项目看板推进与学习记录，一键提炼每日/每周行动复盘。
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => generate.mutate({ kind: "daily", days: 1 })}
            disabled={generate.isPending}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/20 hover:opacity-90 disabled:opacity-50"
          >
            {generate.isPending ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            生成今日复盘
          </button>
          <button
            onClick={() => generate.mutate({ kind: "weekly", days: 7 })}
            disabled={generate.isPending}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:border-primary/40 disabled:opacity-50"
          >
            <CalendarDays size={14} className="text-indigo-500" />
            生成本周复盘
          </button>
        </div>
      </div>

      {digests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 py-16 text-center">
          <Sparkles size={32} className="mx-auto text-muted-foreground/50" />
          <p className="mt-3 text-sm font-medium">还没有生成过复盘报告</p>
          <p className="mt-1 text-xs text-muted-foreground">
            点击上方「生成今日复盘」或「生成本周复盘」，让 Kora 帮你自动盘点记录与待办。
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* 左侧历史复盘列表 */}
          <div className="space-y-2 lg:col-span-4">
            {digests.map((d) => {
              const active = d.id === selectedId;
              return (
                <button
                  key={d.id}
                  onClick={() => setSelectedId(d.id)}
                  className={cn(
                    "w-full rounded-2xl border p-4 text-left transition-all",
                    active
                      ? "border-primary bg-primary/5 shadow-xs"
                      : "border-border bg-card hover:border-primary/30",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                      {d.kind === "weekly" ? "周报" : "日报"}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {d.created_at.slice(0, 16).replace("T", " ")}
                    </span>
                  </div>
                  <div className="mt-2 text-sm font-semibold text-foreground">{d.title}</div>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                    <span>笔记 {d.stats.notes_updated ?? 0}</span>
                    <span>·</span>
                    <span>已完成 {d.stats.todos_completed ?? 0}</span>
                    <span>·</span>
                    <span>项目 {d.stats.project_tasks_active ?? 0}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 右侧复盘正文 */}
          {current && (
            <div className="rounded-2xl border border-border bg-card p-6 lg:col-span-8">
              <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
                <div>
                  <h2 className="text-lg font-bold">{current.title}</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    统计周期：{current.period_start.slice(0, 10)} ~ {current.period_end.slice(0, 10)}
                  </p>
                </div>
                <button
                  onClick={() => remove.mutate(current.id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 size={14} />
                  删除
                </button>
              </div>

              {/* 统计指标条 */}
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-muted/50 p-3">
                  <div className="text-[11px] text-muted-foreground">更新笔记</div>
                  <div className="mt-0.5 text-xl font-bold">{current.stats.notes_updated ?? 0}</div>
                </div>
                <div className="rounded-xl bg-muted/50 p-3">
                  <div className="text-[11px] text-muted-foreground">完成待办</div>
                  <div className="mt-0.5 text-xl font-bold text-emerald-500">
                    {current.stats.todos_completed ?? 0}
                  </div>
                </div>
                <div className="rounded-xl bg-muted/50 p-3">
                  <div className="text-[11px] text-muted-foreground">推进项目</div>
                  <div className="mt-0.5 text-xl font-bold text-indigo-500">
                    {current.stats.project_tasks_active ?? 0}
                  </div>
                </div>
                <div className="rounded-xl bg-muted/50 p-3">
                  <div className="text-[11px] text-muted-foreground">学习条目</div>
                  <div className="mt-0.5 text-xl font-bold text-amber-500">
                    {current.stats.learning_items ?? 0}
                  </div>
                </div>
              </div>

              <div className="prose prose-sm dark:prose-invert mt-6 max-w-none">
                <MarkdownView content={current.summary_md} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
