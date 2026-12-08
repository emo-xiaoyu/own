import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Code2,
  FileCode2,
  FolderGit2,
  Loader2,
  Play,
  Sparkles,
  Terminal,
  Trash2,
} from "lucide-react";

import { MarkdownView } from "@/components/MarkdownView";
import { api, errMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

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

export function CodingAgentPage() {
  const qc = useQueryClient();
  const [workspacePath, setWorkspacePath] = useState("d:\\own");
  const [projectId, setProjectId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [instruction, setInstruction] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [error, setError] = useState("");

  // 安全终端校验
  const [cmdInput, setCmdInput] = useState("git status");
  const [cmdOutput, setCmdOutput] = useState("");

  const { data: workspaces = [] } = useQuery({
    queryKey: ["coding-workspaces"],
    queryFn: async () => (await api.get<WorkspaceInfo[]>("/coding/workspaces")).data,
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ["coding-tasks"],
    queryFn: async () => (await api.get<CodingTask[]>("/coding/tasks")).data,
  });

  useEffect(() => {
    if (selectedTaskId === null && tasks.length > 0) {
      setSelectedTaskId(tasks[0].id);
    } else if (selectedTaskId !== null && !tasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(tasks[0]?.id ?? null);
    }
  }, [tasks, selectedTaskId]);

  const dispatch = useMutation({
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

  const onDispatch = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !instruction.trim() || !workspacePath.trim()) return;
    dispatch.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <Code2 size={23} className="text-sky-500" />
          独立项目写代码 Agent
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          关联任意本地或项目看板绑定的代码仓库，自动扫描目录结构生成实现方案与完整代码补丁，经你确认后一键写入并执行构建校验。
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive">
          {error}
        </div>
      )}

      {/* 派发编码任务面板 */}
      <form onSubmit={onDispatch} className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">快捷选择项目目录：</span>
          {workspaces.map((w) => (
            <button
              key={w.project_id}
              type="button"
              onClick={() => {
                setWorkspacePath(w.repo_path);
                setProjectId(w.project_id);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                workspacePath === w.repo_path
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background text-muted-foreground hover:text-foreground",
              )}
            >
              <FolderGit2 size={12} />
              {w.name}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">目标项目本地路径 *</label>
            <input
              value={workspacePath}
              onChange={(e) => {
                setWorkspacePath(e.target.value);
                setProjectId(null);
              }}
              placeholder="例如：d:\projects\demo-app"
              required
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2 font-mono text-xs outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">开发任务标题 *</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：新增用户导出 CSV 接口与前端按钮"
              required
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-muted-foreground">详细开发需求与约束 *</label>
          <textarea
            rows={3}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="描述你要改动的模块、交互逻辑、边界条件或验收标准…"
            required
            className="w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* 内置安全终端校验条 */}
          <div className="flex flex-1 items-center gap-2">
            <Terminal size={15} className="shrink-0 text-muted-foreground" />
            <input
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              placeholder="git status / npm run build / pytest"
              className="max-w-xs flex-1 rounded-lg border border-input bg-background px-2.5 py-1.5 font-mono text-xs outline-none"
            />
            <button
              type="button"
              onClick={() => runCmd.mutate()}
              disabled={runCmd.isPending}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium hover:bg-accent"
            >
              {runCmd.isPending ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
              执行校验
            </button>
          </div>

          <button
            type="submit"
            disabled={dispatch.isPending}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/20 disabled:opacity-50"
          >
            {dispatch.isPending ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                正在分析代码库…
              </>
            ) : (
              <>
                <Sparkles size={14} />
                派发给编码 Agent
              </>
            )}
          </button>
        </div>

        {cmdOutput && (
          <pre className="max-h-48 overflow-auto rounded-xl bg-zinc-950 p-3.5 font-mono text-[11px] leading-relaxed text-zinc-200">
            {cmdOutput}
          </pre>
        )}
      </form>

      {/* 任务历史与方案补丁审阅 */}
      {tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border py-14 text-center text-xs text-muted-foreground">
          还没有编码任务，在上方填入任意项目路径和需求即可开始。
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
                    <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 text-[10px]">
                      {t.proposed_files.length} 文件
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
                    <h2 className="text-lg font-bold">{current.title}</h2>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                      {current.workspace_path}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {current.proposed_files.length > 0 && (
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              `确认将这 ${current.proposed_files.length} 个文件写入 ${current.workspace_path}？`,
                            )
                          ) {
                            applyPatch.mutate(current.id);
                          }
                        }}
                        disabled={applyPatch.isPending}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        {applyPatch.isPending ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={13} />
                        )}
                        一键写入目标项目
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
                  <pre className="mt-4 overflow-auto rounded-xl bg-zinc-950 p-3 font-mono text-[11px] text-emerald-400">
                    {current.command_log}
                  </pre>
                )}
              </div>

              {current.proposed_files.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-muted-foreground">
                    生成的代码补丁预览 ({current.proposed_files.length})
                  </h3>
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
