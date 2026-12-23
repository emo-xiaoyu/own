import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Bot,
  Code2,
  Film,
  FolderGit2,
  FolderKanban,
  Plus,
  Rocket,
  Trash2,
  User,
} from "lucide-react";

import { api, errMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Project {
  id: number;
  name: string;
  description: string;
  status: string;
  repo_path: string;
  color: string;
  progress: number;
  task_count: number;
  done_count: number;
  created_at: string;
  updated_at: string;
}

interface ProjectTask {
  id: number;
  project_id: number;
  title: string;
  description: string;
  status: "backlog" | "in_progress" | "review" | "done";
  priority: number;
  assignee: "me" | "bot" | "coding_agent" | "media_agent";
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

const COLUMNS: Array<{
  id: ProjectTask["status"];
  label: string;
  dot: string;
  next?: ProjectTask["status"];
}> = [
  { id: "backlog", label: "待规划", dot: "bg-zinc-400", next: "in_progress" },
  { id: "in_progress", label: "进行中", dot: "bg-indigo-500", next: "review" },
  { id: "review", label: "待验收", dot: "bg-amber-500", next: "done" },
  { id: "done", label: "已完成", dot: "bg-emerald-500" },
];

const ASSIGNEES: Record<
  ProjectTask["assignee"],
  { label: string; icon: typeof User; cls: string }
> = {
  me: { label: "我自己", icon: User, cls: "bg-muted text-foreground" },
  bot: { label: "Kora Bot", icon: Bot, cls: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400" },
  coding_agent: { label: "编码 Agent", icon: Code2, cls: "bg-sky-500/15 text-sky-600 dark:text-sky-400" },
  media_agent: { label: "媒体 Agent", icon: Film, cls: "bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400" },
};

const PRIORITY_BADGE = [
  { label: "低", cls: "bg-zinc-500/10 text-zinc-500" },
  { label: "中", cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  { label: "高", cls: "bg-rose-500/15 text-rose-600 dark:text-rose-400" },
];

const COLORS = ["#6366f1", "#10b981", "#0ea5e9", "#f59e0b", "#ec4899", "#8b5cf6"];

export function ProjectsPage() {
  const qc = useQueryClient();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [showNewProj, setShowNewProj] = useState(false);

  // 新建项目表单
  const [projName, setProjName] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projRepo, setProjRepo] = useState("");
  const [projColor, setProjColor] = useState(COLORS[0]);

  // 新建任务表单
  const [taskTitle, setTaskTitle] = useState("");
  const [taskPriority, setTaskPriority] = useState(1);
  const [taskAssignee, setTaskAssignee] = useState<ProjectTask["assignee"]>("me");

  const { data: projects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => (await api.get<Project[]>("/projects")).data,
  });

  useEffect(() => {
    if (activeId === null && projects.length > 0) {
      setActiveId(projects[0].id);
    } else if (activeId !== null && !projects.some((p) => p.id === activeId)) {
      setActiveId(projects[0]?.id ?? null);
    }
  }, [projects, activeId]);

  const activeProject = projects.find((p) => p.id === activeId) ?? null;

  const { data: tasks = [] } = useQuery({
    queryKey: ["project-tasks", activeId],
    queryFn: async () => (await api.get<ProjectTask[]>(`/projects/${activeId}/tasks`)).data,
    enabled: activeId !== null,
  });

  const createProject = useMutation({
    mutationFn: () =>
      api.post<Project>("/projects", {
        name: projName.trim(),
        description: projDesc.trim(),
        repo_path: projRepo.trim(),
        color: projColor,
      }),
    onSuccess: (resp) => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      setActiveId(resp.data.id);
      setProjName("");
      setProjDesc("");
      setProjRepo("");
      setShowNewProj(false);
    },
  });

  const deleteProject = useMutation({
    mutationFn: (id: number) => api.delete(`/projects/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  const createTask = useMutation({
    mutationFn: () =>
      api.post<ProjectTask>(`/projects/${activeId}/tasks`, {
        title: taskTitle.trim(),
        priority: taskPriority,
        assignee: taskAssignee,
        status: "backlog",
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-tasks", activeId] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      setTaskTitle("");
    },
  });

  const updateTask = useMutation({
    mutationFn: ({ id, patch }: { id: number; patch: Partial<ProjectTask> }) =>
      api.patch<ProjectTask>(`/projects/tasks/${id}`, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-tasks", activeId] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  const [dispatchNotice, setDispatchNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const deleteTask = useMutation({
    mutationFn: (id: number) => api.delete(`/projects/tasks/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-tasks", activeId] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  const dispatchToCoding = useMutation({
    mutationFn: (taskId: number) =>
      api.post<{ coding_task_id: number; message: string }>(`/projects/tasks/${taskId}/dispatch-coding`),
    onSuccess: (resp) => {
      setDispatchNotice({ ok: true, text: resp.data.message });
      qc.invalidateQueries({ queryKey: ["project-tasks", activeId] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["workbench-overview"] });
    },
    onError: (e) => setDispatchNotice({ ok: false, text: errMessage(e) }),
  });

  const handleAddProject = (e: FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;
    createProject.mutate();
  };

  const handleAddTask = (e: FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || activeId === null) return;
    createTask.mutate();
  };

  return (
    <div className="space-y-6">
      {/* 顶部标题 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <FolderKanban size={22} className="text-primary" />
            项目管理看板
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            按项目组织任务流，支持指派给 Kora Bot / 编码 Agent / 媒体 Agent，并绑定本地或远程代码仓库。
          </p>
        </div>
        <button
          onClick={() => setShowNewProj((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/20 hover:opacity-90"
        >
          <Plus size={15} />
          新建项目
        </button>
      </div>

      {/* 新建项目抽屉表单 */}
      {showNewProj && (
        <form
          onSubmit={handleAddProject}
          className="grid gap-3 rounded-2xl border border-primary/30 bg-card p-5 sm:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">项目名称 *</label>
            <input
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              placeholder="例如：Kora 个人工作台 / 短视频自动化"
              required
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              绑定代码目录 / Git 仓库（供编码 Agent 使用）
            </label>
            <input
              value={projRepo}
              onChange={(e) => setProjRepo(e.target.value)}
              placeholder="例如：d:\projects\my-app 或 https://github.com/..."
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-muted-foreground">项目目标简介</label>
            <input
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              placeholder="一句话描述这个项目的阶段目标"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">标识色：</span>
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setProjColor(c)}
                className={cn(
                  "h-5 w-5 rounded-full transition-transform",
                  projColor === c && "scale-125 ring-2 ring-foreground ring-offset-2 ring-offset-card",
                )}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewProj(false)}
              className="rounded-xl border border-border px-3.5 py-1.5 text-xs text-muted-foreground hover:bg-muted"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={createProject.isPending}
              className="rounded-xl bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground"
            >
              创建项目
            </button>
          </div>
        </form>
      )}

      {/* 项目选择条 */}
      {projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 py-14 text-center">
          <FolderKanban size={32} className="mx-auto text-muted-foreground/50" />
          <p className="mt-3 text-sm font-medium">还没有任何项目</p>
          <p className="mt-1 text-xs text-muted-foreground">
            点击右上角「新建项目」，开始规划你的开发、内容创作或学习项目。
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {projects.map((p) => {
              const active = p.id === activeId;
              return (
                <button
                  key={p.id}
                  onClick={() => setActiveId(p.id)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all",
                    active
                      ? "border-primary bg-primary/10 text-primary shadow-xs"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                  <span>{p.name}</span>
                  <span className="rounded-md bg-background/80 px-1.5 py-0.5 text-[10px]">
                    {p.done_count}/{p.task_count}
                  </span>
                </button>
              );
            })}
          </div>

          {activeProject && (
            <div className="space-y-5">
              {/* 当前项目信息条 + 进度 */}
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: activeProject.color }}
                      />
                      <h2 className="text-lg font-bold">{activeProject.name}</h2>
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        进度 {activeProject.progress}%
                      </span>
                    </div>
                    {activeProject.description && (
                      <p className="text-xs text-muted-foreground">{activeProject.description}</p>
                    )}
                    {activeProject.repo_path && (
                      <div className="inline-flex items-center gap-1.5 rounded-lg bg-muted/70 px-2.5 py-1 text-[11px] font-mono text-muted-foreground">
                        <FolderGit2 size={13} className="text-primary" />
                        {activeProject.repo_path}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      if (confirm(`确认删除项目「${activeProject.name}」及其所有任务？`)) {
                        deleteProject.mutate(activeProject.id);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 size={14} />
                    删除项目
                  </button>
                </div>

                {/* 进度条 */}
                <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${activeProject.progress}%`,
                      backgroundColor: activeProject.color,
                    }}
                  />
                </div>

                {/* 快速加任务条 */}
                <form onSubmit={handleAddTask} className="mt-4 flex flex-wrap gap-2">
                  <input
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="添加新任务（例如：让编码 Agent 给首页加上快捷键面板）…"
                    className="min-w-[220px] flex-1 rounded-xl border border-input bg-background px-3.5 py-2 text-sm outline-none focus:border-primary"
                  />
                  <select
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value as ProjectTask["assignee"])}
                    className="rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none"
                  >
                    <option value="me">👤 我自己</option>
                    <option value="bot">🤖 Kora Bot</option>
                    <option value="coding_agent">💻 编码 Agent</option>
                    <option value="media_agent">🎬 媒体 Agent</option>
                  </select>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(Number(e.target.value))}
                    className="rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none"
                  >
                    <option value={2}>🔴 高优</option>
                    <option value={1}>🟡 中优</option>
                    <option value={0}>⚪ 低优</option>
                  </select>
                  <button
                    type="submit"
                    disabled={createTask.isPending}
                    className="inline-flex items-center gap-1 rounded-xl bg-foreground px-4 py-2 text-xs font-semibold text-background hover:opacity-90"
                  >
                    <Plus size={14} />
                    添加任务
                  </button>
                </form>
                {dispatchNotice && (
                  <div
                    className={cn(
                      "mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-xs",
                      dispatchNotice.ok
                        ? "bg-sky-500/10 text-sky-700 dark:text-sky-300"
                        : "bg-destructive/10 text-destructive",
                    )}
                  >
                    <span>{dispatchNotice.text}</span>
                    {dispatchNotice.ok && (
                      <Link to="/admin/coding" className="font-semibold underline">
                        前往编码 Agent 执行 →
                      </Link>
                    )}
                  </div>
                )}
              </div>

              {/* 四列看板 */}
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {COLUMNS.map((col) => {
                  const colTasks = tasks.filter((t) => t.status === col.id);
                  return (
                    <div
                      key={col.id}
                      className="flex flex-col rounded-2xl border border-border bg-muted/30 p-3"
                    >
                      <div className="mb-3 flex items-center justify-between px-1">
                        <span className="flex items-center gap-2 text-xs font-semibold">
                          <span className={cn("h-2 w-2 rounded-full", col.dot)} />
                          {col.label}
                        </span>
                        <span className="rounded-full bg-card px-2 py-0.5 text-[10px] text-muted-foreground">
                          {colTasks.length}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {colTasks.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-border/80 py-6 text-center text-[11px] text-muted-foreground">
                            暂无任务
                          </div>
                        ) : (
                          colTasks.map((task) => {
                            const assign = ASSIGNEES[task.assignee] ?? ASSIGNEES.me;
                            const AssignIcon = assign.icon;
                            const prio = PRIORITY_BADGE[task.priority] ?? PRIORITY_BADGE[1];
                            return (
                              <div
                                key={task.id}
                                className="group rounded-xl border border-border bg-card p-3 shadow-2xs transition-colors hover:border-primary/40"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-xs font-medium leading-relaxed text-foreground">
                                    {task.title}
                                  </p>
                                  <button
                                    onClick={() => deleteTask.mutate(task.id)}
                                    className="opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                                    title="删除任务"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className={cn(
                                        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                                        assign.cls,
                                      )}
                                    >
                                      <AssignIcon size={10} />
                                      {assign.label}
                                    </span>
                                    <span
                                      className={cn(
                                        "rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                                        prio.cls,
                                      )}
                                    >
                                      {prio.label}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    {col.id !== "done" && (
                                      <button
                                        type="button"
                                        onClick={() => dispatchToCoding.mutate(task.id)}
                                        disabled={dispatchToCoding.isPending}
                                        title="一键派发给云端编码 Agent"
                                        className="inline-flex items-center gap-0.5 rounded-md bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-medium text-sky-700 hover:bg-sky-500 hover:text-white dark:text-sky-300"
                                      >
                                        <Rocket size={10} />
                                        派码
                                      </button>
                                    )}
                                    {col.next && (
                                      <button
                                        onClick={() =>
                                          updateTask.mutate({
                                            id: task.id,
                                            patch: { status: col.next },
                                          })
                                        }
                                        className="inline-flex items-center gap-0.5 rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary hover:bg-primary hover:text-primary-foreground"
                                      >
                                        推进 <ArrowRight size={10} />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
