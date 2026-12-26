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

// ---------- 工作台中枢（Overview / 全局搜索 / 速记 / 记忆） ----------

export interface WorkbenchCounts {
  notes: number;
  todos_pending: number;
  todos_total: number;
  projects_active: number;
  projects_total: number;
  project_tasks_open: number;
  coding_running: number;
  coding_total: number;
  learning_total: number;
  flashcards_pending: number;
  posts_published: number;
  posts_draft: number;
  sessions: number;
  digests: number;
  memories: number;
  mail_accounts?: number;
  mail_unread?: number;
}

export interface WorkbenchOverview {
  counts: WorkbenchCounts;
  urgent_todos: Array<{
    id: number;
    title: string;
    notes: string;
    priority: number;
    due_date: string | null;
    done: boolean;
    created_at: string;
  }>;
  active_projects: Array<{
    id: number;
    name: string;
    description: string;
    status: string;
    color: string;
    progress: number;
    repo_path: string;
    task_count: number;
    done_count: number;
    updated_at: string;
  }>;
  recent_coding_tasks: Array<{
    id: number;
    project_id: number | null;
    title: string;
    status: string;
    workspace_path: string;
    updated_at: string;
  }>;
  recent_learning: Array<{
    id: number;
    title: string;
    status: string;
    mastery: number;
    pending_cards: number;
    total_cards: number;
    updated_at: string;
  }>;
  latest_digest: {
    id: number;
    kind: string;
    title: string;
    summary_md: string;
    stats: Record<string, number>;
    created_at: string;
  } | null;
  recent_notes: Array<{
    id: number;
    title: string;
    tags: string[];
    pinned: boolean;
    is_public: boolean;
    updated_at: string;
  }>;
  recent_memories: Array<{
    id: number;
    content: string;
    kind: string;
    created_at: string;
  }>;
  recent_mails?: Array<{
    id: number;
    account_id: number;
    subject: string;
    sender_name: string;
    sender_email: string;
    snippet: string;
    is_read: boolean;
    received_at: string;
  }>;
}

export interface SearchHit {
  kind:
    | "note"
    | "todo"
    | "project"
    | "project_task"
    | "coding"
    | "learning"
    | "digest"
    | "post"
    | "vault"
    | "mail";
  id: number;
  title: string;
  snippet: string;
  badge: string;
  route: string;
  updated_at: string | null;
}

export type QuickCaptureKind = "note" | "todo" | "learning" | "project_task" | "memory";

export interface QuickCaptureInput {
  kind: QuickCaptureKind;
  title?: string;
  content?: string;
  tags?: string[];
  priority?: number;
  project_id?: number | null;
  memory_kind?: "fact" | "preference" | "plan";
}

export interface QuickCaptureResult {
  kind: string;
  id: number;
  title: string;
  route: string;
  message: string;
}

export interface AgentMemoryItem {
  id: number;
  content: string;
  kind: "fact" | "preference" | "plan";
  source: string;
  created_at: string;
}

export async function getWorkbenchOverview(): Promise<WorkbenchOverview> {
  return (await api.get<WorkbenchOverview>("/workbench/overview")).data;
}

export async function searchWorkbench(q: string, limit = 24): Promise<SearchHit[]> {
  return (await api.get<SearchHit[]>("/workbench/search", { params: { q, limit } })).data;
}

export async function quickCapture(data: QuickCaptureInput): Promise<QuickCaptureResult> {
  return (await api.post<QuickCaptureResult>("/workbench/quick-capture", data)).data;
}

export async function listMemories(): Promise<AgentMemoryItem[]> {
  return (await api.get<AgentMemoryItem[]>("/workbench/memories")).data;
}

export async function createMemory(content: string, kind: "fact" | "preference" | "plan" = "fact"): Promise<AgentMemoryItem> {
  return (await api.post<AgentMemoryItem>("/workbench/memories", { content, kind })).data;
}

