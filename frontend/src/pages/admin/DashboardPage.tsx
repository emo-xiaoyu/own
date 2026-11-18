import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { animate } from "animejs";
import { Flower2, ListTodo, MessageSquare, Sprout, type LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GardenBeds } from "@/components/garden/GardenBeds";
import { api, type ChatSession, type Note, type Post, type Todo } from "@/lib/api";
import { notePlantState } from "@/lib/botany";
import { formatDateTime } from "@/lib/format";

/** Anime.js 数字滚动 */
function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const state = { v: 0 };
    const animation = animate(state, {
      v: value,
      duration: 900,
      ease: "outQuad",
      onUpdate: () => {
        if (ref.current) ref.current.textContent = String(Math.round(state.v));
      },
    });
    return () => {
      animation.pause();
    };
  }, [value]);

  return <span ref={ref}>{value}</span>;
}

const CARD_TINTS = [
  { chip: "var(--gh-leaf-soft)", color: "var(--gh-leaf-deep)" },
  { chip: "var(--gh-terra-soft)", color: "var(--gh-terra)" },
  { chip: "var(--gh-bloom-soft)", color: "var(--gh-bloom)" },
  { chip: "var(--gh-sky-soft)", color: "var(--gh-sky)" },
];

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  to,
  tint,
}: {
  label: string;
  value: number | null;
  hint?: string;
  icon: LucideIcon;
  to: string;
  tint: { chip: string; color: string };
}) {
  return (
    <Link to={to}>
      <Card className="transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md hover:shadow-primary/10">
        <CardContent className="flex items-center gap-4 p-5">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ background: tint.chip, color: tint.color }}
          >
            <Icon size={22} />
          </div>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="font-display text-3xl font-bold leading-tight">
              {value === null ? "…" : <CountUp value={value} />}
            </p>
            {hint && <p className="truncate text-xs text-muted-foreground">{hint}</p>}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export function DashboardPage() {
  const { data: notes } = useQuery({
    queryKey: ["notes"],
    queryFn: async () => (await api.get<Note[]>("/notes")).data,
  });
  const { data: todos } = useQuery({
    queryKey: ["todos"],
    queryFn: async () => (await api.get<Todo[]>("/todos")).data,
  });
  const { data: posts } = useQuery({
    queryKey: ["posts", "admin"],
    queryFn: async () => (await api.get<Post[]>("/posts", { params: { include_drafts: true } })).data,
  });
  const { data: sessions } = useQuery({
    queryKey: ["chat-sessions"],
    queryFn: async () => (await api.get<ChatSession[]>("/chat/sessions")).data,
  });

  const pendingTodos = (todos ?? []).filter((t) => !t.done);
  const published = (posts ?? []).filter((p) => p.status === "published").length;
  const drafts = (posts ?? []).filter((p) => p.status === "draft").length;

  const nurseryHint = (() => {
    if (!notes) return undefined;
    const bloom = notes.filter((n) => notePlantState(n) === "bloom").length;
    const wilted = notes.filter((n) => notePlantState(n) === "wilted").length;
    const sprout = notes.filter((n) => notePlantState(n) === "sprout").length;
    return `开花 ${bloom} · 幼苗 ${sprout} · 打蔫 ${wilted}`;
  })();

  const today = new Date().toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.35em]" style={{ color: "var(--gh-leaf)" }}>
            OWNER'S SHED · 农事台
          </p>
          <h1 className="font-display mt-1.5 text-2xl font-bold tracking-wide">今日农事</h1>
        </div>
        <p className="text-sm text-muted-foreground">{today}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="苗圃 · 笔记"
          value={notes ? notes.length : null}
          hint={nurseryHint}
          icon={Sprout}
          to="/admin/notes"
          tint={CARD_TINTS[0]}
        />
        <StatCard
          label="农事 · 未完成"
          value={todos ? pendingTodos.length : null}
          hint={todos ? `共 ${todos.length} 条` : undefined}
          icon={ListTodo}
          to="/admin/todos"
          tint={CARD_TINTS[1]}
        />
        <StatCard
          label="标本 · 文章"
          value={posts ? posts.length : null}
          hint={posts ? `已发布 ${published} · 草稿 ${drafts}` : undefined}
          icon={Flower2}
          to="/admin/posts"
          tint={CARD_TINTS[2]}
        />
        <StatCard
          label="园丁 · 会话"
          value={sessions ? sessions.length : null}
          icon={MessageSquare}
          to="/admin/chat"
          tint={CARD_TINTS[3]}
        />
      </div>

      {/* 苗圃实景：全量笔记的花园视图，点植物进苗圃 */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="font-display">苗圃实景</CardTitle>
          <Link to="/admin/notes" className="text-sm text-primary hover:underline">
            去苗圃干活
          </Link>
        </CardHeader>
        <CardContent>
          <GardenBeds notes={notes ?? []} linkTo={() => "/admin/notes"} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="font-display">最近的农事</CardTitle>
          <Link to="/admin/todos" className="text-sm text-primary hover:underline">
            查看全部
          </Link>
        </CardHeader>
        <CardContent>
          {!pendingTodos.length ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              今天的农事都完成了，去花园里走走 🌿
            </p>
          ) : (
            <ul className="divide-y">
              {pendingTodos.slice(0, 6).map((todo) => (
                <li key={todo.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="truncate text-sm">{todo.title}</span>
                  <div className="flex shrink-0 items-center gap-2">
                    {todo.priority === 2 && <Badge variant="destructive">急</Badge>}
                    {todo.priority === 0 && <Badge variant="secondary">缓</Badge>}
                    <span className="text-xs text-muted-foreground">
                      {todo.due_date ? `截止 ${formatDateTime(todo.due_date)}` : ""}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
