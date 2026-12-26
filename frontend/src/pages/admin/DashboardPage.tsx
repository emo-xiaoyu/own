import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { animate } from "animejs";
import {
  Bot,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Code2,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  ListTodo,
  Loader2,
  Mail,
  NotebookPen,
  Search,
  Send,
  Sparkles,
  Sprout,
  Trash2,
  type LucideIcon,
} from "lucide-react";

import { openCommandPalette } from "@/components/CommandPalette";
import { GardenBeds } from "@/components/garden/GardenBeds";
import { MarkdownView } from "@/components/MarkdownView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import {
  api,
  deleteMemory,
  errMessage,
  getWorkbenchOverview,
  quickCapture,
  type Note,
  type QuickCaptureKind,
} from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Anime.js 数字滚动 */
function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const state = { v: 0 };
    const animation = animate(state, {
      v: value,
      duration: 700,
      ease: "outQuad",
      onUpdate: () => {
        if (ref.current) ref.current.textContent = String(Math.round(state.v));
      },
    });
    return () => {
      animation.pause();
    };
  }, [value]);

  return <span ref={ref}>{value}</span>;
}

function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  to,
  accent,
}: {
  label: string;
  value: number | null;
  hint?: string;
  icon: LucideIcon;
  to: string;
  accent: string;
}) {
  return (
    <Link to={to}>
      <Card className="transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md hover:shadow-primary/10">
        <CardContent className="flex items-center gap-3.5 p-4">
          <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", accent)}>
            <Icon size={19} />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="font-display text-2xl font-bold leading-tight">
              {value === null ? "…" : <CountUp value={value} />}
            </p>
            {hint && <p className="truncate text-[11px] text-muted-foreground">{hint}</p>}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

const CAPTURE_OPTIONS: Array<{ id: QuickCaptureKind; label: string; placeholder: string }> = [
  { id: "note", label: "记笔记", placeholder: "输入一条灵感、资料或想法，回车直接存入知识库…" },
  { id: "todo", label: "建待办", placeholder: "输入待办事项，回车加入任务清单…" },
  { id: "project_task", label: "项目卡", placeholder: "输入项目任务，自动添加到最近活跃项目看板…" },
  { id: "learning", label: "加学习", placeholder: "输入新概念或粘贴文章链接，加入学习空间…" },
  { id: "memory", label: "记偏好", placeholder: "写入一条长期记忆，让 Kora Bot 跨会话记住…" },
];

const CODING_STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  running: { label: "运行中", cls: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  queued: { label: "队列中", cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
  done: { label: "已完成", cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  failed: { label: "失败", cls: "bg-destructive/15 text-destructive" },
};

export function DashboardPage() {
  const queryClient = useQueryClient();
  const [captureKind, setCaptureKind] = useState<QuickCaptureKind>("note");
  const [captureText, setCaptureText] = useState("");
  const [captureMsg, setCaptureMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [showGarden, setShowGarden] = useState(false);

  const { data: overview } = useQuery({
    queryKey: ["workbench-overview"],
    queryFn: getWorkbenchOverview,
    refetchInterval: 30_000,
  });

  const { data: notes } = useQuery({
    queryKey: ["notes"],
    queryFn: async () => (await api.get<Note[]>("/notes")).data,
    enabled: showGarden,
  });

  const captureMutation = useMutation({
    mutationFn: () =>
      quickCapture({
        kind: captureKind,
        title: captureText.trim(),
        content: captureKind === "memory" ? captureText.trim() : "",
      }),
    onSuccess: (res) => {
      setCaptureText("");
      setCaptureMsg({ ok: true, text: res.message });
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["learning"] });
    },
    onError: (e) => setCaptureMsg({ ok: false, text: errMessage(e) }),
  });

  const toggleTodoMutation = useMutation({
    mutationFn: async (todoId: number) => {
      await api.patch(`/todos/${todoId}`, { done: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
      queryClient.invalidateQueries({ queryKey: ["todos"] });
    },
  });

  const digestMutation = useMutation({
    mutationFn: async () => (await api.post("/digests/generate", { kind: "daily", days: 1 })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
      queryClient.invalidateQueries({ queryKey: ["digests"] });
    },
  });

  const deleteMemMutation = useMutation({
    mutationFn: deleteMemory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
      queryClient.invalidateQueries({ queryKey: ["workbench-memories"] });
    },
  });

  const handleCapture = (e: FormEvent) => {
    e.preventDefault();
    if (!captureText.trim()) return;
    setCaptureMsg(null);
    captureMutation.mutate();
  };

  const today = new Date().toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  const counts = overview?.counts;
  const activeOption = CAPTURE_OPTIONS.find((o) => o.id === captureKind) ?? CAPTURE_OPTIONS[0];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="CORE · COMMAND CENTER"
        title="云端工作台总览"
        description={`${today} · 统一聚合项目推进、编码 Agent、知识沉淀与长期记忆态势。`}
        icon={LayoutDashboard}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => openCommandPalette("search")}
              className="gap-1.5"
            >
              <Search size={14} />
              全局搜索
              <kbd className="ml-1 rounded border border-border bg-muted px-1 py-0.5 font-mono text-[10px]">
                ⌘K
              </kbd>
            </Button>
            <Link to="/admin/chat">
              <Button variant="outline" size="sm" className="gap-1.5">
                <Bot size={14} />
                Bot 指挥台
              </Button>
            </Link>
            <Link to="/admin/coding">
              <Button size="sm" className="gap-1.5">
                <Code2 size={14} />
                编码 Agent
              </Button>
            </Link>
          </>
        }
      />

      {/* 云端速记收件箱 */}
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {CAPTURE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setCaptureKind(opt.id);
                    setCaptureMsg(null);
                  }}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                    captureKind === opt.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/70 text-muted-foreground hover:text-foreground",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-muted-foreground">云端统一收件箱 · 秒级入库</span>
          </div>

          <form onSubmit={handleCapture} className="flex gap-2">
            <input
              type="text"
              value={captureText}
              onChange={(e) => setCaptureText(e.target.value)}
              placeholder={activeOption.placeholder}
              className="flex-1 rounded-xl border border-input bg-background px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
            <Button
              type="submit"
              disabled={captureMutation.isPending || !captureText.trim()}
              className="shrink-0 gap-1.5"
            >
              {captureMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              存入
            </Button>
          </form>

          {captureMsg && (
            <p
              className={cn(
                "text-xs",
                captureMsg.ok ? "text-emerald-600 dark:text-emerald-400" : "text-destructive",
              )}
            >
              {captureMsg.text}
            </p>
          )}
        </CardContent>
      </Card>

      {/* 6 项核心态势指标 */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile
          label="活跃项目"
          value={counts ? counts.projects_active : null}
          hint={counts ? `${counts.project_tasks_open} 项待推进` : undefined}
          icon={FolderKanban}
          to="/admin/projects"
          accent="bg-primary/12 text-primary"
        />
        <StatTile
          label="待办事项"
          value={counts ? counts.todos_pending : null}
          hint={counts ? `共 ${counts.todos_total} 条` : undefined}
          icon={ListTodo}
          to="/admin/todos"
          accent="bg-amber-500/12 text-amber-600 dark:text-amber-300"
        />
        <StatTile
          label="编码 Agent"
          value={counts ? counts.coding_running : null}
          hint={counts ? `运行/队列 · 共 ${counts.coding_total}` : undefined}
          icon={Code2}
          to="/admin/coding"
          accent="bg-sky-500/12 text-sky-600 dark:text-sky-300"
        />
        <StatTile
          label="待复习闪卡"
          value={counts ? counts.flashcards_pending : null}
          hint={counts ? `${counts.learning_total} 个学习主题` : undefined}
          icon={GraduationCap}
          to="/admin/learning"
          accent="bg-teal-500/12 text-teal-600 dark:text-teal-300"
        />
        <StatTile
          label="笔记知识库"
          value={counts ? counts.notes : null}
          hint={counts ? `记忆 ${counts.memories} 条` : undefined}
          icon={NotebookPen}
          to="/admin/notes"
          accent="bg-emerald-500/12 text-emerald-600 dark:text-emerald-300"
        />
        <StatTile
          label="复盘与文章"
          value={counts ? counts.digests : null}
          hint={counts ? `文章 ${counts.posts_published} 发布 / ${counts.posts_draft} 草稿` : undefined}
          icon={Sparkles}
          to="/admin/digests"
          accent="bg-cyan-500/12 text-cyan-600 dark:text-cyan-300"
        />
      </div>

      {/* 主控双栏 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 左栏：执行与推进 */}
        <div className="space-y-6 lg:col-span-7">
          {/* 今日优先待办（支持直接勾选完成） */}
          <Card>
            <CardHeader className="flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ListTodo size={17} className="text-amber-500" />
                优先待办
              </CardTitle>
              <Link to="/admin/todos" className="text-xs text-primary hover:underline">
                管理全部
              </Link>
            </CardHeader>
            <CardContent>
              {!overview?.urgent_todos.length ? (
                <p className="py-5 text-center text-sm text-muted-foreground">
                  当前没有未完成待办，节奏很稳 ✨
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {overview.urgent_todos.map((todo) => (
                    <li key={todo.id} className="flex items-center justify-between gap-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => toggleTodoMutation.mutate(todo.id)}
                        disabled={toggleTodoMutation.isPending}
                        className="group flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        title="点击标记完成"
                      >
                        <Circle size={16} className="shrink-0 text-muted-foreground group-hover:hidden" />
                        <CheckCircle2 size={16} className="hidden shrink-0 text-emerald-500 group-hover:block" />
                        <span className="truncate text-sm">{todo.title}</span>
                      </button>
                      <div className="flex shrink-0 items-center gap-2">
                        {todo.priority === 2 && <Badge variant="destructive">急</Badge>}
                        {todo.priority === 0 && <Badge variant="secondary">缓</Badge>}
                        {todo.due_date && (
                          <span className="text-[11px] text-muted-foreground">
                            {formatDateTime(todo.due_date)}
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* 活跃项目进度 */}
          <Card>
            <CardHeader className="flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <FolderKanban size={17} className="text-primary" />
                活跃项目
              </CardTitle>
              <Link to="/admin/projects" className="text-xs text-primary hover:underline">
                进入看板
              </Link>
            </CardHeader>
            <CardContent>
              {!overview?.active_projects.length ? (
                <p className="py-5 text-center text-sm text-muted-foreground">
                  还没有活跃项目，去项目管理建一个目标吧
                </p>
              ) : (
                <div className="space-y-3">
                  {overview.active_projects.map((p) => (
                    <Link
                      key={p.id}
                      to="/admin/projects"
                      className="block rounded-xl border border-border p-3 transition-colors hover:border-primary/40 hover:bg-muted/30"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: p.color || "#2563eb" }}
                          />
                          <span className="truncate text-sm font-semibold">{p.name}</span>
                        </div>
                        <span className="shrink-0 text-xs font-medium text-muted-foreground">
                          {p.done_count}/{p.task_count} · {p.progress}%
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${p.progress}%`, backgroundColor: p.color || "#2563eb" }}
                        />
                      </div>
                      {p.repo_path && (
                        <p className="mt-1.5 truncate font-mono text-[11px] text-muted-foreground">
                          {p.repo_path}
                        </p>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 最近编码 Agent 任务 */}
          <Card>
            <CardHeader className="flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Code2 size={17} className="text-sky-500" />
                云端编码 Agent
              </CardTitle>
              <Link to="/admin/coding" className="text-xs text-primary hover:underline">
                打开编码台
              </Link>
            </CardHeader>
            <CardContent>
              {!overview?.recent_coding_tasks.length ? (
                <p className="py-5 text-center text-sm text-muted-foreground">
                  暂无编码任务，可在编码 Agent 或直接让 Bot 派发开发任务
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {overview.recent_coding_tasks.map((ct) => {
                    const meta = CODING_STATUS_BADGE[ct.status] ?? {
                      label: ct.status,
                      cls: "bg-muted text-muted-foreground",
                    };
                    return (
                      <li key={ct.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <Link
                            to="/admin/coding"
                            className="block truncate text-sm font-medium hover:text-primary"
                          >
                            {ct.title}
                          </Link>
                          {ct.workspace_path && (
                            <p className="truncate font-mono text-[11px] text-muted-foreground">
                              {ct.workspace_path}
                            </p>
                          )}
                        </div>
                        <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", meta.cls)}>
                          {meta.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* 右栏：邮箱动态、沉淀、学习与长期记忆 */}
        <div className="space-y-6 lg:col-span-5">
          {/* 统一邮箱收件箱动态 */}
          <Card>
            <CardHeader className="flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Mail size={17} className="text-primary" />
                聚合邮箱收件箱
                {(overview?.counts.mail_unread ?? 0) > 0 && (
                  <Badge className="bg-primary/15 text-[11px] text-primary">
                    {overview?.counts.mail_unread} 未读
                  </Badge>
                )}
              </CardTitle>
              <Link to="/admin/mail" className="text-xs text-primary hover:underline">
                进入邮箱中心
              </Link>
            </CardHeader>
            <CardContent>
              {!overview?.recent_mails?.length ? (
                <div className="flex items-center justify-between rounded-xl border border-dashed border-border px-3.5 py-3 text-xs text-muted-foreground">
                  <span>支持统一接入 Gmail · QQ · 网易 163 · Outlook</span>
                  <Link to="/admin/mail" className="font-medium text-primary hover:underline">
                    去接入 →
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-border/75">
                  {overview.recent_mails.slice(0, 4).map((m) => (
                    <li key={m.id} className="py-2">
                      <Link to="/admin/mail" className="group block">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-1.5 truncate text-xs font-medium text-foreground group-hover:text-primary">
                            {!m.is_read && (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                            )}
                            <span className="truncate">{m.subject}</span>
                          </span>
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {m.sender_name || m.sender_email}
                          </span>
                        </div>
                        {m.snippet && (
                          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                            {m.snippet}
                          </p>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* 最新复盘 */}
          <Card>
            <CardHeader className="flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles size={17} className="text-primary" />
                最新复盘
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => digestMutation.mutate()}
                  disabled={digestMutation.isPending}
                  className="h-7 gap-1 px-2.5 text-xs"
                >
                  {digestMutation.isPending && <Loader2 size={12} className="animate-spin" />}
                  生成今日复盘
                </Button>
                <Link to="/admin/digests" className="text-xs text-primary hover:underline">
                  全部
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {overview?.latest_digest ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{overview.latest_digest.title}</span>
                    <span>{formatDateTime(overview.latest_digest.created_at)}</span>
                  </div>
                  <div className="max-h-52 overflow-y-auto rounded-xl border border-border bg-muted/20 p-3 text-xs">
                    <MarkdownView content={overview.latest_digest.summary_md} />
                  </div>
                </div>
              ) : (
                <p className="py-5 text-center text-sm text-muted-foreground">
                  还没有复盘记录，点击右上角一键汇总今日工作台动态
                </p>
              )}
            </CardContent>
          </Card>

          {/* 学习空间 */}
          <Card>
            <CardHeader className="flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <GraduationCap size={17} className="text-teal-500" />
                学习空间
              </CardTitle>
              <Link to="/admin/learning" className="text-xs text-primary hover:underline">
                去复习
              </Link>
            </CardHeader>
            <CardContent>
              {!overview?.recent_learning.length ? (
                <p className="py-4 text-center text-sm text-muted-foreground">暂无学习条目</p>
              ) : (
                <div className="space-y-2.5">
                  {overview.recent_learning.map((item) => (
                    <div key={item.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="truncate font-medium">{item.title}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {item.mastery}%{item.pending_cards > 0 ? ` · ${item.pending_cards} 卡待学` : ""}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-teal-500 transition-all"
                          style={{ width: `${item.mastery}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Kora 长期记忆管理速览 */}
          <Card>
            <CardHeader className="flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Brain size={17} className="text-emerald-500" />
                Kora 长期记忆
              </CardTitle>
              <button
                type="button"
                onClick={() => openCommandPalette("capture")}
                className="text-xs text-primary hover:underline"
              >
                + 新增记忆
              </button>
            </CardHeader>
            <CardContent>
              {!overview?.recent_memories.length ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  在 Bot 对话中说「记住…」或通过速记框写入长期偏好
                </p>
              ) : (
                <ul className="space-y-2">
                  {overview.recent_memories.map((m) => (
                    <li
                      key={m.id}
                      className="group flex items-start justify-between gap-2 rounded-lg border border-border/70 bg-muted/20 px-2.5 py-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <Badge variant="secondary" className="mr-1.5 text-[10px]">
                          {m.kind}
                        </Badge>
                        <span className="text-foreground/90">{m.content}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteMemMutation.mutate(m.id)}
                        className="shrink-0 rounded p-1 text-muted-foreground opacity-60 hover:bg-destructive/10 hover:text-destructive hover:opacity-100"
                        title="删除这条记忆"
                      >
                        <Trash2 size={13} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 可折叠的温室苗圃视图（保留原有视觉彩蛋） */}
      <Card>
        <CardHeader className="flex-row items-center justify-between py-3.5">
          <button
            type="button"
            onClick={() => setShowGarden((s) => !s)}
            className="flex items-center gap-2 text-left text-sm font-semibold"
          >
            <Sprout size={16} className="text-emerald-600" />
            知识苗圃实景（温室花园视图）
            {showGarden ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          <Link to="/admin/notes" className="text-xs text-primary hover:underline">
            进入笔记知识库
          </Link>
        </CardHeader>
        {showGarden && (
          <CardContent className="pt-0">
            <GardenBeds notes={notes ?? []} linkTo={() => "/admin/notes"} />
          </CardContent>
        )}
      </Card>
    </div>
  );
}
