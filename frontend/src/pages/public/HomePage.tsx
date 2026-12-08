import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Code2,
  Cpu,
  FileText,
  Film,
  Gift,
  Image as ImageIcon,
  Layers,
  NotebookPen,
  Smartphone,
  Sparkles,
  Terminal,
} from "lucide-react";

import { api, type Note, type Post, type Profile } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const AGENT_CAPABILITIES = [
  {
    icon: Bot,
    title: "长期资产数字员工",
    desc: "24/7 在线个人 Bot，具备长期记忆、定时简报与飞书/手机远程操控。",
    badge: "Personal Bot",
    color: "text-indigo-500 bg-indigo-500/10",
  },
  {
    icon: Layers,
    title: "项目管理与总结",
    desc: "看板推进多线项目，自动聚合每日记录、待办与学习进展。",
    badge: "Projects & Digest",
    color: "text-emerald-500 bg-emerald-500/10",
  },
  {
    icon: Code2,
    title: "跨项目开发 Agent",
    desc: "连接独立代码仓库与本机 Runner，远程下达编码、修 Bug 与发版任务。",
    badge: "Coding Agent",
    color: "text-sky-500 bg-sky-500/10",
  },
  {
    icon: ImageIcon,
    title: "文生图 & 视频剪辑",
    desc: "内建生图画室与 FFmpeg 智能剪辑流水线，自动成片与素材管理。",
    badge: "Media Studio",
    color: "text-fuchsia-500 bg-fuchsia-500/10",
  },
];

