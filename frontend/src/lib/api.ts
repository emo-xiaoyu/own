import axios from "axios";

import { useAuth } from "./auth";

export const api = axios.create({ baseURL: "/api" });

// 请求统一带上 JWT
api.interceptors.request.use((config) => {
  const token = useAuth.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 收到 401 统一登出（登录接口除外）
api.interceptors.response.use(
  (resp) => resp,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes("/auth/login")) {
      useAuth.getState().logout();
    }
    return Promise.reject(error);
  },
);

/** 从 axios 错误里提取后端 detail 信息 */
export function errMessage(e: unknown): string {
  if (axios.isAxiosError(e)) {
    const detail = e.response?.data?.detail;
    if (typeof detail === "string") return detail;
    return e.message;
  }
  return e instanceof Error ? e.message : "未知错误";
}

// ---------- 类型 ----------

export interface ProfileLink {
  label: string;
  url: string;
}

export interface Profile {
  display_name: string;
  headline: string;
  bio: string;
  avatar_url: string | null;
  links: ProfileLink[];
}

export interface Post {
  id: number;
  title: string;
  slug: string;
  summary: string;
  content_md: string;
  tags: string[];
  status: "draft" | "published";
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export interface Note {
  id: number;
  title: string;
  content_md: string;
  tags: string[];
  pinned: boolean;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface Todo {
  id: number;
  title: string;
  notes: string;
  priority: number;
  due_date: string | null;
  done: boolean;
  done_at: string | null;
  created_at: string;
}

export interface ChatSession {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: number;
  role: "user" | "assistant" | "system";
  content: string;
  created_at: string;
}

export interface AIStatus {
  configured: boolean;
  model: string;
  base_url: string;
  embedding_configured: boolean;
  embedding_model: string;
}

export type AIProtocol = "openai" | "openai_responses" | "anthropic";

export interface AIConfig {
  chat_configured: boolean;
  protocol: AIProtocol;
  base_url: string;
  model: string;
  api_key_set: boolean;
  api_key_masked: string;
  embedding_configured: boolean;
  embedding_base_url: string;
  embedding_model: string;
  embedding_api_key_set: boolean;
  embedding_api_key_masked: string;
}

export interface AIConfigInput {
  protocol: AIProtocol;
  base_url: string;
  api_key?: string;
  model: string;
  embedding_base_url: string;
  embedding_api_key?: string;
  embedding_model: string;
}

export interface AITestResult {
  ok: boolean;
  reply?: string;
  error?: string;
}

export interface ToolEvent {
  name: string;
  phase: "start" | "end";
}

export interface ReindexResult {
  available: boolean;
  notes: number;
  posts: number;
  chunks: number;
  errors: number;
}

// ---------- AI 流式对话 ----------

/**
 * 调用后端 SSE 接口进行流式对话（deepagents 智能体）。
 * onDelta 收到增量文本，onTool 收到工具起止事件（如检索知识库）；
 * 传入 signal 可中途停止；后端返回 error 事件时 reject。
 */
export async function streamChat(
  sessionId: number,
  content: string,
  onDelta: (delta: string) => void,
  options?: { onTool?: (tool: ToolEvent) => void; signal?: AbortSignal },
): Promise<void> {
  const token = useAuth.getState().token;
  const resp = await fetch(`/api/chat/sessions/${sessionId}/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ content }),
    signal: options?.signal,
  });
  if (!resp.ok || !resp.body) {
    throw new Error(`请求失败（${resp.status}）`);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";
    for (const event of events) {
      const line = event.split("\n").find((l) => l.startsWith("data: "));
      if (!line) continue;
      let payload: { delta?: string; error?: string; done?: boolean; tool?: ToolEvent };
      try {
        payload = JSON.parse(line.slice(6));
      } catch {
        continue;
      }
      if (payload.delta) onDelta(payload.delta);
      else if (payload.error) throw new Error(payload.error);
      else if (payload.tool) options?.onTool?.(payload.tool);
      else if (payload.done) return;
    }
  }
}

/** 全量重建知识库向量索引（笔记 + 已发布文章） */
export async function reindexKnowledge(): Promise<ReindexResult> {
  const resp = await api.post<ReindexResult>("/knowledge/reindex");
  return resp.data;
}

/** 读取 AI 运行时配置（key 只返回掩码） */
export async function getAIConfig(): Promise<AIConfig> {
  return (await api.get<AIConfig>("/ai/config")).data;
}

/** 保存 AI 运行时配置（key 留空 = 保持已保存值），立即生效 */
export async function saveAIConfig(data: AIConfigInput): Promise<AIConfig> {
  return (await api.put<AIConfig>("/ai/config", data)).data;
}

/** 用当前配置发一条最小消息验证连通性 */
export async function testAIConnection(): Promise<AITestResult> {
  return (await api.post<AITestResult>("/ai/test")).data;
}

// ---------- 每日名言 ----------

export interface Quote {
  date: string;
  content: string;
  source: string;
  seq: number; // 当前是今日第几条（1..max_per_day）
  total: number; // 今日已生成条数
  max_per_day: number;
  cycling: boolean; // 已集满 5 条，刷新进入轮换
  from_ai: boolean;
}

/** 今日名言（当天第一次访问后端自动生成第 1 条） */
export async function getTodayQuote(): Promise<Quote> {
  return (await api.get<Quote>("/quotes/today")).data;
}

/** 换一条：不足 5 条生成新的，集满后只在 5 条间循环 */
export async function refreshQuote(): Promise<Quote> {
  return (await api.post<Quote>("/quotes/refresh")).data;
}
