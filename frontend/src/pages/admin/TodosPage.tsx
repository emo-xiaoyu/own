import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { api, errMessage, type Todo } from "@/lib/api";
import { formatDateTime, toLocalInputValue } from "@/lib/format";
import { cn } from "@/lib/utils";

const PRIORITY_LABELS: Record<number, string> = { 0: "低", 1: "中", 2: "高" };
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

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["todos"] });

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
    mutationFn: (todo: Todo) =>
      api.put<Todo>(`/todos/${todo.id}`, { done: !todo.done }),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/todos/${id}`),
    onSuccess: invalidate,
  });

  const onAdd = () => {
    if (newTitle.trim()) addMutation.mutate();
  };

  const visible = (todos ?? []).filter((t) =>
    filter === "all" ? true : filter === "open" ? !t.done : t.done,
  );

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold tracking-wide">农事历 · 待办</h1>

      {/* 新增 */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onAdd()}
          placeholder="要做什么？回车快速添加"
          className="min-w-48 flex-1"
        />
        <Select
          value={newPriority}
          onChange={(e) => setNewPriority(Number(e.target.value))}
          className="w-20"
          aria-label="优先级"
        >
          <option value={0}>低</option>
          <option value={1}>中</option>
          <option value={2}>高</option>
        </Select>
        <Input
          type="datetime-local"
          value={newDue}
          onChange={(e) => setNewDue(e.target.value)}
          className="w-56"
          aria-label="截止时间"
        />
        <Button onClick={onAdd} disabled={addMutation.isPending || !newTitle.trim()}>
          <Plus size={16} />
          添加
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}

      {/* 过滤 */}
      <div className="flex gap-1">
        {(
          [
            ["all", "全部"],
            ["open", "未完成"],
            ["done", "已完成"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm transition-colors",
              filter === key
                ? "bg-primary/10 font-medium text-primary"
                : "text-muted-foreground hover:bg-accent",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 列表 */}
      {isLoading ? (
        <p className="text-sm text-muted-foreground">加载中…</p>
      ) : !visible.length ? (
        <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          这里空空如也
        </p>
      ) : (
        <ul className="space-y-2">
          {visible.map((todo) => (
            <li
              key={todo.id}
              className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3"
            >
              <input
                type="checkbox"
                checked={todo.done}
                onChange={() => toggleMutation.mutate(todo)}
                className="h-4 w-4 shrink-0 accent-[var(--primary)]"
                aria-label={todo.done ? "标记为未完成" : "标记为完成"}
              />
              <div className="min-w-0 flex-1">
                <p className={cn("truncate text-sm", todo.done && "text-muted-foreground line-through")}>
                  {todo.title}
                </p>
                {todo.due_date && (
                  <p className="text-xs text-muted-foreground">截止 {formatDateTime(todo.due_date)}</p>
                )}
              </div>
              {todo.priority > 0 && (
                <Badge variant={todo.priority === 2 ? "destructive" : "secondary"}>
                  {PRIORITY_LABELS[todo.priority]}
                </Badge>
              )}
              <Button
                variant="ghost"
                size="icon"
                aria-label="删除待办"
                onClick={() => {
                  if (window.confirm(`删除待办「${todo.title}」？`)) {
                    deleteMutation.mutate(todo.id);
                  }
                }}
              >
                <Trash2 size={15} className="text-muted-foreground" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
