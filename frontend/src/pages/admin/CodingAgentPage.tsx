import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Code2,
  Cpu,
  DownloadCloud,
  FileCode2,
  FolderGit2,
  GitBranch,
  KeyRound,
  Loader2,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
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

interface ProposedFile {
  path: string;
  summary: string;
  content: string;
}

interface CodingTask {
  id: number;
  project_id: number | null;
  workspace_path: string;
  title: string;
  instruction: string;
  status: string;
  plan_md: string;
  proposed_files: ProposedFile[];
  command_log: string;
  created_at: string;
  updated_at: string;
}

const DOMESTIC_PRESETS = [
  {
    label: "智谱 GLM (Coding Plan)",
    baseUrl: "https://open.bigmodel.cn/api/anthropic",
    model: "glm-4.7",
  },
  {
    label: "DeepSeek 官方",
    baseUrl: "https://api.deepseek.com/anthropic",
    model: "deepseek-chat",
  },
  {
    label: "Kimi / Moonshot",
    baseUrl: "https://api.moonshot.cn/anthropic",
    model: "kimi-k2-0905-preview",
  },
  {
    label: "MiniMax",
    baseUrl: "https://api.minimaxi.com/anthropic",
    model: "MiniMax-M1",
  },
  {
    label: "阿里百炼 (Qwen)",
    baseUrl: "https://dashscope.aliyuncs.com/apps/anthropic",
    model: "qwen3-coder-plus",
  },
];