export function HomePage() {
  const token = useAuth((s) => s.token);

  const { data: profile } = useQuery({
    queryKey: ["public-profile"],
    queryFn: async () => (await api.get<Profile>("/profile")).data,
  });

  const { data: notes } = useQuery({
    queryKey: ["public-notes"],
    queryFn: async () => (await api.get<Note[]>("/notes/public")).data,
  });

  const { data: posts } = useQuery({
    queryKey: ["posts"],
    queryFn: async () => (await api.get<Post[]>("/posts")).data,
  });

  const publishedPosts = useMemo(
    () => (posts ?? []).filter((p) => p.status === "published").slice(0, 4),
    [posts],
  );

  const latestNotes = useMemo(
    () =>
      [...(notes ?? [])]
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        .slice(0, 4),
    [notes],
  );

  const displayName = profile?.display_name || "Kora";
  const headline =
    profile?.headline || "个人智能工作台 · 长期记忆 · 多 Agent 协同指挥中心";

  return (
    <div className="relative overflow-hidden">
      {/* 背景极简径向微光 */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-48 left-1/2 h-[32rem] w-[56rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-500/12 via-violet-500/10 to-fuchsia-500/10 blur-3xl"
      />

      <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-12 md:pt-16">
        {/* ================= Hero 指挥门户 ================= */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="relative rounded-3xl border border-border bg-card/80 p-7 shadow-sm backdrop-blur-sm md:p-12"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Kora Bot Online
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-3 py-1 text-xs text-muted-foreground">
              <Cpu size={12} />
              Multi-Agent OS
            </span>
          </div>

          <div className="mt-6 grid items-end gap-8 md:grid-cols-[1.35fr_0.65fr]">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
                {displayName}
                <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 bg-clip-text text-transparent">
                  {" "}
                  Workspace
                </span>
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
                {headline}
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to={token ? "/admin/chat" : "/login"}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition-opacity hover:opacity-90"
                >
                  <Terminal size={16} />
                  {token ? "进入 Bot 指挥台" : "登录工作台"}
                </Link>
                <Link
                  to="/m"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
                >
                  <Smartphone size={16} className="text-primary" />
                  手机 H5 操控端
                </Link>
                <Link
                  to="/bag"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-amber-500/40 hover:bg-amber-500/5"
                >
                  <Gift size={16} className="text-amber-500" />
                  3D 盲盒乐园
                </Link>
              </div>
            </div>

            {/* 实时数据概览卡 */}
            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-border/80 bg-background/70 p-4 text-center">
              <div>
                <div className="text-2xl font-bold tracking-tight text-foreground">
                  {publishedPosts.length}
                </div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">公开文章</div>
              </div>
              <div className="border-x border-border/80">
                <div className="text-2xl font-bold tracking-tight text-foreground">
                  {(notes ?? []).length}
                </div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">知识笔记</div>
              </div>
              <div>
                <div className="text-2xl font-bold tracking-tight text-primary">2,354</div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">双宇宙图鉴</div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* ================= Agent 能力矩阵 ================= */}
        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AGENT_CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="group rounded-2xl border border-border bg-card p-5 transition-all hover:border-primary/40 hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${item.color}`}>
                    <Icon size={18} />
                  </span>
                  <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {item.badge}
                  </span>
                </div>
                <h2 className="mt-4 text-sm font-semibold text-foreground">{item.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
              </div>
            );
          })}
        </section>

        {/* ================= Bento 主内容区：文章 + 笔记 + 保留的盲盒图鉴 ================= */}
        <section className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* 公开文章 */}
          <div className="rounded-2xl border border-border bg-card p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText size={17} className="text-primary" />
                <h2 className="text-base font-semibold">最新文章与复盘</h2>
              </div>
              <Link
                to="/blog"
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary"
              >
                全部文章 <ArrowRight size={13} />
              </Link>
            </div>

            <div className="mt-4 divide-y divide-border/70">
              {publishedPosts.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  暂无已发布文章，前往工作台写下第一篇思考。
                </p>
              ) : (
                publishedPosts.map((post) => (
                  <Link
                    key={post.id}
                    to={`/blog/${post.slug}`}
                    className="group flex flex-col gap-1 py-3.5 transition-colors first:pt-1 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-sm font-medium text-foreground group-hover:text-primary">
                        {post.title}
                      </h3>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {(post.published_at || post.updated_at).slice(0, 10)}
                      </span>
                    </div>
                    {post.summary && (
                      <p className="line-clamp-2 text-xs text-muted-foreground">{post.summary}</p>
                    )}
                    {post.tags.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {post.tags.slice(0, 4).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-muted px-2 py-0.5 text-[10px] text-muted-foreground"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* 右列：公开笔记 + 盲盒图鉴乐园 */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            {/* 公开笔记 */}
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <NotebookPen size={17} className="text-emerald-500" />
                  <h2 className="text-base font-semibold">公开笔记与灵感</h2>
                </div>
                <Link
                  to="/notes"
                  className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary"
                >
                  全部笔记 <ArrowRight size={13} />
                </Link>
              </div>

              <div className="mt-4 space-y-2.5">
                {latestNotes.length === 0 ? (
                  <p className="py-5 text-center text-xs text-muted-foreground">
                    暂无公开笔记，用手机 H5 速记一条吧。
                  </p>
                ) : (
                  latestNotes.map((note) => (
                    <Link
                      key={note.id}
                      to={`/notes/${note.id}`}
                      className="block rounded-xl border border-border/70 bg-background/60 p-3 transition-colors hover:border-primary/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-foreground">
                          {note.title}
                        </span>
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {note.updated_at.slice(0, 10)}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                        {note.content_md.replace(/[#>*`]/g, "").trim() || "空笔记"}
                      </p>
                    </Link>
                  ))
                )}
              </div>
            </div>

            {/* 保留模块：3D 双宇宙盲盒与官方图鉴 */}
            <div className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-card to-indigo-500/10 p-6">
              <div className="flex items-center gap-2">
                <Sparkles size={17} className="text-amber-500" />
                <h2 className="text-base font-semibold">休闲乐园 · 3D 盲盒 & 双宇宙图鉴</h2>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                工作间隙来抽一盒！完整收录 1,025 只宝可梦与 1,329 只数码宝贝官方图鉴、真实进化路线、3D 盲盒出金特效与全屏生态大牧场。
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Link
                  to="/bag"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-amber-500/25 transition-opacity hover:opacity-90"
                >
                  <Gift size={14} />
                  去抽 3D 盲盒
                </Link>
                <Link
                  to="/dex"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
                >
                  <BookOpen size={14} className="text-primary" />
                  浏览双宇宙图鉴
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 手机端与飞书协同提示条 ================= */}
        <section className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Film size={19} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                免安装手机 H5 操控端 + 飞书个人 Bot
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                支持添加到手机主屏幕（PWA），随时随地发语音/文字给个人 Bot 记笔记、查待办、派发开发与媒体剪辑任务。
              </p>
            </div>
          </div>
          <Link
            to="/m"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-foreground px-4 py-2 text-xs font-medium text-background transition-opacity hover:opacity-90"
          >
            <Smartphone size={14} />
            立即打开 /m
          </Link>
        </section>
      </div>
    </div>
  );
}
