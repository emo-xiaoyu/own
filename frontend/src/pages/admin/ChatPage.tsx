import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Send, Square, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarkdownView } from "@/components/MarkdownView";
import { TOOL_LABELS, WORKBENCH_QUICK_PROMPTS } from "@/lib/agentTools";
import {
  api,
  errMessage,
  streamChat,
  type AIStatus,
  type ChatMessage,
  type ChatSession,
} from "@/lib/api";
import { cn } from "@/lib/utils";

export function ChatPage() {
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const [toolActive, setToolActive] = useState<string | null>(null); // 智能体正在调用的工具名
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

  // 默认选中最近的会话
  useEffect(() => {
    if (activeId === null && sessions?.length) {
      setActiveId(sessions[0].id);
    }
  }, [sessions, activeId]);

  // 切换会话加载历史
  useEffect(() => {
    if (activeId === null) {
      setMessages([]);
      return;
    }
    setError("");
    api
      .get<ChatMessage[]>(`/chat/sessions/${activeId}/messages`)
      .then((resp) => setMessages(resp.data))
      .catch((e) => setError(errMessage(e)));
  }, [activeId]);

  // 新消息滚动到底部
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  const invalidateSessions = () =>
    queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });

  const createSession = useMutation({
    mutationFn: () => api.post<ChatSession>("/chat/sessions", {}),
    onSuccess: (resp) => {
      invalidateSessions();
      setActiveId(resp.data.id);
      setMessages([]);
    },
  });

  const deleteSession = useMutation({
    mutationFn: (id: number) => api.delete(`/chat/sessions/${id}`),
    onSuccess: () => {
      invalidateSessions();
      setActiveId(null);
      setMessages([]);
    },
  });

  const send = async () => {
    const content = input.trim();
    if (!content || streaming || activeId === null) return;
    setInput("");
    setError("");
    setStreaming(true);
    setToolActive(null);

    // 乐观追加用户消息 + 占位的助手消息
    const userMsg: ChatMessage = {
      id: Date.now(),
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };
    const assistantId = Date.now() + 1;
    setActiveAssistantId(assistantId);
    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantId, role: "assistant", content: "", created_at: "" },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await streamChat(activeId, content, (delta) => {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + delta } : m)),
        );
      }, {
        signal: controller.signal,
        onTool: (tool) => setToolActive(tool.phase === "start" ? tool.name : null),
      });
      invalidateSessions();
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        // 用户主动停止：保留已生成的部分，不算错误
      } else {
        const message = errMessage(e);
        setError(message);
        // 把错误落到气泡里，便于和上下文一起看
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: m.content || `⚠️ ${message}` }
              : m,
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
    <div className="flex h-[calc(100vh-7.5rem)] flex-col md:h-[calc(100vh-4.5rem)]">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="font-display text-2xl font-bold tracking-wide">园丁小屋 · AI 对话</h1>
          {aiStatus && (
            <Badge variant={aiStatus.configured ? "success" : "warning"}>
              {aiStatus.configured ? aiStatus.model : "AI 未配置"}
            </Badge>
          )}
          {aiStatus?.embedding_configured && <Badge variant="success">知识库已就绪</Badge>}
        </div>
        <Button size="sm" onClick={() => createSession.mutate()} disabled={createSession.isPending}>
          <Plus size={15} />
          新对话
        </Button>
      </div>

      {!aiStatus?.configured && (
        <p className="mb-3 rounded-lg border border-warning/40 bg-warning/10 px-4 py-2.5 text-sm text-warning">
          AI 服务未配置：请到「设置 → AI 服务」选择协议并填写 API Key 与模型名，保存后即可使用
        </p>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[240px_1fr]">
        {/* 会话列表 */}
        <ul className="mb-3 min-h-0 space-y-1 overflow-y-auto pr-1 md:mb-0 md:border-r md:pr-3">
          {(sessions ?? []).map((session) => (
            <li key={session.id} className="group flex items-center gap-1">
              <button
                onClick={() => setActiveId(session.id)}
                className={cn(
                  "min-w-0 flex-1 truncate rounded-md px-3 py-2 text-left text-sm transition-colors",
                  session.id === activeId
                    ? "bg-primary/10 font-medium text-primary"
                    : "text-muted-foreground hover:bg-accent",
                )}
              >
                {session.title}
              </button>
              <button
                onClick={() => {
                  if (window.confirm("删除该会话及其消息？")) deleteSession.mutate(session.id);
                }}
                aria-label="删除会话"
                className="rounded p-1.5 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
              >
                <Trash2 size={14} />
              </button>
            </li>
          ))}
          {!sessions?.length && (
            <li className="p-3 text-sm text-muted-foreground">还没有会话</li>
          )}
        </ul>

        {/* 消息区 */}
        <div className="flex min-h-0 flex-col md:pl-4">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pb-4">
            {!messages.length && !activeId && (
              <p className="pt-16 text-center text-sm text-muted-foreground">
                点击「新对话」开始聊天
              </p>
            )}
            {!messages.length && activeId && (
              <div className="mx-auto max-w-xl pt-12 text-center">
                <p className="text-sm font-medium text-foreground">
                  Kora AI 全站中枢已就绪
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  可直接查询或操作待办、笔记、项目看板、学习空间、复盘与云端编程任务
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {WORKBENCH_QUICK_PROMPTS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setInput(item.text)}
                      className="rounded-full border bg-card px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-xl px-4 py-2.5 text-sm",
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "border bg-card",
                  )}
                >
                  {message.role === "user" ? (
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  ) : (
                    <>
                      {streaming && toolActive && message.id === activeAssistantId && (
                        <p className="mb-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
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
            ))}
            <div ref={bottomRef} />
          </div>

          {error && !streaming && <p className="pb-2 text-sm text-destructive">{error}</p>}

          {/* 输入区 */}
          <div className="flex gap-2 border-t pt-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              rows={2}
              placeholder={activeId ? "输入消息，Enter 发送，Shift+Enter 换行" : "先选择或新建一个会话"}
              disabled={!activeId || streaming}
              className="flex-1 resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-50"
            />
            {streaming ? (
              <Button variant="outline" onClick={() => abortRef.current?.abort()}>
                <Square size={15} />
                停止
              </Button>
            ) : (
              <Button onClick={() => void send()} disabled={!input.trim() || !activeId}>
                <Send size={15} />
                发送
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
