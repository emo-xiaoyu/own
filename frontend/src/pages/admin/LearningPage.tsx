import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpenCheck,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Loader2,
  NotebookPen,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";

import { MarkdownView } from "@/components/MarkdownView";
import { api, errMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Flashcard {
  q: string;
  a: string;
  mastered: boolean;
  interval_days?: number;
  next_review_at?: string;
  reviews?: number;
}

interface LearningItem {
  id: number;
  title: string;
  source_url: string;
  source_type: string;
  status: string;
  mastery: number;
  summary_md: string;
  flashcards: Flashcard[];
  tags: string[];
  created_at: string;
  updated_at: string;
}

export function LearningPage() {
  const qc = useQueryClient();
  const [topicInput, setTopicInput] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [flippedIdx, setFlippedIdx] = useState<Record<number, boolean>>({});
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const { data: items = [] } = useQuery({
    queryKey: ["learning-items"],
    queryFn: async () => (await api.get<LearningItem[]>("/learning")).data,
  });

  useEffect(() => {
    if (selectedId === null && items.length > 0) {
      setSelectedId(items[0].id);
    } else if (selectedId !== null && !items.some((i) => i.id === selectedId)) {
      setSelectedId(items[0]?.id ?? null);
    }
  }, [items, selectedId]);

  useEffect(() => {
    setFlippedIdx({});
    setNotice(null);
  }, [selectedId]);

  const analyze = useMutation({
    mutationFn: (topic_or_url: string) =>
      api.post<LearningItem>("/learning/analyze", { topic_or_url }),
    onSuccess: (resp) => {
      qc.invalidateQueries({ queryKey: ["learning-items"] });
      setTopicInput("");
      setSelectedId(resp.data.id);
    },
  });

  const updateItem = useMutation({
    mutationFn: ({ id, flashcards }: { id: number; flashcards: Flashcard[] }) =>
      api.patch<LearningItem>(`/learning/${id}`, { flashcards }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["learning-items"] });
    },
  });

  const reviewCard = useMutation({
    mutationFn: ({
      id,
      card_index,
      rating,
    }: {
      id: number;
      card_index: number;
      rating: "again" | "good" | "easy";
    }) => api.post<LearningItem>(`/learning/${id}/review-card`, { card_index, rating }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["learning-items"] });
      qc.invalidateQueries({ queryKey: ["workbench-overview"] });
    },
  });

  const saveToNote = useMutation({
    mutationFn: (id: number) =>
      api.post<{ note_id: number; title: string; message: string }>(`/learning/${id}/to-note`),
    onSuccess: (resp) => {
      setNotice({ ok: true, text: resp.data.message });
      qc.invalidateQueries({ queryKey: ["notes"] });
      qc.invalidateQueries({ queryKey: ["workbench-overview"] });
    },
    onError: (e) => setNotice({ ok: false, text: errMessage(e) }),
  });

  const deleteItem = useMutation({
    mutationFn: (id: number) => api.delete(`/learning/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["learning-items"] });
    },
  });

  const current = items.find((i) => i.id === selectedId) ?? null;

  const onAnalyze = (e: FormEvent) => {
    e.preventDefault();
    const val = topicInput.trim();
    if (!val) return;
    analyze.mutate(val);
  };

  const toggleMastered = (idx: number) => {
    if (!current) return;
    const nextCards = current.flashcards.map((c, i) =>
      i === idx ? { ...c, mastered: !c.mastered } : c,
    );
    updateItem.mutate({ id: current.id, flashcards: nextCards });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <GraduationCap size={23} className="text-primary" />
          学习空间 · AI 拆解与闪卡
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          输入任何想学的新主题或粘贴一篇文章/文档 URL，Kora 会自动拆解学习路线并生成可翻转的自测记忆闪卡。
        </p>
      </div>

      {/* 输入主题或 URL */}
      <form
        onSubmit={onAnalyze}
        className="flex flex-wrap gap-2.5 rounded-2xl border border-border bg-card p-4 shadow-2xs"
      >
        <input
          value={topicInput}
          onChange={(e) => setTopicInput(e.target.value)}
          placeholder="输入新主题（例如：LangGraph 多 Agent 状态机）或粘贴文章链接 https://…"
          className="min-w-[240px] flex-1 rounded-xl border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
        <button
          type="submit"
          disabled={analyze.isPending || !topicInput.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/20 hover:opacity-90 disabled:opacity-50"
        >
          {analyze.isPending ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              正在拆解…
            </>
          ) : (
            <>
              <Sparkles size={14} />
              AI 拆解学习
            </>
          )}
        </button>
      </form>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 py-16 text-center">
          <BookOpenCheck size={32} className="mx-auto text-muted-foreground/50" />
          <p className="mt-3 text-sm font-medium">学习空间还是空的</p>
          <p className="mt-1 text-xs text-muted-foreground">
            在上方输入一个想攻克的技术主题或网页链接，立刻开始系统学习。
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* 左侧学习列表 */}
          <div className="space-y-2 lg:col-span-4">
            {items.map((item) => {
              const active = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={cn(
                    "w-full rounded-2xl border p-4 text-left transition-all",
                    active
                      ? "border-primary bg-primary/5 shadow-xs"
                      : "border-border bg-card hover:border-primary/30",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{item.title}</span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        item.mastery === 100
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400",
                      )}
                    >
                      {item.mastery}%
                    </span>
                  </div>
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${item.mastery}%` }}
                    />
                  </div>
                  {item.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {item.tags.slice(0, 3).map((t) => (
                        <span
                          key={t}
                          className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* 右侧：结构化教程 + 交互闪卡 */}
          {current && (
            <div className="space-y-5 lg:col-span-8">
              <div className="rounded-2xl border border-border bg-card p-6">
                <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
                  <div>
                    <h2 className="text-lg font-bold">{current.title}</h2>
                    {current.source_url && (
                      <a
                        href={current.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                      >
                        <ExternalLink size={12} />
                        查看原始链接
                      </a>
                    )}
                  </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => saveToNote.mutate(current.id)}
                        disabled={saveToNote.isPending}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/20 disabled:opacity-50 dark:text-emerald-300"
                      >
                        <NotebookPen size={13} />
                        {saveToNote.isPending ? "沉淀中…" : "沉淀为 RAG 笔记"}
                      </button>
                      <button
                        onClick={() => deleteItem.mutate(current.id)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 size={14} />
                        删除
                      </button>
                    </div>
                </div>

                {notice && (
                  <p
                    className={cn(
                      "mt-3 rounded-lg px-3 py-2 text-xs",
                      notice.ok
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "bg-destructive/10 text-destructive",
                    )}
                  >
                    {notice.text}
                  </p>
                )}

                <div className="prose prose-sm dark:prose-invert mt-5 max-w-none">
                  <MarkdownView content={current.summary_md} />
                </div>
              </div>

              {/* 交互式翻转记忆闪卡 */}
              <div className="rounded-2xl border border-border bg-card p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold">自测记忆闪卡（点击翻转 · 支持间隔重复排期）</h3>
                    <p className="text-[11px] text-muted-foreground">
                      已掌握 {current.flashcards.filter((c) => c.mastered).length} /{" "}
                      {current.flashcards.length} 张 · 当前掌握度 {current.mastery}%
                    </p>
                  </div>
                  <button
                    onClick={() => setFlippedIdx({})}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-[11px] text-muted-foreground hover:bg-muted"
                  >
                    <RotateCcw size={12} />
                    全部翻回
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {current.flashcards.map((card, idx) => {
                    const flipped = Boolean(flippedIdx[idx]);
                    return (
                      <div
                        key={idx}
                        onClick={() =>
                          setFlippedIdx((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className={cn(
                          "cursor-pointer rounded-xl border p-4 transition-all",
                          card.mastered
                            ? "border-emerald-500/40 bg-emerald-500/5"
                            : flipped
                              ? "border-primary/50 bg-primary/5"
                              : "border-border bg-background hover:border-primary/30",
                        )}
                      >
                        <div className="flex items-center justify-between text-[10px] font-semibold uppercase text-muted-foreground">
                          <span>
                            {flipped ? "答案解析" : `问题 #${idx + 1}`}
                            {card.next_review_at ? ` · 下次 ${card.next_review_at}` : ""}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleMastered(idx);
                            }}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors",
                              card.mastered
                                ? "bg-emerald-500 text-white"
                                : "bg-muted text-muted-foreground hover:bg-emerald-500/20 hover:text-emerald-600",
                            )}
                          >
                            <CheckCircle2 size={11} />
                            {card.mastered ? "已掌握" : "标记掌握"}
                          </button>
                        </div>
                        <p className="mt-2.5 text-sm leading-relaxed text-foreground">
                          {flipped ? card.a : card.q}
                        </p>
                        {flipped && (
                          <div
                            className="mt-3 flex items-center gap-1.5 border-t border-border/60 pt-2.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span className="text-[10px] text-muted-foreground">复习评分：</span>
                            <button
                              type="button"
                              onClick={() =>
                                reviewCard.mutate({ id: current.id, card_index: idx, rating: "again" })
                              }
                              className="rounded-md bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
                            >
                              重来
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                reviewCard.mutate({ id: current.id, card_index: idx, rating: "good" })
                              }
                              className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-[10px] font-medium text-indigo-600 hover:bg-indigo-500/20 dark:text-indigo-300"
                            >
                              记住了
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                reviewCard.mutate({ id: current.id, card_index: idx, rating: "easy" })
                              }
                              className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                            >
                              很熟练
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