export function CodingAgentPage() {
  const qc = useQueryClient();
  const [engine, setEngine] = useState<"claude" | "patch">("claude");
  const [repoFullName, setRepoFullName] = useState("");
  const [workspacePath, setWorkspacePath] = useState("");
  const [projectId, setProjectId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [instruction, setInstruction] = useState("");
  const [autoPr, setAutoPr] = useState(true);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [error, setError] = useState("");

  // 国产大模型配置抽屉（支持全部 3 种协议）
  const [showClaudeCfg, setShowClaudeCfg] = useState(false);
  const [ccProtocol, setCcProtocol] = useState<"openai" | "openai_responses" | "anthropic">("anthropic");
  const [ccBaseUrl, setCcBaseUrl] = useState("https://open.bigmodel.cn/api/anthropic");
  const [ccApiKey, setCcApiKey] = useState("");
  const [ccModel, setCcModel] = useState("glm-4.7");

  // GitHub 配置抽屉
  const [showGhConfig, setShowGhConfig] = useState(false);
  const [ghTokenInput, setGhTokenInput] = useState("");
  const [showRepos, setShowRepos] = useState(false);

  // 安全终端校验
  const [cmdInput, setCmdInput] = useState("git status");
  const [cmdOutput, setCmdOutput] = useState("");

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
      return list.some((t) => t.status === "running") ? 3000 : false;
    },
  });

  useEffect(() => {
    if (selectedTaskId === null && tasks.length > 0) {
      setSelectedTaskId(tasks[0].id);
    } else if (selectedTaskId !== null && !tasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(tasks[0]?.id ?? null);
    }
  }, [tasks, selectedTaskId]);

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
      qc.invalidateQueries({ queryKey: ["github-repos"] });
      qc.invalidateQueries({ queryKey: ["coding-workspaces"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (e) => setError(errMessage(e)),
  });

  const runClaude = useMutation({
    mutationFn: () =>
      api.post<CodingTask>("/coding/claude/run", {
        project_id: projectId,
        workspace_path: workspacePath.trim(),
        repo_full_name: repoFullName.trim(),
        title: title.trim(),
        instruction: instruction.trim(),
        auto_pr: autoPr,
      }),
    onSuccess: (resp) => {
      setError("");
      setTitle("");
      setInstruction("");
      qc.invalidateQueries({ queryKey: ["coding-tasks"] });
      setSelectedTaskId(resp.data.id);
    },
    onError: (e) => setError(errMessage(e)),
  });

  const dispatchPatch = useMutation({
    mutationFn: () =>
      api.post<CodingTask>("/coding/tasks", {
        project_id: projectId,
        workspace_path: workspacePath.trim(),
        title: title.trim(),
        instruction: instruction.trim(),
      }),
    onSuccess: (resp) => {
      setError("");
      setTitle("");
      setInstruction("");
      qc.invalidateQueries({ queryKey: ["coding-tasks"] });
      setSelectedTaskId(resp.data.id);
    },
    onError: (e) => setError(errMessage(e)),
  });

  const applyPatch = useMutation({
    mutationFn: (id: number) => api.post<CodingTask>(`/coding/tasks/${id}/apply`),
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

  const runCmd = useMutation({
    mutationFn: () =>
      api.post<{ returncode: number; stdout: string; stderr: string }>("/coding/exec", {
        workspace_path: workspacePath.trim(),
        command: cmdInput.trim(),
      }),
    onSuccess: (resp) => {
      setError("");
      const { returncode, stdout, stderr } = resp.data;
      setCmdOutput(
        `$ ${cmdInput}\n[exit ${returncode}]\n${stdout}${stderr ? `\n--- stderr ---\n${stderr}` : ""}`,
      );
    },
    onError: (e) => setError(errMessage(e)),
  });

  const current = tasks.find((t) => t.id === selectedTaskId) ?? null;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !instruction.trim()) return;
    if (engine === "claude") {
      if (!repoFullName.trim() && !workspacePath.trim()) {
        setError("请先选择一个 GitHub 仓库或填入目标目录路径");
        return;
      }
      runClaude.mutate();
    } else {
      if (!workspacePath.trim()) {
        setError("补丁模式需要指定目录路径");
        return;
      }
      dispatchPatch.mutate();
    }
  };

  return (
    <div className="space-y-6">
      {/* 顶部标题 + 状态栏 */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Code2 size={23} className="text-sky-500" />
            云端编码 Agent · Claude Code × 国产大模型
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            国内服务器免代理直连智谱 GLM / DeepSeek / Kimi / Qwen，自动克隆 GitHub 仓库、多步改代码并创建 Pull Request。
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
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              caps?.claude_configured
                ? "border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-400"
                : "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400",
            )}
          >
            <SlidersHorizontal size={13} />
            {caps?.claude_configured
              ? `${caps.claude_model} (${caps.claude_protocol === "anthropic" ? "Anthropic" : caps.claude_protocol === "openai_responses" ? "Responses" : "OpenAI"})`
              : "配置大模型协议"}
          </button>

          <button
            type="button"
            onClick={() => setShowGhConfig((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              caps?.github_configured
                ? "border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                : "border-border bg-card text-foreground hover:border-primary/40",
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
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive">
          {error}
        </div>
      )}

      {/* 国产大模型 Anthropic 兼容配置抽屉 */}
      {showClaudeCfg && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveClaudeCfg.mutate();
          }}
          className="space-y-3 rounded-2xl border border-violet-500/30 bg-card p-4"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">一键填入国产预设：</span>
            {DOMESTIC_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setCcProtocol("anthropic");
                  setCcBaseUrl(p.baseUrl);
                  setCcModel(p.model);
                }}
                className="rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium hover:border-primary/50 hover:text-primary"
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
              <option value="anthropic">Anthropic 协议 (Messages · 原生 Claude Code)</option>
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
              placeholder="模型名（如 glm-5.4 / deepseek-chat）"
              required
              className="rounded-xl border border-input bg-background px-3 py-2 font-mono text-xs outline-none focus:border-primary"
            />
            <input
              type="password"
              value={ccApiKey}
              onChange={(e) => setCcApiKey(e.target.value)}
              placeholder={caps?.claude_configured ? "已配置 Key（留空保持不变）" : "粘贴你的 API Key *"}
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground"
            >
              {saveClaudeCfg.isPending && <Loader2 size={12} className="animate-spin" />}
              保存模型配置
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
            placeholder="粘贴 GitHub Personal Access Token（需 repo 权限，ghp_... 或 github_pat_...）"
            className="min-w-[260px] flex-1 rounded-xl border border-input bg-background px-3.5 py-2 font-mono text-xs outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={saveGhToken.isPending}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            {saveGhToken.isPending && <Loader2 size={13} className="animate-spin" />}
            验证并保存
          </button>
        </form>
      )}

      {/* GitHub 仓库选择器 */}
      {showRepos && caps?.github_configured && (
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold">
              你的 GitHub 仓库（点击一键克隆到云端并选中）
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
          <div className="grid max-h-60 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
            {ghRepos.map((r) => (
              <div
                key={r.full_name}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs transition-colors",
                  repoFullName === r.full_name
                    ? "border-primary bg-primary/5"
                    : "border-border bg-background/60",
                )}
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold">{r.full_name}</div>
                  <div className="truncate text-[10px] text-muted-foreground">
                    {r.private ? "私有" : "公开"} · {r.default_branch}
                    {r.cloned ? " · 已拉取" : ""}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => cloneRepo.mutate(r.full_name)}
                  disabled={cloneRepo.isPending}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary hover:bg-primary hover:text-primary-foreground"
                >
                  <DownloadCloud size={12} />
                  {r.cloned ? "拉取/选中" : "克隆"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 派发编码任务面板 */}
      <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1.5 rounded-xl bg-muted p-1">
            <button
              type="button"
              onClick={() => setEngine("claude")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                engine === "claude" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground",
              )}
            >
              <Zap size={13} className="text-amber-500" />
              云端 Claude Code（国产大模型）
            </button>
            <button
              type="button"
              onClick={() => setEngine("patch")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                engine === "patch" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground",
              )}
            >
              <Sparkles size={13} className="text-indigo-500" />
              方案补丁模式
            </button>
          </div>

          {workspaces.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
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
                      : "border-border bg-background text-muted-foreground hover:text-foreground",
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
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">
              GitHub 仓库（owner/repo，可自动克隆）
            </label>
            <input
              value={repoFullName}
              onChange={(e) => setRepoFullName(e.target.value)}
              placeholder="例如：emo-xiaoyu/own"
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2 font-mono text-xs outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">
              或指定云端目录路径（克隆后自动填入）
            </label>
            <input
              value={workspacePath}
              onChange={(e) => {
                setWorkspacePath(e.target.value);
                setProjectId(null);
              }}
              placeholder={caps?.workspaces_root ? `${caps.workspaces_root}/repo` : "/workspaces/repo"}
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2 font-mono text-xs outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">任务标题 *</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：给 README 增加部署说明并修复小 Bug"
              required
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-muted-foreground">给 Claude Code 的详细指令 *</label>
          <textarea
            rows={3}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="例如：阅读项目结构，修复登录页错误提示样式，并确保代码整洁无语法错误。"
            required
            className="w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {engine === "claude" && (
              <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={autoPr}
                  onChange={(e) => setAutoPr(e.target.checked)}
                  className="rounded border-input accent-primary"
                />
                改完自动提交新分支并创建 GitHub PR
              </label>
            )}

            {workspacePath && (
              <div className="flex items-center gap-1.5">
                <Terminal size={14} className="text-muted-foreground" />
                <input
                  value={cmdInput}
                  onChange={(e) => setCmdInput(e.target.value)}
                  className="w-40 rounded-lg border border-input bg-background px-2 py-1 font-mono text-[11px] outline-none"
                />
                <button
                  type="button"
                  onClick={() => runCmd.mutate()}
                  disabled={runCmd.isPending}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted px-2.5 py-1 text-[11px] font-medium hover:bg-accent"
                >
                  {runCmd.isPending ? <Loader2 size={11} className="animate-spin" /> : <Play size={11} />}
                  校验
                </button>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={runClaude.isPending || dispatchPatch.isPending}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/20 disabled:opacity-50"
          >
            {runClaude.isPending || dispatchPatch.isPending ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                派发中…
              </>
            ) : engine === "claude" ? (
              <>
                <Zap size={14} />
                派发给云端 Claude Code
              </>
            ) : (
              <>
                <Sparkles size={14} />
                生成代码补丁方案
              </>
            )}
          </button>
        </div>

        {cmdOutput && (
          <pre className="max-h-44 overflow-auto rounded-xl bg-zinc-950 p-3 font-mono text-[11px] text-zinc-200">
            {cmdOutput}
          </pre>
        )}
      </form>

      {/* 任务执行列表与详细日志/PR 结果 */}
      {tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border py-14 text-center text-xs text-muted-foreground">
          还没有编码任务。点右上角配置国产大模型和 GitHub Token，即可 24 小时云端自动改代码提 PR！
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-4">
            {tasks.map((t) => {
              const active = t.id === selectedTaskId;
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedTaskId(t.id)}
                  className={cn(
                    "w-full rounded-2xl border p-4 text-left transition-all",
                    active
                      ? "border-primary bg-primary/5 shadow-xs"
                      : "border-border bg-card hover:border-primary/30",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{t.title}</span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        t.status === "running"
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                          : t.status === "failed"
                            ? "bg-destructive/15 text-destructive"
                            : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
                      )}
                    >
                      {t.status === "running" ? "执行中…" : t.status === "failed" ? "失败" : "完成"}
                    </span>
                  </div>
                  <div className="mt-1 truncate font-mono text-[10px] text-muted-foreground">
                    {t.workspace_path}
                  </div>
                </button>
              );
            })}
          </div>

          {current && (
            <div className="space-y-4 lg:col-span-8">
              <div className="rounded-2xl border border-border bg-card p-6">
                <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold">{current.title}</h2>
                      {current.status === "running" && (
                        <Loader2 size={16} className="animate-spin text-amber-500" />
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                      {current.workspace_path}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {current.proposed_files.length > 0 && (
                      <button
                        onClick={() => {
                          if (confirm(`确认将 ${current.proposed_files.length} 个文件写入工作区？`)) {
                            applyPatch.mutate(current.id);
                          }
                        }}
                        disabled={applyPatch.isPending}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        <CheckCircle2 size={13} />
                        一键写入
                      </button>
                    )}
                    <button
                      onClick={() => removeTask.mutate(current.id)}
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="prose prose-sm dark:prose-invert mt-4 max-w-none">
                  <MarkdownView content={current.plan_md} />
                </div>

                {current.command_log && (
                  <div className="mt-4">
                    <div className="mb-1.5 text-[11px] font-semibold text-muted-foreground">
                      执行日志
                    </div>
                    <pre className="max-h-72 overflow-auto rounded-xl bg-zinc-950 p-3.5 font-mono text-[11px] leading-relaxed text-zinc-200">
                      {current.command_log}
                    </pre>
                  </div>
                )}
              </div>

              {current.proposed_files.length > 0 && (
                <div className="space-y-3">
                  {current.proposed_files.map((f, idx) => (
                    <div
                      key={idx}
                      className="overflow-hidden rounded-2xl border border-border bg-card"
                    >
                      <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-2">
                        <span className="flex items-center gap-1.5 font-mono text-xs font-semibold">
                          <FileCode2 size={14} className="text-sky-500" />
                          {f.path}
                        </span>
                        <span className="text-[11px] text-muted-foreground">{f.summary}</span>
                      </div>
                      <pre className="max-h-72 overflow-auto p-4 font-mono text-xs leading-relaxed">
                        {f.content}
                      </pre>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
