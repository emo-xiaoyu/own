import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Bot,
  Brain,
  Code2,
  CornerDownLeft,
  FileText,
  Film,
  FolderKanban,
  GraduationCap,
  HardDrive,
  LayoutDashboard,
  ListTodo,
  Loader2,
  Mail,
  NotebookPen,
  PlusCircle,
  Search,
  Settings,
  Smartphone,
  Sparkles,
  X,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  errMessage,
  quickCapture,
  searchWorkbench,
  type QuickCaptureKind,
  type SearchHit,
} from "@/lib/api";
import { cn } from "@/lib/utils";

const OPEN_EVENT = "kora:open-command-palette";

export function openCommandPalette(initialTab: "search" | "capture" = "search") {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { tab: initialTab } }));
}

interface NavAction {
  id: string;
  label: string;
  hint: string;
  route: string;
  keywords: string;
  icon: LucideIcon;
}

const NAV_ACTIONS: NavAction[] = [
  { id: "nav-overview", label: "总览 · Command Center", hint: "Overview", route: "/admin", keywords: "dashboard overview 总览 首页", icon: LayoutDashboard },
  { id: "nav-mail", label: "邮箱中心 · 聚合收件箱", hint: "Mail", route: "/admin/mail", keywords: "mail email inbox gmail qq 163 outlook 邮箱 邮件 收件箱", icon: Mail },
  { id: "nav-chat", label: "Bot 指挥台", hint: "Agents", route: "/admin/chat", keywords: "bot chat ai 对话 助手", icon: Bot },
  { id: "nav-projects", label: "项目管理看板", hint: "Kanban", route: "/admin/projects", keywords: "project kanban 项目 看板", icon: FolderKanban },
  { id: "nav-coding", label: "编码 Agent", hint: "Code", route: "/admin/coding", keywords: "code claude git pr 编码 开发", icon: Code2 },
  { id: "nav-vault", label: "云端中转站 · 剪贴板/文件", hint: "Vault", route: "/admin/vault", keywords: "vault file clipboard bookmark 中转站 剪贴板 文件 书签 网盘", icon: HardDrive },
  { id: "nav-digests", label: "复盘总结", hint: "Digest", route: "/admin/digests", keywords: "digest daily weekly 复盘 日报 周报", icon: Sparkles },
  { id: "nav-learning", label: "学习空间", hint: "Learn", route: "/admin/learning", keywords: "learn flashcard 学习 闪卡", icon: GraduationCap },
  { id: "nav-media", label: "创作画室", hint: "Media", route: "/admin/media", keywords: "media image video ffmpeg 画室 图片 视频", icon: Film },
  { id: "nav-notes", label: "笔记知识库", hint: "Notes", route: "/admin/notes", keywords: "note rag knowledge 笔记 知识库", icon: NotebookPen },
  { id: "nav-todos", label: "任务待办", hint: "Tasks", route: "/admin/todos", keywords: "todo task 待办 清单", icon: ListTodo },
  { id: "nav-posts", label: "文章发布", hint: "Posts", route: "/admin/posts", keywords: "blog post 文章 博客", icon: FileText },
  { id: "nav-settings", label: "系统与 Bot 设置", hint: "Settings", route: "/admin/settings", keywords: "settings config cron webhook token backup 设置 自动化 推送 备份", icon: Settings },
  { id: "nav-mobile", label: "手机 H5 指挥台", hint: "/m", route: "/m", keywords: "mobile h5 手机 移动端", icon: Smartphone },
];

const HIT_ICONS: Record<SearchHit["kind"], LucideIcon> = {
  note: NotebookPen,
  todo: ListTodo,
  project: FolderKanban,
  project_task: FolderKanban,
  coding: Code2,
  learning: GraduationCap,
  digest: Sparkles,
  post: FileText,
  vault: HardDrive,
  mail: Mail,
};

const CAPTURE_KINDS: Array<{ id: QuickCaptureKind; label: string; placeholder: string; icon: LucideIcon }> = [
  { id: "note", label: "笔记", placeholder: "输入灵感、片段或资料，回车直接入知识库…", icon: NotebookPen },
  { id: "todo", label: "待办", placeholder: "输入要做的事情，回车添加待办…", icon: ListTodo },
  { id: "project_task", label: "项目任务", placeholder: "输入看板任务，默认挂入最近活跃项目…", icon: FolderKanban },
  { id: "learning", label: "学习", placeholder: "输入新主题或粘贴网页 URL，加入学习队列…", icon: GraduationCap },
  { id: "memory", label: "长期记忆", placeholder: "告诉 Kora 一条长期事实、偏好或计划…", icon: Brain },
];

