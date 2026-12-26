import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Gift,
  Home,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageSquare,
  NotebookPen,
  Plus,
  Send,
  Settings,
  Sparkles,
  Square,
  Zap,
} from "lucide-react";

import { KoraLogo } from "@/components/BrandLogo";
import { MarkdownView } from "@/components/MarkdownView";
import {
  api,
  errMessage,
  streamChat,
  type AIStatus,
  type ChatMessage,
  type ChatSession,
  type Note,
  type Post,
  type Todo,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ThemeToggle } from "@/lib/theme";
import { cn } from "@/lib/utils";

type MobileTab = "chat" | "capture" | "status" | "playground";

const TOOL_LABELS: Record<string, string> = {
  search_knowledge: "正在检索知识库…",
  web_search: "正在联网搜索…",
  fetch_url: "正在阅读网页…",
  get_current_time: "正在查看时间…",
  list_todos: "正在查看待办清单…",
  create_todo: "正在创建待办…",
  complete_todo: "正在更新待办状态…",
  create_note: "正在保存笔记…",
  list_projects: "正在查看项目看板…",
  create_project_task: "正在创建项目任务…",
  update_project_task_status: "正在推进任务状态…",
  dispatch_coding_task: "正在派发编码任务…",
  create_learning_item: "正在加入学习空间…",
  generate_digest: "正在生成复盘总结…",
  list_recent_emails: "正在查看聚合收件箱…",
  sync_mailboxes: "正在同步全部邮箱…",
  remember: "正在写入长期记忆…",
  recall_memories: "正在回忆…",
  delete_memory: "正在清理长期记忆…",
};

const QUICK_PROMPTS = [
  { label: "📬 查新邮件", text: "查看我所有已接入邮箱的最新未读邮件，并帮我总结重点。" },
  { label: "📝 记灵感", text: "帮我记一条笔记：" },
  { label: "📊 总结今日", text: "帮我总结一下最近的笔记和未完成待办，给出今天的行动建议。" },
  { label: "📋 查待办", text: "列出我目前未完成的待办，并按优先级排序。" },
  { label: "📚 学新知识", text: "我想系统学习一个新主题，请帮我拆解学习路线和核心概念：" },
  { label: "💻 派发开发", text: "帮我规划一个开发任务的技术方案和拆解步骤：" },
];

/** 移动端内联登录页（免跳转桌面端） */
function MobileLoginGate() {
  const setSession = useAuth((s) => s.setSession);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const resp = await api.post<{ access_token: string }>("/auth/login", {
        username,
        password,
      });
      const me = await api.get<{ id: number; username: string }>("/auth/me", {
        headers: { Authorization: `Bearer ${resp.data.access_token}` },
      });
      setSession(resp.data.access_token, me.data);
    } catch (err) {
      setError(errMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col justify-center bg-background px-5 py-10 text-foreground">
      <div className="mx-auto w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <KoraLogo size={42} className="rounded-xl shadow-xs" />
          <div>
            <h1 className="text-base font-bold tracking-wide">Kora 手机端</h1>
            <p className="text-xs text-muted-foreground">免安装 H5 指挥台 · 登录验证</p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">用户名</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="输入管理员账号"
              autoComplete="username"
              required
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="输入登录密码"
              autoComplete="current-password"
              required
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground shadow-sm shadow-primary/25 transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            进入手机指挥台
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground">
            ← 返回主页
          </Link>
          <Link to="/bag" className="text-amber-600 hover:underline dark:text-amber-400">
            去抽 3D 盲盒 →
          </Link>
        </div>
      </div>
    </div>
  );
}

