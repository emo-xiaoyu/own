import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, Loader2, MessageSquare, Plus, Send, Sparkles, Square, Trash2 } from "lucide-react";

import { MarkdownView } from "@/components/MarkdownView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Textarea } from "@/components/ui/textarea";
import {
  api,
  errMessage,
  streamChat,
  type AIStatus,
  type ChatMessage,
  type ChatSession,
} from "@/lib/api";
import { cn } from "@/lib/utils";

/** 工具状态行的中文标签 */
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

const STARTER_PROMPTS = [
  "查看我所有邮箱最近的未读邮件，并提炼需要回复的事项",
  "列出我当前高优先级的未完成待办，并给出推进顺序",
  "查看我的活跃项目进度，帮我拆解下一步开发任务",
  "汇总最近的笔记与任务，生成一份今日复盘简报",
];

export function ChatPage() {
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const [toolActive, setToolActive] = useState<string | null>(null);
  const [activeAssistantId, setActiveAssistantId] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: sessions } = useQuery({
    queryKey: ["chat-sessions"],
    queryFn: async () => (await api.get<ChatSession[]>("/chat/sessions")).data,
  });
  const { data: aiStatus } = useQuery({
    queryKey: ["ai-status"],
    queryFn: async () => (await api.get<AIStatus>("/ai/status")).data,
  });

  useEffect(() => {
    if (activeId === null && sessions?.length) {
      setActiveId(sessions[0].id);
    }
  }, [sessions, activeId]);

  useEffect(() => {
    if (activeId === null) {
      setMessages([]);
      return;
    }
    api.get<ChatMessage[]>(`/chat/sessions/${activeId}/messages`).then((r) => setMessages(r.data));
  }, [activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const createSession = useMutation({
    mutationFn: async () => (await api.post<ChatSession>("/chat/sessions", {})).data,
    onSuccess: (session) => {
      queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
      setActiveId(session.id);
    },
  });

  const deleteSession = useMutation({
    mutationFn: (id: number) => api.delete(`/chat/sessions/${id}`),
    onSuccess: (_, id) => {
      if (activeId === id) setActiveId(null);
      queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
    },
  });

  const send = async (overrideText?: string) => {
    const content = (overrideText ?? input).trim();
    if (!content || streaming) return;

    let sessionId = activeId;
    if (sessionId === null) {
      const created = await createSession.mutateAsync();
      sessionId = created.id;
    }

    if (!overrideText) setInput("");
    setError("");
    setToolActive(null);

    const now = new Date().toISOString();
    const userMsg: ChatMessage = { id: Date.now(), role: "user", content, created_at: now };
    const assistantId = Date.now() + 1;
    const assistantMsg: ChatMessage = { id: assistantId, role: "assistant", content: "", created_at: now };
    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setActiveAssistantId(assistantId);

    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);

    try {
      await streamChat(
        sessionId,
        content,
        (delta) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + delta } : m)),
          );
        },
        {
          signal: controller.signal,
          onTool: (tool) => setToolActive(tool.phase === "start" ? tool.name : null),
        },
      );
      queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        const message = e instanceof Error ? e.message : "对话失败";
        setError(message);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: m.content || `⚠️ ${message}` } : m,
          ),
        );
      }
    } finally {
      setStreaming(false);
      setToolActive(null);
      abortRef.current = null;
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col gap-4 md:h-[calc(100vh-6rem)]">
      <PageHeader
        eyebrow="CORE · AGENT COMMANDER"
        title="Bot 指挥台"
        description="具备长期记忆与全域工具箱的个人中枢助手：可直接检索 RAG 知识库、管理待办与看板、派发编码任务或生成复盘。"
        icon={Bot}
        actions={
          <>
            {aiStatus && (
              <Badge variant={aiStatus.configured ? "success" : "warning"}>
                {aiStatus.configured ? aiStatus.model : "AI 未配置"}
              </Badge>
            )}
            {aiStatus?.embedding_configured && <Badge variant="success">RAG 已就绪</Badge>}
            <Button size="sm" onClick={() => createSession.mutate()} disabled={createSession.isPending}>
              <Plus size={14} />
              新建会话
            </Button>
          </>
        }
      />

      {!aiStatus?.configured && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          AI 服务尚未配置：请前往「系统与自动化 → AI 服务」填写 API Key 与模型名，保存后立即生效。
        </div>
      )}

      <Card className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden md:grid-cols-[250px_1fr]">
        {/* 左侧会话列表 */}
        <div className="flex min-h-0 flex-col border-b border-border/80 bg-muted/25 p-2.5 md:border-b-0 md:border-r">
          <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            会话历史 ({sessions?.length ?? 0})
          </p>
          <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">
            {(sessions ?? []).map((session) => (
              <li key={session.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveId(session.id)}
                  className={cn(
                    "flex min-w-0 flex-1 items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors",
                    session.id === activeId
                      ? "bg-primary/12 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <MessageSquare size={13} className="shrink-0" />
                  <span className="truncate">{session.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("删除该会话及其消息？")) deleteSession.mutate(session.id);
                  }}
                  aria-label="删除会话"
                  className="rounded-lg p-1.5 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                >
                  <Trash2 size={13} />
                </button>
              </li>
            ))}
            {!sessions?.length && (
              <li className="px-2.5 py-6 text-center text-xs text-muted-foreground">暂无会话记录</li>
            )}
          </ul>
        </div>

        {/* 右侧对话主区 */}
        <div className="flex min-h-0 flex-col bg-card">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {!messages.length ? (
              <div className="mx-auto flex max-w-lg flex-col items-center justify-center py-10 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
                  <Sparkles size={20} />
                </span>
                <h2 className="mt-3 text-sm font-semibold">向 Kora 下达工作台指令</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  点选下方常用指令立即体验跨模块调度，或直接输入任意问题。
                </p>
                <div className="mt-4 grid w-full gap-2 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void send(prompt)}
                      disabled={streaming}
                      className="rounded-xl border border-border bg-background/70 p-3 text-left text-xs leading-relaxed text-foreground/90 transition-colors hover:border-primary/40 hover:bg-accent/50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}
                >
                  <div
                    className={cn(
                      "max-w-[86%] rounded-2xl px-4 py-2.5 text-sm",
                      message.role === "user"
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "border border-border/80 bg-muted/35 text-foreground",
                    )}
                  >
                    {message.role === "user" ? (
                      <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
                    ) : (
                      <>
                        {streaming && toolActive && message.id === activeAssistantId && (
                          <p className="mb-1.5 inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                            <Loader2 size={12} className="animate-spin" />
                            {TOOL_LABELS[toolActive] ?? `正在调用 ${toolActive}…`}
                          </p>
                        )}
                        {message.content || !streaming ? (
                          <div className="md-body text-sm">
                            <MarkdownView content={message.content} />
                          </div>
                        ) : (
                          !toolActive && (
                            <Loader2 size={16} className="animate-spin text-muted-foreground" />
                          )
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>

          {error && !streaming && (
            <p className="px-5 pb-2 text-xs text-destructive">{error}</p>
          )}

          {/* 输入框 */}
          <div className="flex items-end gap-2 border-t border-border/80 bg-muted/20 p-3.5">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              rows={2}
              placeholder="输入指令或问题（Enter 发送，Shift+Enter 换行）…"
              disabled={streaming}
              className="min-h-11 flex-1 resize-none bg-background"
            />
            {streaming ? (
              <Button variant="outline" onClick={() => abortRef.current?.abort()}>
                <Square size={14} />
                停止
              </Button>
            ) : (
              <Button onClick={() => void send()} disabled={!input.trim()}>
                <Send size={14} />
                发送
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