export async function deleteMemory(id: number): Promise<void> {
  await api.delete(`/workbench/memories/${id}`);
}

// ---------- P1 云端自动化、通知通道与 Personal Access Tokens ----------

export type NotifyChannel = "none" | "feishu" | "wecom" | "telegram" | "webhook";

export interface AutomationConfig {
  daily_digest_enabled: boolean;
  daily_digest_hour: number;
  weekly_digest_enabled: boolean;
  weekly_digest_weekday: number;
  weekly_digest_hour: number;
  todo_reminder_enabled: boolean;
  todo_reminder_hour: number;
  notify_on_coding_done: boolean;

  notify_channel: NotifyChannel;
  webhook_url_set: boolean;
  webhook_url_masked: string;
  telegram_bot_token_set: boolean;
  telegram_bot_token_masked: string;
  telegram_chat_id: string;

  last_daily_digest_date: string;
  last_weekly_digest_key: string;
  last_todo_reminder_date: string;
  scheduler: {
    running: boolean;
    last_tick_at: string | null;
    timezone: string;
  };
}

export interface AutomationConfigInput {
  daily_digest_enabled: boolean;
  daily_digest_hour: number;
  weekly_digest_enabled: boolean;
  weekly_digest_weekday: number;
  weekly_digest_hour: number;
  todo_reminder_enabled: boolean;
  todo_reminder_hour: number;
  notify_on_coding_done: boolean;
  notify_channel: NotifyChannel;
  webhook_url?: string;
  telegram_bot_token?: string;
  telegram_chat_id?: string;
}

export interface NotifyResult {
  ok: boolean;
  channel: string;
  detail: string;
}

export interface ApiTokenItem {
  id: number;
  name: string;
  token_prefix: string;
  scopes: string;
  revoked: boolean;
  last_used_at: string | null;
  created_at: string;
}

export interface ApiTokenCreated extends ApiTokenItem {
  token: string;
}

export async function getAutomationConfig(): Promise<AutomationConfig> {
  return (await api.get<AutomationConfig>("/automation/config")).data;
}

export async function saveAutomationConfig(data: AutomationConfigInput): Promise<AutomationConfig> {
  return (await api.put<AutomationConfig>("/automation/config", data)).data;
}

export async function testAutomationNotify(): Promise<NotifyResult> {
  return (await api.post<NotifyResult>("/automation/test-notify")).data;
}

export async function runAutomationJobNow(
  job: "daily_digest" | "weekly_digest" | "todo_reminder",
): Promise<{ job: string; title: string; notify: NotifyResult }> {
  return (await api.post("/automation/run-now", { job })).data;
}

export async function listApiTokens(): Promise<ApiTokenItem[]> {
  return (await api.get<ApiTokenItem[]>("/automation/tokens")).data;
}

export async function createApiToken(name: string): Promise<ApiTokenCreated> {
  return (await api.post<ApiTokenCreated>("/automation/tokens", { name })).data;
}

export async function deleteApiToken(id: number): Promise<void> {
  await api.delete(`/automation/tokens/${id}`);
}

// ---------- P2 云端中转站（Cloud Vault） & P3 鉴权文件 URL ----------