export function CommandPalette() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"search" | "capture">("search");
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);

  // Quick capture state
  const [captureKind, setCaptureKind] = useState<QuickCaptureKind>("note");
  const [captureTitle, setCaptureTitle] = useState("");
  const [captureContent, setCaptureContent] = useState("");
  const [capturePriority, setCapturePriority] = useState(1);
  const [captureFeedback, setCaptureFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const captureInputRef = useRef<HTMLInputElement>(null);

  // 全局 Cmd+K / Ctrl+K 快捷键 & 自定义事件打开
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => {
          const next = !prev;
          if (next) {
            setTab("search");
            setCaptureFeedback(null);
          }
          return next;
        });
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    const onCustomOpen = (e: Event) => {
      const detail = (e as CustomEvent<{ tab?: "search" | "capture" }>).detail;
      setTab(detail?.tab ?? "search");
      setCaptureFeedback(null);
      setOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_EVENT, onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_EVENT, onCustomOpen);
    };
  }, [open]);

  // 切换焦点
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      if (tab === "search") searchInputRef.current?.focus();
      else captureInputRef.current?.focus();
    }, 20);
    return () => window.clearTimeout(timer);
  }, [open, tab]);

  // 防抖全局搜索
  useEffect(() => {
    if (!open || tab !== "search") return;
    const q = query.trim();
    if (!q) {
      setHits([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await searchWorkbench(q, 20);
        if (!cancelled) setHits(res);
      } catch {
        if (!cancelled) setHits([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, open, tab]);

  const filteredNavs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NAV_ACTIONS;
    return NAV_ACTIONS.filter(
      (n) =>
        n.label.toLowerCase().includes(q) ||
        n.hint.toLowerCase().includes(q) ||
        n.keywords.toLowerCase().includes(q),
    );
  }, [query]);

  // 统一可选项列表，供键盘上下移动
  const selectableItems = useMemo(() => {
    const list: Array<
      | { type: "hit"; hit: SearchHit }
      | { type: "nav"; nav: NavAction }
      | { type: "switch-capture" }
    > = [];
    for (const hit of hits) list.push({ type: "hit", hit });
    for (const nav of filteredNavs) list.push({ type: "nav", nav });
    if (query.trim()) list.push({ type: "switch-capture" });
    return list;
  }, [hits, filteredNavs, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query, hits.length, tab]);

  const runSelection = (idx: number) => {
    const item = selectableItems[idx];
    if (!item) return;
    if (item.type === "hit") {
      setOpen(false);
      navigate(item.hit.route);
    } else if (item.type === "nav") {
      setOpen(false);
      navigate(item.nav.route);
    } else {
      setCaptureTitle(query.trim());
      setTab("capture");
    }
  };

  const captureMutation = useMutation({
    mutationFn: () =>
      quickCapture({
        kind: captureKind,
        title: captureTitle.trim(),
        content: captureContent.trim(),
        priority: capturePriority,
      }),
    onSuccess: (res) => {
      setCaptureTitle("");
      setCaptureContent("");
      setCaptureFeedback({ kind: "ok", text: res.message });
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["learning"] });
      queryClient.invalidateQueries({ queryKey: ["workbench-memories"] });
    },
    onError: (e) => setCaptureFeedback({ kind: "err", text: errMessage(e) }),
  });

  const handleCaptureSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!captureTitle.trim() && !captureContent.trim()) return;
    setCaptureFeedback(null);
    captureMutation.mutate();
  };

  if (!open) return null;

  const activeCaptureMeta = CAPTURE_KINDS.find((k) => k.id === captureKind) ?? CAPTURE_KINDS[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[10vh] backdrop-blur-xs"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Kora 全局指令面板"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部模式切换 */}
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <div className="flex items-center gap-1 rounded-lg bg-muted/60 p-1">
            <button
              type="button"
              onClick={() => setTab("search")}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors",
                tab === "search" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Search size={13} />
              全局搜索与跳转
            </button>
            <button
              type="button"
              onClick={() => setTab("capture")}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors",
                tab === "capture" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <PlusCircle size={13} />
              云端速记收件箱
            </button>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="关闭指令面板"
          >
            <X size={16} />
          </button>
        </div>

        {tab === "search" ? (
          <div>
            <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
              <Search size={17} className="shrink-0 text-muted-foreground" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSelectedIdx((i) => Math.min(i + 1, Math.max(0, selectableItems.length - 1)));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSelectedIdx((i) => Math.max(0, i - 1));
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    runSelection(selectedIdx);
                  }
                }}
                placeholder="搜索笔记、待办、项目、编码任务、学习空间、复盘、文章或模块名称…"
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              {searching && <Loader2 size={15} className="shrink-0 animate-spin text-muted-foreground" />}
            </div>

            <div className="max-h-[56vh] overflow-y-auto p-2">
              {hits.length > 0 && (
                <div className="mb-2">
                  <p className="px-2.5 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground">
                    跨模块检索结果 ({hits.length})
                  </p>
                  {hits.map((hit, idx) => {
                    const Icon = HIT_ICONS[hit.kind] ?? FileText;
                    const active = selectedIdx === idx;
                    return (
                      <button
                        key={`${hit.kind}-${hit.id}`}
                        type="button"
                        onMouseEnter={() => setSelectedIdx(idx)}
                        onClick={() => runSelection(idx)}
                        className={cn(
                          "flex w-full items-start gap-3 rounded-lg px-2.5 py-2 text-left transition-colors",
                          active ? "bg-primary/10 text-foreground" : "hover:bg-muted/70",
                        )}
                      >
                        <Icon size={16} className="mt-0.5 shrink-0 text-primary" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium">{hit.title}</span>
                            <Badge variant="secondary" className="shrink-0 text-[10px]">
                              {hit.badge}
                            </Badge>
                          </div>
                          {hit.snippet && (
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">{hit.snippet}</p>
                          )}
                        </div>
                        {active && <CornerDownLeft size={14} className="mt-1 shrink-0 text-primary" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {filteredNavs.length > 0 && (
                <div>
                  <p className="px-2.5 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground">
                    工作台模块直达
                  </p>
                  {filteredNavs.map((nav, navIdx) => {
                    const globalIdx = hits.length + navIdx;
                    const active = selectedIdx === globalIdx;
                    const Icon = nav.icon;
                    return (
                      <button
                        key={nav.id}
                        type="button"
                        onMouseEnter={() => setSelectedIdx(globalIdx)}
                        onClick={() => runSelection(globalIdx)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors",
                          active ? "bg-primary/10 text-foreground" : "hover:bg-muted/70",
                        )}
                      >
                        <Icon size={16} className="shrink-0 text-muted-foreground" />
                        <span className="flex-1 text-sm">{nav.label}</span>
                        <span className="text-[11px] text-muted-foreground">{nav.hint}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {query.trim() && (
                <div className="mt-1 border-t border-border pt-1">
                  {(() => {
                    const capIdx = hits.length + filteredNavs.length;
                    const active = selectedIdx === capIdx;
                    return (
                      <button
                        type="button"
                        onMouseEnter={() => setSelectedIdx(capIdx)}
                        onClick={() => runSelection(capIdx)}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                          active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted/70",
                        )}
                      >
                        <PlusCircle size={15} />
                        <span>把「{query.trim()}」快速存入云端收件箱…</span>
                      </button>
                    );
                  })()}
                </div>
              )}

              {!searching && query.trim() && hits.length === 0 && filteredNavs.length === 0 && (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  未命中已有内容，按回车可直接速记保存
                </p>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-border bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">
              <span>↑↓ 选择 · Enter 打开 · Esc 关闭</span>
              <span>快捷键 ⌘K / Ctrl+K</span>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCaptureSubmit} className="space-y-3 p-4">
            <div className="flex flex-wrap gap-1.5">
              {CAPTURE_KINDS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setCaptureKind(id);
                    setCaptureFeedback(null);
                  }}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                    captureKind === id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon size={13} />
                  {label}
                </button>
              ))}
            </div>

            <input
              ref={captureInputRef}
              type="text"
              value={captureTitle}
              onChange={(e) => setCaptureTitle(e.target.value)}
              placeholder={activeCaptureMeta.placeholder}
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />

            {(captureKind === "note" || captureKind === "todo" || captureKind === "project_task") && (
              <textarea
                rows={3}
                value={captureContent}
                onChange={(e) => setCaptureContent(e.target.value)}
                placeholder="补充正文、Markdown 笔记或备注（可选）…"
                className="w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              {(captureKind === "todo" || captureKind === "project_task") ? (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span>优先级：</span>
                  {[
                    { v: 0, label: "低" },
                    { v: 1, label: "中" },
                    { v: 2, label: "高" },
                  ].map((p) => (
                    <button
                      key={p.v}
                      type="button"
                      onClick={() => setCapturePriority(p.v)}
                      className={cn(
                        "rounded-md px-2 py-0.5 text-xs",
                        capturePriority === p.v
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">
                  保存后将同步到工作台，笔记会自动更新 RAG 索引
                </span>
              )}

              <button
                type="submit"
                disabled={captureMutation.isPending || (!captureTitle.trim() && !captureContent.trim())}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {captureMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                存入云端
              </button>
            </div>

            {captureFeedback && (
              <p
                className={cn(
                  "rounded-lg px-3 py-2 text-xs",
                  captureFeedback.kind === "ok"
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "bg-destructive/10 text-destructive",
                )}
              >
                {captureFeedback.text}
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
