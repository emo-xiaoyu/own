import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Code2,
  Cpu,
  DownloadCloud,
  ExternalLink,
  FileDiff,
  FolderGit2,
  GitBranch,
  GitPullRequest,
  KeyRound,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Terminal,
  Trash2,
  Zap,
} from "lucide-react";

import { MarkdownView } from "@/components/MarkdownView";
import { api, errMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

interface CodingCaps {
  claude_available: boolean;
  claude_path: string;
  claude_version: string;
  claude_configured: boolean;
  claude_protocol: "openai" | "openai_responses" | "anthropic";
  claude_base_url: string;
  claude_model: string;
  git_available: boolean;
  github_configured: boolean;
  github_username: string;
  workspaces_root: string;
}

interface GitHubRepo {
  full_name: string;
  name: string;
  private: boolean;
  default_branch: string;
  description: string;
  html_url: string;
  cloned: boolean;
  local_path: string;
}

interface WorkspaceInfo {
  project_id: number;
  name: string;
  repo_path: string;
  exists: boolean;
  color: string;
}

interface SessionMessage {
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

interface CodingTask {
  id: number;
  project_id: number | null;
  workspace_path: string;
  title: string;
  instruction: string;
  status: string;
  plan_md: string;
  command_log: string;
  messages: SessionMessage[];
  branch: string;
  repo_full_name: string;
  pr_url: string;
  claude_session_id: string;
  created_at: string;
  updated_at: string;
}

const DOMESTIC_PRESETS = [
  {
    label: "智谱 GLM (Anthropic)",
    protocol: "anthropic" as const,
    baseUrl: "https://open.bigmodel.cn/api/anthropic",
    model: "glm-4.7",
  },
  {
    label: "DeepSeek (Anthropic)",
    protocol: "anthropic" as const,
    baseUrl: "https://api.deepseek.com/anthropic",
    model: "deepseek-chat",
  },
  {
    label: "Kimi (Anthropic)",
    protocol: "anthropic" as const,
    baseUrl: "https://api.moonshot.cn/anthropic",
    model: "kimi-k2-0905-preview",
  },
  {
    label: "阿里百炼 Qwen",
    protocol: "anthropic" as const,
    baseUrl: "https://dashscope.aliyuncs.com/apps/anthropic",
    model: "qwen3-coder-plus",
  },
];

export function CodingAgentPage() {
  const qc = useQueryClient();
  const bottomRef = useRef<HTMLDivElement>(null);

  // 新建会话表单
  const [showNewSession, setShowNewSession] = useState(false);
  const [repoFullName, setRepoFullName] = useState("");
  const [workspacePath, setWorkspacePath] = useState("");
  const [projectId, setProjectId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [instruction, setInstruction] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [followupInput, setFollowupInput] = useState("");
  const [error, setError] = useState("");

  // 审查 Diff 与日志面板
  const [showDiff, setShowDiff] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [diffData, setDiffData] = useState<{ status: string; diff: string } | null>(null);

  // 国产大模型配置抽屉
  const [showClaudeCfg, setShowClaudeCfg] = useState(false);
  const [ccProtocol, setCcProtocol] = useState<"openai" | "openai_responses" | "anthropic">("anthropic");
  const [ccBaseUrl, setCcBaseUrl] = useState("https://open.bigmodel.cn/api/anthropic");
  const [ccApiKey, setCcApiKey] = useState("");
  const [ccModel, setCcModel] = useState("glm-4.7");

  // GitHub 配置抽屉
  const [showGhConfig, setShowGhConfig] = useState(false);
  const [ghTokenInput, setGhTokenInput] = useState("");
  const [showRepos, setShowRepos] = useState(false);

  const { data: caps } = useQuery({
    queryKey: ["coding-caps"],
    queryFn: async () => (await api.get<CodingCaps>("/coding/capabilities")).data,
  });

  useEffect(() => {
    if (caps?.claude_protocol) setCcProtocol(caps.claude_protocol);
    if (caps?.claude_base_url) setCcBaseUrl(caps.claude_base_url);
    if (caps?.claude_model) setCcModel(caps.claude_model);
  }, [caps?.claude_protocol, caps?.claude_base_url, caps?.claude_model]);

  const { data: workspaces = [] } = useQuery({
    queryKey: ["coding-workspaces"],
    queryFn: async () => (await api.get<WorkspaceInfo[]>("/coding/workspaces")).data,
  });

  const { data: ghRepos = [], refetch: refetchRepos, isFetching: loadingRepos } = useQuery({
    queryKey: ["github-repos"],
    queryFn: async () => (await api.get<GitHubRepo[]>("/coding/github/repos")).data,
    enabled: Boolean(caps?.github_configured && showRepos),
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ["coding-tasks"],
    queryFn: async () => (await api.get<CodingTask[]>("/coding/tasks")).data,
    refetchInterval: (q) => {
      const list = q.state.data ?? [];
      return list.some((t) => t.status === "running") ? 2500 : false;
    },
  });

  useEffect(() => {
    if (selectedTaskId === null && tasks.length > 0) {
      setSelectedTaskId(tasks[0].id);
    } else if (selectedTaskId !== null && !tasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(tasks[0]?.id ?? null);
    }
  }, [tasks, selectedTaskId]);

  const current = tasks.find((t) => t.id === selectedTaskId) ?? null;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [current?.messages.length, current?.status]);

  useEffect(() => {
    setShowDiff(false);
    setDiffData(null);
  }, [selectedTaskId]);

  const saveClaudeCfg = useMutation({
    mutationFn: () =>
      api.post("/coding/claude/config", {
        protocol: ccProtocol,
        base_url: ccBaseUrl.trim(),
        api_key: ccApiKey.trim(),
        model: ccModel.trim(),
      }),
    onSuccess: () => {
      setError("");
      setCcApiKey("");
      setShowClaudeCfg(false);
      qc.invalidateQueries({ queryKey: ["coding-caps"] });
    },
    onError: (e) => setError(errMessage(e)),
  });

  const saveGhToken = useMutation({
    mutationFn: () => api.post("/coding/github/config", { token: ghTokenInput.trim() }),
    onSuccess: () => {
      setError("");
      setGhTokenInput("");
      setShowGhConfig(false);
      setShowRepos(true);
      qc.invalidateQueries({ queryKey: ["coding-caps"] });
      qc.invalidateQueries({ queryKey: ["github-repos"] });
    },
    onError: (e) => setError(errMessage(e)),
  });

  const cloneRepo = useMutation({
    mutationFn: (full_name: string) =>
      api.post<{ full_name: string; local_path: string; project_id: number | null }>(
        "/coding/github/clone",
        { full_name, create_project: true },
      ),
    onSuccess: (resp) => {
      setError("");
      setRepoFullName(resp.data.full_name);
      setWorkspacePath(resp.data.local_path);
      setProjectId(resp.data.project_id);
      setShowNewSession(true);
      qc.invalidateQueries({ queryKey: ["github-repos"] });
      qc.invalidateQueries({ queryKey: ["coding-workspaces"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (e) => setError(errMessage(e)),
  });

  const startSession = useMutation({
    mutationFn: () =>
      api.post<CodingTask>("/coding/claude/run", {
        project_id: projectId,
        workspace_path: workspacePath.trim(),
        repo_full_name: repoFullName.trim(),
        title: title.trim() || instruction.trim().slice(0, 36),
        instruction: instruction.trim(),
        auto_pr: false,
      }),
    onSuccess: (resp) => {
      setError("");
      setTitle("");
      setInstruction("");
      setShowNewSession(false);
      qc.invalidateQueries({ queryKey: ["coding-tasks"] });
      setSelectedTaskId(resp.data.id);
    },
    onError: (e) => setError(errMessage(e)),
  });

  const sendFollowup = useMutation({
    mutationFn: ({ id, message }: { id: number; message: string }) =>
      api.post<CodingTask>(`/coding/tasks/${id}/messages`, { message, auto_pr: false }),
    onSuccess: () => {
      setError("");
      setFollowupInput("");
      qc.invalidateQueries({ queryKey: ["coding-tasks"] });
    },
    onError: (e) => setError(errMessage(e)),
  });

  const loadDiff = useMutation({
    mutationFn: (id: number) =>
      api.get<{ status: string; diff: string }>(`/coding/tasks/${id}/diff`),
    onSuccess: (resp) => {
      setDiffData(resp.data);
      setShowDiff(true);
    },
    onError: (e) => setError(errMessage(e)),
  });

  const createPr = useMutation({
    mutationFn: (id: number) => api.post<CodingTask>(`/coding/tasks/${id}/pr`),
    onSuccess: () => {
      setError("");
      qc.invalidateQueries({ queryKey: ["coding-tasks"] });
    },
    onError: (e) => setError(errMessage(e)),
  });

  const removeTask = useMutation({
    mutationFn: (id: number) => api.delete(`/coding/tasks/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coding-tasks"] }),
  });

  const onStartSession = (e: FormEvent) => {
    e.preventDefault();
    if (!instruction.trim()) return;
    if (!repoFullName.trim() && !workspacePath.trim()) {
      setError("请先选择一个 GitHub 仓库或云端项目目录");
      return;
    }
    startSession.mutate();
  };

  const onSendFollowup = (e?: FormEvent) => {
    e?.preventDefault();
    if (!current || !followupInput.trim() || current.status === "running") return;
    sendFollowup.mutate({ id: current.id, message: followupInput.trim() });
  };

  return (
    <div className="space-y-5">
      {/* 顶部标题 + 状态胶囊 */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Code2 size={23} className="text-sky-500" />
            云端编码 Agent · 多轮会话工作台
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            仓库持久克隆在服务器 `/workspaces`，每个会话独立分支 + 持续上下文记忆，支持随时审查 Diff 与一键提 PR。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
              caps?.claude_available
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
            )}
          >
            <Cpu size={13} />
            {caps?.claude_available
              ? `Claude Code ${caps.claude_version.split(" ")[0] || "就绪"}`
              : "Claude Code 未安装"}
          </span>

          <button
            type="button"
            onClick={() => setShowClaudeCfg((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-600 dark:text-violet-400"
          >
            <SlidersHorizontal size={13} />
            {caps?.claude_configured
              ? `${caps.claude_model} (${caps.claude_protocol === "anthropic" ? "Anthropic" : caps.claude_protocol === "openai_responses" ? "Responses" : "OpenAI"})`
              : "配置大模型"}
          </button>

          <button
            type="button"
            onClick={() => setShowGhConfig((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
              caps?.github_configured
                ? "border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                : "border-border bg-card text-foreground",
            )}
          >
            <KeyRound size={13} />
            {caps?.github_configured ? `GitHub @${caps.github_username}` : "连接 GitHub"}
          </button>

          {caps?.github_configured && (
            <button
              type="button"
              onClick={() => {
                setShowRepos((v) => !v);
                if (!showRepos) refetchRepos();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium hover:border-primary/40"
            >
              <GitBranch size={13} />
              {showRepos ? "收起仓库" : "我的 GitHub 仓库"}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowNewSession((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1 text-xs font-semibold text-primary-foreground shadow-xs"
          >
            <MessageSquarePlus size={13} />
            新建会话
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive">
          {error}
        </div>
      )}

      {/* 大模型协议配置抽屉 */}
      {showClaudeCfg && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveClaudeCfg.mutate();
          }}
          className="space-y-3 rounded-2xl border border-violet-500/30 bg-card p-4"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">国产预设：</span>
            {DOMESTIC_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setCcProtocol(p.protocol);
                  setCcBaseUrl(p.baseUrl);
                  setCcModel(p.model);
                }}
                className="rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium hover:border-primary/50"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={ccProtocol}
              onChange={(e) =>
                setCcProtocol(e.target.value as "openai" | "openai_responses" | "anthropic")
              }
              className="rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none focus:border-primary"
            >
              <option value="anthropic">Anthropic 协议 (原生 Claude Code)</option>
              <option value="openai">OpenAI 协议 (Chat Completions)</option>
              <option value="openai_responses">OpenAI 协议 (Responses)</option>
            </select>
            <input
              value={ccBaseUrl}
              onChange={(e) => setCcBaseUrl(e.target.value)}
              placeholder="接口 Base URL"
              required
              className="rounded-xl border border-input bg-background px-3 py-2 font-mono text-xs outline-none focus:border-primary"
            />
            <input
              value={ccModel}
              onChange={(e) => setCcModel(e.target.value)}
              placeholder="模型名"
              required
              className="rounded-xl border border-input bg-background px-3 py-2 font-mono text-xs outline-none focus:border-primary"
            />
            <input
              type="password"
              value={ccApiKey}
              onChange={(e) => setCcApiKey(e.target.value)}
              placeholder={caps?.claude_configured ? "已配置 Key（留空不变）" : "API Key *"}
              className="rounded-xl border border-input bg-background px-3 py-2 font-mono text-xs outline-none focus:border-primary"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowClaudeCfg(false)}
              className="rounded-xl border border-border px-3 py-1.5 text-xs text-muted-foreground"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={saveClaudeCfg.isPending}
              className="rounded-xl bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground"
            >
              保存配置
            </button>
          </div>
        </form>
      )}

      {/* GitHub Token 配置抽屉 */}
      {showGhConfig && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (ghTokenInput.trim()) saveGhToken.mutate();
          }}
          className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-indigo-500/30 bg-card p-4"
        >
          <input
            type="password"
            value={ghTokenInput}
            onChange={(e) => setGhTokenInput(e.target.value)}
            placeholder="粘贴 GitHub Personal Access Token（需 repo 权限，ghp_...）"
            className="min-w-[260px] flex-1 rounded-xl border border-input bg-background px-3.5 py-2 font-mono text-xs outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={saveGhToken.isPending}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            验证并保存
          </button>
        </form>
      )}

      {/* GitHub 仓库选择器 */}
      {showRepos && caps?.github_configured && (
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold">
              我的 GitHub 仓库（克隆到服务器 `/workspaces` 后即可多轮改代码、执行脚本、审查 Diff）
            </span>
            <button
              type="button"
              onClick={() => refetchRepos()}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <RefreshCw size={12} className={loadingRepos ? "animate-spin" : ""} />
              刷新
            </button>
          </div>
          <div className="grid max-h-56 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
            {ghRepos.map((r) => (
              <div
                key={r.full_name}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 p-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold">{r.full_name}</div>
                  <div className="truncate text-[10px] text-muted-foreground">
                    {r.private ? "私有" : "公开"} · {r.cloned ? "已下载到服务器" : "未克隆"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => cloneRepo.mutate(r.full_name)}
                  disabled={cloneRepo.isPending}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary hover:bg-primary hover:text-primary-foreground"
                >
                  <DownloadCloud size={12} />
                  {r.cloned ? "打开会话" : "克隆"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 新建编码会话抽屉 */}
      {(showNewSession || tasks.length === 0) && (
        <form
          onSubmit={onStartSession}
          className="space-y-3 rounded-2xl border border-primary/30 bg-card p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold">开启新的编码会话（独立分支 + 持续上下文）</span>
            {workspaces.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {workspaces.map((w) => (
                  <button
                    key={w.project_id}
                    type="button"
                    onClick={() => {
                      setWorkspacePath(w.repo_path);
                      setProjectId(w.project_id);
                      if (w.name.includes("/")) setRepoFullName(w.name);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium",
                      workspacePath === w.repo_path
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground",
                    )}
                  >
                    <FolderGit2 size={11} />
                    {w.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              value={repoFullName}
              onChange={(e) => setRepoFullName(e.target.value)}
              placeholder="GitHub 仓库（如 emo-xiaoyu/snipaste-pro）"
              className="rounded-xl border border-input bg-background px-3 py-2 font-mono text-xs outline-none focus:border-primary"
            />
            <input
              value={workspacePath}
              onChange={(e) => {
                setWorkspacePath(e.target.value);
                setProjectId(null);
              }}
              placeholder="或服务器目录（留空自动克隆）"
              className="rounded-xl border border-input bg-background px-3 py-2 font-mono text-xs outline-none focus:border-primary"
            />
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="会话标题（可选）"
              className="rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none focus:border-primary"
            />
          </div>

          <div className="flex gap-2">
            <input
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              placeholder="第一句话想让 Agent 干什么？（例如：先读一下这个项目的整体架构，列出核心模块）"
              required
              className="flex-1 rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={startSession.isPending}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground shadow-xs disabled:opacity-50"
            >
              {startSession.isPending ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
              开始会话
            </button>
          </div>
        </form>
      )}

      {/* 主体：左侧会话列表 + 右侧持续对话工作区 */}
      {tasks.length > 0 && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* 左侧会话列表 */}
          <div className="space-y-2 lg:col-span-3">
            {tasks.map((t) => {
              const active = t.id === selectedTaskId;
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedTaskId(t.id)}
                  className={cn(
                    "w-full rounded-2xl border p-3.5 text-left transition-all",
                    active
                      ? "border-primary bg-primary/5 shadow-xs"
                      : "border-border bg-card hover:border-primary/30",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold">{t.title}</span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                        t.status === "running"
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                          : t.status === "failed"
                            ? "bg-destructive/15 text-destructive"
                            : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
                      )}
                    >
                      {t.status === "running" ? "思考中" : `${t.messages.length} 条`}
                    </span>
                  </div>
                  <div className="mt-1 truncate font-mono text-[10px] text-muted-foreground">
                    {t.branch || t.workspace_path}
                  </div>
                </button>
              );
            })}
          </div>

          {/* 右侧持续对话窗口 */}
          {current && (
            <div className="flex h-[calc(100vh-17rem)] min-h-[520px] flex-col overflow-hidden rounded-2xl border border-border bg-card lg:col-span-9">
              {/* 会话顶栏：分支 + 审查 Diff + 一键提 PR */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-sm font-bold">{current.title}</h2>
                    {current.branch && (
                      <span className="rounded-md bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-medium text-primary">
                        {current.branch}
                      </span>
                    )}
                    {current.claude_session_id && (
                      <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                        session 已挂载
                      </span>
                    )}
                  </div>
                  <div className="truncate font-mono text-[10px] text-muted-foreground">
                    服务器工作区：{current.workspace_path}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => (showDiff ? setShowDiff(false) : loadDiff.mutate(current.id))}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium",
                      showDiff ? "border-primary bg-primary/10 text-primary" : "border-border bg-background hover:bg-muted",
                    )}
                  >
                    <FileDiff size={13} />
                    审查 Diff
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowLog((v) => !v)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium",
                      showLog ? "border-primary bg-primary/10 text-primary" : "border-border bg-background hover:bg-muted",
                    )}
                  >
                    <Terminal size={13} />
                    日志
                  </button>

                  {current.pr_url ? (
                    <a
                      href={current.pr_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      <ExternalLink size={13} />
                      查看 PR
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => createPr.mutate(current.id)}
                      disabled={createPr.isPending || current.status === "running"}
                      className="inline-flex items-center gap-1 rounded-lg bg-foreground px-3 py-1.5 text-xs font-semibold text-background hover:opacity-90 disabled:opacity-40"
                    >
                      {createPr.isPending ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <GitPullRequest size={13} />
                      )}
                      推送并提 PR
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => removeTask.mutate(current.id)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    title="删除会话"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* 可选折叠区：Git Diff 代码审查 */}
              {showDiff && diffData && (
                <div className="max-h-56 overflow-auto border-b border-border bg-zinc-950 p-3.5 font-mono text-[11px] text-zinc-200">
                  <div className="mb-1 text-emerald-400">
                    $ git status --short
                  </div>
                  <pre className="whitespace-pre-wrap text-zinc-300">
                    {diffData.status || "（当前工作区暂无未提交的改动）"}
                  </pre>
                  {diffData.diff && (
                    <>
                      <div className="mt-2 mb-1 text-sky-400">$ git diff</div>
                      <pre className="whitespace-pre-wrap text-zinc-300">{diffData.diff}</pre>
                    </>
                  )}
                </div>
              )}

              {/* 可选折叠区：执行日志 */}
              {showLog && current.command_log && (
                <div className="max-h-44 overflow-auto border-b border-border bg-zinc-950 p-3.5 font-mono text-[11px] text-zinc-300">
                  <pre className="whitespace-pre-wrap">{current.command_log}</pre>
                </div>
              )}

              {/* 多轮对话消息流 */}
              <div className="flex-1 space-y-4 overflow-y-auto p-5">
                {current.messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      "flex",
                      m.role === "user" ? "justify-end" : "justify-start",
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
                        m.role === "user"
                          ? "rounded-br-sm bg-primary text-primary-foreground"
                          : "rounded-bl-sm border border-border bg-background text-foreground",
                      )}
                    >
                      {m.role === "assistant" ? (
                        <div className="prose prose-sm dark:prose-invert max-w-none">
                          <MarkdownView content={m.content} />
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap">{m.content}</p>
                      )}
                    </div>
                  </div>
                ))}

                {current.status === "running" && (
                  <div className="flex items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs text-amber-600 dark:text-amber-400">
                    <Loader2 size={15} className="animate-spin" />
                    <span>云端编码 Agent 正在读取/修改服务器工作区代码并执行检查…</span>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* 底部持续对话输入框 */}
              <form
                onSubmit={onSendFollowup}
                className="flex items-end gap-2 border-t border-border bg-muted/20 p-3"
              >
                <textarea
                  rows={2}
                  value={followupInput}
                  onChange={(e) => setFollowupInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      onSendFollowup();
                    }
                  }}
                  disabled={current.status === "running"}
                  placeholder={
                    current.status === "running"
                      ? "Agent 正在执行当前轮次，完成后可继续追问…"
                      : "继续在同一会话里指挥它改代码、跑测试、审查改动（Enter 发送，Shift+Enter 换行）…"
                  }
                  className="flex-1 resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={
                    current.status === "running" ||
                    sendFollowup.isPending ||
                    !followupInput.trim()
                  }
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs disabled:opacity-40"
                  title="发送"
                >
                  {sendFollowup.isPending ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