/** 为 <img> / <video> / <audio> / <a download> 拼接私有文件鉴权 token */
export function withAuthToken(url: string): string {
  if (!url) return "";
  const token = useAuth.getState().token;
  if (!token) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}token=${encodeURIComponent(token)}`;
}

export type VaultKind = "clip" | "file" | "bookmark";

export interface VaultItem {
  id: number;
  kind: VaultKind;
  title: string;
  content_text: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  pinned: boolean;
  indexed_note_id: number | null;
  download_url: string;
  created_at: string;
  updated_at: string;
}

export async function listVaultItems(kind?: VaultKind, q = ""): Promise<VaultItem[]> {
  return (
    await api.get<VaultItem[]>("/vault", {
      params: { ...(kind ? { kind } : {}), ...(q ? { q } : {}) },
    })
  ).data;
}

export async function createVaultClip(data: {
  kind: "clip" | "bookmark";
  title?: string;
  content_text: string;
  pinned?: boolean;
}): Promise<VaultItem> {
  return (await api.post<VaultItem>("/vault/clips", data)).data;
}

export async function uploadVaultFile(file: File, title = ""): Promise<VaultItem> {
  return (
    await api.post<VaultItem>(
      `/vault/upload?filename=${encodeURIComponent(file.name)}${title ? `&title=${encodeURIComponent(title)}` : ""}`,
      file,
      { headers: { "Content-Type": file.type || "application/octet-stream" } },
    )
  ).data;
}

export async function toggleVaultPin(id: number, pinned: boolean): Promise<VaultItem> {
  return (await api.patch<VaultItem>(`/vault/${id}`, { pinned })).data;
}

export async function vaultToNote(id: number): Promise<{ note_id: number; title: string; message: string }> {
  return (await api.post(`/vault/${id}/to-note`)).data;
}

export async function deleteVaultItem(id: number): Promise<void> {
  await api.delete(`/vault/${id}`);
}

// ---------- 统一邮箱中心（Unified Mail Center） ----------

export type MailAuthType = "password" | "oauth_google" | "oauth_microsoft";

export interface MailProviderPreset {
  key: string;
  label: string;
  short_label: string;
  domains: string[];
  color: string;
  imap_host: string;
  imap_port: number;
  imap_ssl: boolean;
  smtp_host: string;
  smtp_port: number;
  smtp_ssl: boolean;
  supported_auth: MailAuthType[];
  default_auth: MailAuthType;
  guide: string;
}

export interface MailAccount {
  id: number;
  email_address: string;
  display_name: string;
  provider: string;
  provider_label: string;
  auth_type: MailAuthType;
  color: string;
  imap_host: string;
  imap_port: number;
  imap_ssl: boolean;
  smtp_host: string;
  smtp_port: number;
  smtp_ssl: boolean;
  username: string;
  password_set: boolean;
  oauth_client_id: string;
  client_secret_set: boolean;
  oauth_tenant_id: string;
  oauth_connected: boolean;
  proxy_url: string;
  enabled: boolean;
  unread_count: number;
  total_count: number;
  last_synced_at: string | null;
  last_error: string;
  created_at: string;
  updated_at: string;
}

export interface MailAccountCreateInput {
  email_address: string;
  display_name?: string;
  provider?: string;
  auth_type?: MailAuthType;
  color?: string;
  imap_host?: string;
  imap_port?: number;
  imap_ssl?: boolean;
  smtp_host?: string;
  smtp_port?: number;
  smtp_ssl?: boolean;
  username?: string;
  password?: string;
  oauth_client_id?: string;
  oauth_client_secret?: string;
  oauth_tenant_id?: string;
  proxy_url?: string;
  enabled?: boolean;
}

export interface MailMessageSummary {
  id: number;
  account_id: number;
  account_email: string;
  account_name: string;
  account_provider: string;
  account_color: string;
  remote_uid: string;
  folder: "INBOX" | "SENT";
  subject: string;
  sender_name: string;
  sender_email: string;
  recipients: string;
  snippet: string;
  is_read: boolean;
  is_starred: boolean;
  has_attachments: boolean;
  has_ai_summary: boolean;
  linked_todo_id: number | null;
  linked_note_id: number | null;
  received_at: string;
}

export interface MailMessageDetail extends MailMessageSummary {
  message_id_header: string;
  body_text: string;
  body_html: string;
  attachments: Array<{
    filename: string;
    content_type: string;
    size_bytes: number;
  }>;
  ai_summary: string;
  created_at: string;
}

export async function getMailPresets(): Promise<MailProviderPreset[]> {
  return (await api.get<MailProviderPreset[]>("/mail/presets")).data;
}

export async function listMailAccounts(): Promise<MailAccount[]> {
  return (await api.get<MailAccount[]>("/mail/accounts")).data;
}

export async function createMailAccount(data: MailAccountCreateInput): Promise<MailAccount> {
  return (await api.post<MailAccount>("/mail/accounts", data)).data;
}

export async function updateMailAccount(
  id: number,
  data: Partial<MailAccountCreateInput>,
): Promise<MailAccount> {
  return (await api.patch<MailAccount>(`/mail/accounts/${id}`, data)).data;
}

export async function deleteMailAccount(id: number): Promise<void> {
  await api.delete(`/mail/accounts/${id}`);
}

export async function testMailAccount(id: number): Promise<{
  ok: boolean;
  protocol: string;
  inbox_total: number;
  smtp_verified: boolean;
  message: string;
}> {
  return (await api.post(`/mail/accounts/${id}/test`)).data;
}

export async function getMailOAuthUrl(
  accountId: number,
  redirectUri?: string,
): Promise<{
  account_id: number;
  auth_type: string;
  redirect_uri: string;
  authorize_url: string;
}> {
  return (
    await api.get(`/mail/accounts/${accountId}/oauth-url`, {
      params: redirectUri ? { redirect_uri: redirectUri } : {},
    })
  ).data;
}

export async function syncMailAccounts(accountId?: number, limit = 25): Promise<{
  synced_accounts: number;
  total_fetched: number;
  results: Array<{
    account_id: number;
    email_address: string;
    fetched: number;
    ok: boolean;
    error: string;
  }>;
}> {
  return (
    await api.post("/mail/sync", {
      ...(accountId !== undefined ? { account_id: accountId } : {}),
      limit,
    })
  ).data;
}

export async function listMailMessages(params: {
  account_id?: number | null;
  folder?: "INBOX" | "SENT" | "ALL";
  unread_only?: boolean;
  starred_only?: boolean;
  q?: string;
  limit?: number;
}): Promise<MailMessageSummary[]> {
  return (
    await api.get<MailMessageSummary[]>("/mail/messages", {
      params: {
        folder: params.folder ?? "INBOX",
        ...(params.account_id ? { account_id: params.account_id } : {}),
        ...(params.unread_only ? { unread_only: true } : {}),
        ...(params.starred_only ? { starred_only: true } : {}),
        ...(params.q?.trim() ? { q: params.q.trim() } : {}),
        limit: params.limit ?? 80,
      },
    })
  ).data;
}

export async function getMailMessage(id: number, markRead = true): Promise<MailMessageDetail> {
  return (
    await api.get<MailMessageDetail>(`/mail/messages/${id}`, {
      params: { mark_read: markRead },
    })
  ).data;
}

export async function patchMailMessage(
  id: number,
  data: { is_read?: boolean; is_starred?: boolean },
): Promise<MailMessageDetail> {
  return (await api.patch<MailMessageDetail>(`/mail/messages/${id}`, data)).data;
}

export async function deleteMailMessage(id: number): Promise<void> {
  await api.delete(`/mail/messages/${id}`);
}

export async function sendMailMessage(data: {
  account_id: number;
  to: string;
  cc?: string;
  subject: string;
  body_text: string;
  reply_to_message_id?: number | null;
}): Promise<MailMessageDetail> {
  return (await api.post<MailMessageDetail>("/mail/send", data)).data;
}

export async function aiTriageMailMessage(
  id: number,
): Promise<{ message_id: number; ai_summary: string }> {
  return (await api.post(`/mail/messages/${id}/ai-triage`)).data;
}

export async function mailToTodo(
  id: number,
  priority = 1,
): Promise<{ todo_id: number; title: string; message: string }> {
  return (await api.post(`/mail/messages/${id}/to-todo`, { priority })).data;
}

export async function mailToNote(
  id: number,
): Promise<{ note_id: number; title: string; message: string }> {
  return (await api.post(`/mail/messages/${id}/to-note`)).data;
}

