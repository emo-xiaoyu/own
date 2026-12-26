import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Code2,
  FileText,
  Film,
  Gift,
  HardDrive,
  Layers,
  NotebookPen,
  Smartphone,
  Sparkles,
  Terminal,
} from "lucide-react";

import { KoraLogo } from "@/components/BrandLogo";
import { Badge } from "@/components/ui/badge";
import { api, type Note, type Post, type Profile } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const AGENT_CAPABILITIES = [
  {
    icon: Bot,
    title: "长期记忆中枢 Bot",
    desc: "24×7 在线个人助手，具备跨会话长期记忆、全域工具调度与飞书/Telegram/Webhook 主动触达。",
    badge: "Agent Core",
    color: "text-primary bg-primary/10",
  },
  {
    icon: Layers,
    title: "项目看板与自动复盘",
    desc: "四列看板推进多线目标，每日/每周定时聚合笔记、待办、代码与学习进展生成复盘。",
    badge: "Kanban & Cron",
    color: "text-emerald-600 bg-emerald-500/10 dark:text-emerald-300",
  },
  {
    icon: Code2,
    title: "云端多轮编码 Agent",
    desc: "仓库持久克隆在云端工作区，独立分支多轮迭代、在线 Diff 审查并支持一键提交 PR。",
    badge: "Cloud Coding",
    color: "text-sky-600 bg-sky-500/10 dark:text-sky-300",
  },
  {
    icon: HardDrive,
    title: "云端中转站与画室",
    desc: "跨设备同步剪贴板与私有文件柜、一键转存 RAG 知识库，内建 AI 生图与 FFmpeg 剪辑。",
    badge: "Vault & Media",
    color: "text-teal-600 bg-teal-500/10 dark:text-teal-300",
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
    profile?.headline || "云端个人智能工作台 · 长期记忆 · 多 Agent 协同与数据主权中心";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-10 md:pt-14">
      {/* ================= Hero 指挥门户 ================= */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="relative rounded-3xl border border-border/90 bg-card p-7 shadow-[0_1px_3px_rgba(15,23,42,0.05)] md:p-11"
      >
        <div className="grid items-end gap-8 md:grid-cols-[1.4fr_0.6fr]">
          <div>
            <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              <KoraLogo size={22} className="rounded-md" />
              <span>KORA CLOUD PERSONAL WORKBENCH</span>
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-[2.75rem] md:leading-[1.15]">
              {displayName} · 云端个人工作台
            </h1>
            <p className="mt-3.5 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
              {headline}
            </p>
            {profile?.bio && (
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground/90">
                {profile.bio}
              </p>
            )}

            <div className="mt-7 flex flex-wrap gap-2.5">
              <Link
                to={token ? "/admin" : "/login"}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-xs shadow-primary/20 transition-all hover:brightness-105"
              >
                <Terminal size={16} />
                {token ? "进入工作台总览" : "登录云端工作台"}
              </Link>
              <Link
                to="/m"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent/60"
              >
                <Smartphone size={16} className="text-primary" />
                手机 H5 操控端
              </Link>
              <Link
                to="/bag"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:border-amber-500/40 hover:bg-amber-500/5"
              >
                <Gift size={16} className="text-amber-500" />
                3D 盲盒乐园
              </Link>
            </div>
          </div>

          {/* 实时资产概览面板 */}
          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-border/80 bg-muted/35 p-4 text-center">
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
              <div className="mt-0.5 text-[11px] text-muted-foreground">公开笔记</div>
            </div>
            <div>
              <div className="text-2xl font-bold tracking-tight text-primary">12</div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">工作台模块</div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ================= 核心模块能力 ================= */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {AGENT_CAPABILITIES.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-2xl border border-border/90 bg-card p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-primary/35"
            >
              <div className="flex items-center justify-between">
                <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${item.color}`}>
                  <Icon size={18} />
                </span>
                <Badge variant="secondary" className="text-[10px]">
                  {item.badge}
                </Badge>
              </div>
              <h2 className="mt-3.5 text-sm font-semibold text-foreground">{item.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
            </div>
          );
        })}
      </section>

      {/* ================= 主内容区：文章 + 公开笔记 + 休闲乐园 ================= */}
      <section className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* 公开文章 */}
        <div className="rounded-2xl border border-border/90 bg-card p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText size={17} className="text-primary" />
              <h2 className="text-base font-semibold">最新文章与技术思考</h2>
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
              <p className="py-10 text-center text-sm text-muted-foreground">
                暂无已发布文章，登录后可在「文章发布」撰写第一篇长文。
              </p>
            ) : (
              publishedPosts.map((post) => (
                <Link
                  key={post.id}
                  to={`/blog/${post.slug}`}
                  className="group flex flex-col gap-1.5 py-3.5 transition-colors first:pt-1 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-foreground group-hover:text-primary">
                      {post.title}
                    </h3>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                      {(post.published_at || post.updated_at).slice(0, 10)}
                    </span>
                  </div>
                  {post.summary && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {post.summary}
                    </p>
                  )}
                  {post.tags.length > 0 && (
                    <div className="mt-0.5 flex flex-wrap gap-1.5">
                      {post.tags.slice(0, 4).map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-[10px]">
                          #{tag}
                        </Badge>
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
          <div className="rounded-2xl border border-border/90 bg-card p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <NotebookPen size={17} className="text-emerald-500" />
                <h2 className="text-base font-semibold">公开知识笔记</h2>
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
                <p className="py-6 text-center text-xs text-muted-foreground">
                  暂无公开笔记，在知识库将笔记切换为「公开」即可在此分享。
                </p>
              ) : (
                latestNotes.map((note) => (
                  <Link
                    key={note.id}
                    to={`/notes/${note.id}`}
                    className="block rounded-xl border border-border/80 bg-background/60 p-3 transition-colors hover:border-primary/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-foreground">
                        {note.title}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                        {note.updated_at.slice(0, 10)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                      {note.content_md.replace(/[#>*`]/g, "").trim() || "点击阅读详情"}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-border/90 bg-card p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex items-center gap-2">
              <Sparkles size={17} className="text-amber-500" />
              <h2 className="text-base font-semibold">休闲乐园 · 3D 盲盒 & 双宇宙图鉴</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              完整收录 1,025 只宝可梦与 1,329 只数码宝贝官方图鉴（共 2,354 图鉴）、真实进化路线、3D 盲盒开包特效与全屏生态牧场。
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                to="/bag"
                className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 text-xs font-semibold text-white transition-all hover:brightness-105"
              >
                <Gift size={13} />
                去抽 3D 盲盒
              </Link>
              <Link
                to="/dex"
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
              >
                <BookOpen size={13} className="text-primary" />
                浏览双宇宙图鉴
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 移动端与外部自动化提示条 ================= */}
      <section className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-border/90 bg-card p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
            <Film size={18} />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              免安装手机 H5 操控端 + 快捷指令 / 飞书推送
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              支持添加到手机主屏幕（PWA），配合 Personal Access Token 一键把任意设备的灵感、链接和待办收入云端。
            </p>
          </div>
        </div>
        <Link
          to="/m"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-secondary px-4 text-xs font-semibold text-secondary-foreground transition-colors hover:border-primary/40"
        >
          <Smartphone size={14} className="text-primary" />
          打开手机端 /m
        </Link>
      </section>
    </div>
  );
}
