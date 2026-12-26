import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Circle, ListTodo, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { api, errMessage, type Todo } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const PRIORITY_LABELS: Record<number, string> = { 0: "低优", 1: "中优", 2: "高优" };
type Filter = "all" | "open" | "done";

export function TodosPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>("all");
  const [newTitle, setNewTitle] = useState("");
  const [newPriority, setNewPriority] = useState(1);
  const [newDue, setNewDue] = useState("");
  const [error, setError] = useState("");

  const { data: todos, isLoading } = useQuery({
    queryKey: ["todos"],
    queryFn: async () => (await api.get<Todo[]>("/todos")).data,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["todos"] });
    queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
  };

  const addMutation = useMutation({
    mutationFn: async () =>
      api.post<Todo>("/todos", {
        title: newTitle.trim(),
        priority: newPriority,
        due_date: newDue ? new Date(newDue).toISOString() : null,
      }),
    onSuccess: () => {
      setNewTitle("");
      setNewDue("");
      setError("");
      invalidate();
    },
    onError: (e) => setError(errMessage(e)),
  });

  const toggleMutation = useMutation({
    mutationFn: (todo: Todo) => api.put<Todo>(`/todos/${todo.id}`, { done: !todo.done }),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/todos/${id}`),
    onSuccess: invalidate,
  });

  const onAdd = () => {
    if (newTitle.trim()) addMutation.mutate();
  };

  const allTodos = todos ?? [];
  const openCount = allTodos.filter((t) => !t.done).length;
  const doneCount = allTodos.length - openCount;
  const visible = allTodos.filter((t) =>
    filter === "all" ? true : filter === "open" ? !t.done : t.done,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="EXECUTION · TASKS"
        title="任务待办"
        description="聚焦近期个人行动清单，支持三级优先级与截止时间提醒（开启自动化后每日晨报会自动推送临期事项）。"
        icon={ListTodo}
        actions={
          <div className="flex items-center gap-1.5">
            <Badge variant="warning">待处理 {openCount}</Badge>
            <Badge variant="success">已完成 {doneCount}</Badge>
          </div>
        }
      />

      {/* 快速新增栏 */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-2.5 p-4">
          <Input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onAdd()}
            placeholder="输入待办事项，按回车快速添加…"
            className="min-w-52 flex-1"
          />
          <Select
            value={newPriority}
            onChange={(e) => setNewPriority(Number(e.target.value))}
            className="w-24"
            aria-label="优先级"
          >
            <option value={0}>⚪ 低优</option>
            <option value={1}>🟡 中优</option>
            <option value={2}>🔴 高优</option>
          </Select>
          <Input
            type="datetime-local"
            value={newDue}
            onChange={(e) => setNewDue(e.target.value)}
            className="w-56"
            aria-label="截止时间"
          />
          <Button onClick={onAdd} disabled={addMutation.isPending || !newTitle.trim()}>
            <Plus size={15} />
            添加待办
          </Button>
        </CardContent>
      </Card>
      {error && <p className="text-xs text-destructive">{error}</p>}

      {/* 分段筛选 */}
      <div className="inline-flex rounded-xl border border-border bg-card p-1">
        {(
          [
            ["all", `全部 (${allTodos.length})`],
            ["open", `未完成 (${openCount})`],
            ["done", `已完成 (${doneCount})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={cn(
              "rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors",
              filter === key
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 待办列表 */}
      {isLoading ? (
        <p className="py-10 text-center text-xs text-muted-foreground">加载中…</p>
      ) : !visible.length ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center text-sm text-muted-foreground">
          当前筛选下没有待办事项 ✨
        </div>
      ) : (
        <ul className="space-y-2">
          {visible.map((todo) => (
            <li
              key={todo.id}
              className="group flex items-center gap-3 rounded-2xl border border-border/90 bg-card px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-primary/35"
            >
              <button
                type="button"
                onClick={() => toggleMutation.mutate(todo)}
                className="shrink-0 text-muted-foreground transition-colors hover:text-primary"
                aria-label={todo.done ? "标记为未完成" : "标记为完成"}
              >
                {todo.done ? (
                  <CheckCircle2 size={18} className="text-emerald-500" />
                ) : (
                  <Circle size={18} />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "truncate text-sm font-medium",
                    todo.done && "text-muted-foreground line-through",
                  )}
                >
                  {todo.title}
                </p>
                {todo.due_date && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    截止 {formatDateTime(todo.due_date)}
                  </p>
                )}
              </div>
              {todo.priority > 0 && (
                <Badge variant={todo.priority === 2 ? "destructive" : "warning"}>
                  {PRIORITY_LABELS[todo.priority]}
                </Badge>
              )}
              <Button
                variant="ghost"
                size="icon"
                aria-label="删除待办"
                onClick={() => deleteMutation.mutate(todo.id)}
                className="opacity-70 group-hover:opacity-100"
              >
                <Trash2 size={14} className="text-muted-foreground hover:text-destructive" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