export function MobileBotPage() {
  const token = useAuth((s) => s.token);
  const logout = useAuth((s) => s.logout);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<MobileTab>("chat");

  // ---------- 对话状态 ----------
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [toolActive, setToolActive] = useState<string | null>(null);
  const [chatError, setChatError] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // ---------- 速记状态 ----------
  const [captureMode, setCaptureMode] = useState<"note" | "todo">("todo");
  const [captureTitle, setCaptureTitle] = useState("");
  const [captureBody, setCaptureBody] = useState("");
  const [captureToast, setCaptureToast] = useState("");

  const enabled = Boolean(token);

  const { data: sessions } = useQuery({
    queryKey: ["chat-sessions"],
    queryFn: async () => (await api.get<ChatSession[]>("/chat/sessions")).data,
    enabled,
  });

  const { data: aiStatus } = useQuery({
    queryKey: ["ai-status"],
    queryFn: async () => (await api.get<AIStatus>("/ai/status")).data,
    enabled,
  });

  const { data: todos } = useQuery({
    queryKey: ["todos"],
    queryFn: async () => (await api.get<Todo[]>("/todos")).data,
    enabled,
  });

  const { data: notes } = useQuery({
    queryKey: ["notes"],
    queryFn: async () => (await api.get<Note[]>("/notes")).data,
    enabled,
  });

  const { data: posts } = useQuery({
    queryKey: ["posts"],
    queryFn: async () => (await api.get<Post[]>("/posts")).data,
    enabled,
  });

  // 默认选中最近会话
  useEffect(() => {
    if (enabled && activeSessionId === null && sessions?.length) {
      setActiveSessionId(sessions[0].id);
    }
  }, [enabled, sessions, activeSessionId]);

  // 加载当前会话历史
  useEffect(() => {
    if (!enabled || activeSessionId === null) {
      setMessages([]);
      return;
    }
    setChatError("");
    api
      .get<ChatMessage[]>(`/chat/sessions/${activeSessionId}/messages`)
      .then((resp) => setMessages(resp.data))
      .catch((e) => setChatError(errMessage(e)));
  }, [enabled, activeSessionId]);

  // 自动滚动到底部
  useEffect(() => {
    if (tab === "chat") {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, streaming, tab]);

  const createSession = useMutation({
    mutationFn: () => api.post<ChatSession>("/chat/sessions", {}),
    onSuccess: (resp) => {
      queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
      setActiveSessionId(resp.data.id);
      setMessages([]);
    },
  });

  const createNote = useMutation({
    mutationFn: (payload: { title: string; content_md: string }) =>
      api.post<Note>("/notes", {
        title: payload.title,
        content_md: payload.content_md,
        tags: ["手机速记"],
        is_public: false,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      setCaptureTitle("");
      setCaptureBody("");
      setCaptureToast("已保存到笔记知识库");
      setTimeout(() => setCaptureToast(""), 2400);
    },
  });

  const createTodo = useMutation({
    mutationFn: (payload: { title: string; notes: string }) =>
      api.post<Todo>("/todos", {
        title: payload.title,
        notes: payload.notes,
        priority: 2,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      setCaptureTitle("");
      setCaptureBody("");
      setCaptureToast("已加入待办清单");
      setTimeout(() => setCaptureToast(""), 2400);
    },
  });

  const toggleTodo = useMutation({
    mutationFn: (todo: Todo) =>
      api.patch<Todo>(`/todos/${todo.id}`, { done: !todo.done }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] });
    },
  });

  if (!token) {
    return <MobileLoginGate />;
  }

  const sendMessage = async () => {
    const content = chatInput.trim();
    if (!content || streaming) return;

    setChatInput("");
    setChatError("");
    setStreaming(true);
    setToolActive(null);

    let sessionId = activeSessionId;
    try {
      if (sessionId === null) {
        const created = await api.post<ChatSession>("/chat/sessions", {});
        sessionId = created.data.id;
        setActiveSessionId(sessionId);
        queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
      }

      const userMsg: ChatMessage = {
        id: Date.now(),
        role: "user",
        content,
        created_at: new Date().toISOString(),
      };
      const assistantId = Date.now() + 1;
      setMessages((prev) => [
        ...prev,
        userMsg,
        { id: assistantId, role: "assistant", content: "", created_at: "" },
      ]);

      const controller = new AbortController();
      abortRef.current = controller;

      await streamChat(
        sessionId,
        content,
        (delta) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + delta } : m,
            ),
          );
        },
        {
          signal: controller.signal,
          onTool: (tool) =>
            setToolActive(tool.phase === "start" ? tool.name : null),
        },
      );
      queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) {
        const msg = errMessage(e);
        setChatError(msg);
      }
    } finally {
      setStreaming(false);
      setToolActive(null);
      abortRef.current = null;
    }
  };

  const handleCaptureSubmit = (e: FormEvent) => {
    e.preventDefault();
    const title = captureTitle.trim();
    if (!title) return;
    if (captureMode === "note") {
      createNote.mutate({ title, content_md: captureBody.trim() || title });
    } else {
      createTodo.mutate({ title, notes: captureBody.trim() });
    }
  };

  const pendingTodos = (todos ?? []).filter((t) => !t.done);
  const doneTodos = (todos ?? []).filter((t) => t.done);

  return (
    <div className="mx-auto flex h-[100dvh] w-full max-w-lg flex-col bg-background text-foreground">
      {/* ================= 顶部极简状态栏 ================= */}
      <header className="flex h-13 shrink-0 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <KoraLogo size={32} className="rounded-lg shadow-xs" />
          <div className="leading-tight">
            <div className="flex items-center gap-1.5 text-sm font-bold">
              Kora Bot
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  aiStatus?.configured ? "bg-emerald-500" : "bg-amber-500",
                )}
              />
            </div>
            <div className="text-[10px] text-muted-foreground">
              {aiStatus?.configured ? aiStatus.model : "AI 未配置 · 请前往设置"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {tab === "chat" && (
            <button
              onClick={() => createSession.mutate()}
              disabled={createSession.isPending}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
              title="新建对话"
            >
              <Plus size={14} />
              新对话
            </button>
          )}
          <ThemeToggle />
        </div>
      </header>

      {/* ================= 主内容视口 ================= */}
      <div className="flex-1 overflow-y-auto">
        {/* ---------- TAB 1: 指挥对话 ---------- */}
        {tab === "chat" && (
          <div className="flex h-full flex-col">
            {/* 会话切换条 */}
            {sessions && sessions.length > 1 && (
              <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-border/60 bg-muted/30 px-3 py-2">
                {sessions.slice(0, 8).map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setActiveSessionId(s.id)}
                    className={cn(
                      "shrink-0 rounded-full px-3 py-1 text-[11px] font-medium transition-colors",
                      s.id === activeSessionId
                        ? "bg-primary text-primary-foreground"
                        : "bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {s.title || `会话 #${s.id}`}
                  </button>
                ))}
              </div>
            )}

            {/* 消息区 */}
            <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-4">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Sparkles size={22} />
                  </span>
                  <h2 className="mt-3 text-sm font-semibold">随时向你的个人 Bot 下达指令</h2>
                  <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                    支持记笔记、创建待办、检索长期记忆、总结今日记录或派发开发任务。
                  </p>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      "flex",
                      m.role === "user" ? "justify-end" : "justify-start",
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[86%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                        m.role === "user"
                          ? "rounded-br-sm bg-primary text-primary-foreground"
                          : "rounded-bl-sm border border-border bg-card text-card-foreground",
                      )}
                    >
                      {m.role === "assistant" ? (
                        m.content ? (
                          <div className="prose prose-sm dark:prose-invert max-w-none">
                            <MarkdownView content={m.content} />
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Loader2 size={13} className="animate-spin" />
                            思考中…
                          </span>
                        )
                      ) : (
                        <p className="whitespace-pre-wrap">{m.content}</p>
                      )}
                    </div>
                  </div>
                ))
              )}

              {toolActive && (
                <div className="flex items-center gap-2 text-xs text-primary">
                  <Loader2 size={13} className="animate-spin" />
                  <span>{TOOL_LABELS[toolActive] || `正在执行 ${toolActive}…`}</span>
                </div>
              )}

              {chatError && (
                <div className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {chatError}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* 快捷指令胶囊 + 输入框 */}
            <div className="shrink-0 border-t border-border bg-card/95 px-3 pb-2.5 pt-2">
              <div className="mb-2 flex gap-1.5 overflow-x-auto pb-0.5">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => setChatInput(q.text)}
                    className="shrink-0 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
              <div className="flex items-end gap-2">
                <textarea
                  rows={1}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="给 Bot 发消息或指令…"
                  className="max-h-28 min-h-[40px] flex-1 resize-none rounded-xl border border-input bg-background px-3.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                {streaming ? (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive text-destructive-foreground"
                    aria-label="停止生成"
                  >
                    <Square size={15} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={sendMessage}
                    disabled={!chatInput.trim()}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:opacity-40"
                    aria-label="发送"
                  >
                    <Send size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ---------- TAB 2: 3秒速记 ---------- */}
        {tab === "capture" && (
          <div className="space-y-5 p-4">
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="flex gap-2 rounded-xl bg-muted p-1">
                <button
                  type="button"
                  onClick={() => setCaptureMode("todo")}
                  className={cn(
                    "flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors",
                    captureMode === "todo"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground",
                  )}
                >
                  ✅ 快速加待办
                </button>
                <button
                  type="button"
                  onClick={() => setCaptureMode("note")}
                  className={cn(
                    "flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors",
                    captureMode === "note"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground",
                  )}
                >
                  📝 快速记灵感
                </button>
              </div>

              <form onSubmit={handleCaptureSubmit} className="mt-3.5 space-y-3">
                <input
                  type="text"
                  value={captureTitle}
                  onChange={(e) => setCaptureTitle(e.target.value)}
                  placeholder={captureMode === "todo" ? "待办标题（回车直接保存）" : "笔记标题"}
                  required
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
                />
                <textarea
                  rows={3}
                  value={captureBody}
                  onChange={(e) => setCaptureBody(e.target.value)}
                  placeholder={
                    captureMode === "todo"
                      ? "补充备注（可选）"
                      : "写下你的想法、摘录或 Markdown 内容…"
                  }
                  className="w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    {captureToast && (
                      <span className="inline-flex items-center gap-1">
                        <Check size={14} /> {captureToast}
                      </span>
                    )}
                  </span>
                  <button
                    type="submit"
                    disabled={createNote.isPending || createTodo.isPending}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-xs disabled:opacity-50"
                  >
                    {(createNote.isPending || createTodo.isPending) && (
                      <Loader2 size={13} className="animate-spin" />
                    )}
                    保存{captureMode === "todo" ? "待办" : "笔记"}
                  </button>
                </div>
              </form>
            </div>

            {/* 未完成待办快捷勾选 */}
            <div>
              <h3 className="mb-2.5 flex items-center justify-between text-xs font-semibold text-muted-foreground">
                <span>进行中的待办 ({pendingTodos.length})</span>
                <Link to="/admin/todos" className="text-primary">
                  全部 →
                </Link>
              </h3>
              <div className="space-y-2">
                {pendingTodos.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
                    暂无未完成待办，轻松一下！
                  </p>
                ) : (
                  pendingTodos.slice(0, 8).map((todo) => (
                    <button
                      key={todo.id}
                      onClick={() => toggleTodo.mutate(todo)}
                      className="flex w-full items-start gap-2.5 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-primary/40"
                    >
                      <Circle size={17} className="mt-0.5 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-foreground">{todo.title}</div>
                        {todo.notes && (
                          <div className="mt-0.5 truncate text-xs text-muted-foreground">
                            {todo.notes}
                          </div>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* 最近笔记 */}
            {notes && notes.length > 0 && (
              <div>
                <h3 className="mb-2.5 flex items-center justify-between text-xs font-semibold text-muted-foreground">
                  <span>最近笔记 ({notes.length})</span>
                  <Link to="/admin/notes" className="text-primary">
                    全部 →
                  </Link>
                </h3>
                <div className="space-y-2">
                  {notes.slice(0, 4).map((note) => (
                    <div
                      key={note.id}
                      className="rounded-xl border border-border bg-card p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium">{note.title}</span>
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {note.updated_at.slice(0, 10)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ---------- TAB 3: 工作台状态 & 飞书接入 ---------- */}
        {tab === "status" && (
          <div className="space-y-4 p-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">待办事项</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold">{pendingTodos.length}</span>
                  <span className="text-[11px] text-muted-foreground">
                    / 已完成 {doneTodos.length}
                  </span>
                </div>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">知识笔记</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold">{(notes ?? []).length}</span>
                  <span className="text-[11px] text-muted-foreground">篇</span>
                </div>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">文章博客</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold">{(posts ?? []).length}</span>
                  <span className="text-[11px] text-muted-foreground">篇</span>
                </div>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <div className="text-xs text-muted-foreground">AI 引擎</div>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                  <CheckCircle2
                    size={16}
                    className={aiStatus?.configured ? "text-emerald-500" : "text-amber-500"}
                  />
                  {aiStatus?.configured ? "在线" : "未配置"}
                </div>
              </div>
            </div>

            {/* 云端自动化推送与快捷收集卡片 */}
            <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">
                  飞书 / 企微 / Telegram 主动推送
                </span>
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  已上线
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                可在「系统与自动化」配置每日/每周定时复盘推送、待办晨报提醒、编码完成通知，并签发 Personal Access Token 接入手机快捷指令。
              </p>
            </div>

            {/* 添加到手机主屏幕提示 */}
            <div className="rounded-2xl border border-border bg-card p-4 text-xs text-muted-foreground">
              <div className="font-semibold text-foreground">📱 添加到手机主屏幕（免安装 App）</div>
              <p className="mt-1 leading-relaxed">
                iOS Safari 点击底部「分享 → 添加到主屏幕」，Android Chrome 点击右上角「添加到主屏幕」，即可全屏启动 Kora。
              </p>
            </div>

            {/* 快捷跳转 */}
            <div className="space-y-2">
              <Link
                to="/admin/settings"
                className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium hover:border-primary/40"
              >
                <span className="flex items-center gap-2.5">
                  <Settings size={16} className="text-primary" />
                  AI 模型与云端自动化设置
                </span>
                <span className="text-xs text-muted-foreground">→</span>
              </Link>
              <Link
                to="/admin"
                className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium hover:border-primary/40"
              >
                <span className="flex items-center gap-2.5">
                  <LayoutDashboard size={16} className="text-emerald-500" />
                  完整工作台后台
                </span>
                <span className="text-xs text-muted-foreground">→</span>
              </Link>
              <button
                onClick={logout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium text-destructive hover:bg-destructive/5"
              >
                <LogOut size={16} />
                退出登录
              </button>
            </div>
          </div>
        )}

        {/* ---------- TAB 4: 盲盒与图鉴乐园 ---------- */}
        {tab === "playground" && (
          <div className="space-y-4 p-4">
            <Link
              to="/bag"
              className="block rounded-2xl border border-amber-500/30 bg-card p-5 transition-colors hover:border-amber-500/50"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
                  <Gift size={20} />
                </span>
                <div>
                  <h3 className="text-base font-bold text-foreground">3D 双宇宙盲盒 & 生态大牧场</h3>
                  <p className="text-xs text-muted-foreground">
                    宝可梦 + 数码宝贝 4 连抽、出金特效、8 宠放风对波
                  </p>
                </div>
              </div>
            </Link>

            <Link
              to="/dex"
              className="block rounded-2xl border border-primary/30 bg-card p-5 transition-colors hover:border-primary/50"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                  <BookOpen size={20} />
                </span>
                <div>
                  <h3 className="text-base font-bold text-foreground">2,354 只官方图鉴大全</h3>
                  <p className="text-xs text-muted-foreground">
                    1,025 宝可梦 + 1,329 数码宝贝 · 完整进化树与招式试放
                  </p>
                </div>
              </div>
            </Link>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <Link
                to="/"
                className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-3 text-xs font-medium hover:border-primary/40"
              >
                <Home size={15} />
                公开主页
              </Link>
              <Link
                to="/admin/notes"
                className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-3 text-xs font-medium hover:border-primary/40"
              >
                <NotebookPen size={15} />
                笔记知识库
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* ================= 底部 4-Tab 原生导航栏 ================= */}
      <nav
        className="grid shrink-0 grid-cols-4 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
        aria-label="手机底部导航"
      >
        {(
          [
            { id: "chat", label: "指挥", icon: MessageSquare },
            { id: "capture", label: "速记", icon: Zap },
            { id: "status", label: "状态", icon: Activity },
            { id: "playground", label: "乐园", icon: Gift },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon size={19} strokeWidth={active ? 2.3 : 1.8} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
