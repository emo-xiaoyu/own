import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  Bot,
  Code2,
  FileText,
  Film,
  FolderKanban,
  Gift,
  GraduationCap,
  HardDrive,
  Home,
  LayoutDashboard,
  ListTodo,
  LogOut,
  NotebookPen,
  Search,
  Settings,
  Smartphone,
  Sparkles,
} from "lucide-react";

import { KoraLogo } from "@/components/BrandLogo";
import { CommandPalette, openCommandPalette } from "@/components/CommandPalette";
import { useAuth } from "@/lib/auth";
import { ThemeToggle } from "@/lib/theme";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/admin", label: "总览", hint: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/chat", label: "Bot 指挥台", hint: "Agents", icon: Bot, end: false },
  { to: "/admin/projects", label: "项目管理", hint: "Kanban", icon: FolderKanban, end: false },
  { to: "/admin/digests", label: "复盘总结", hint: "Digest", icon: Sparkles, end: false },
  { to: "/admin/learning", label: "学习空间", hint: "Learn", icon: GraduationCap, end: false },
  { to: "/admin/media", label: "创作画室", hint: "Media", icon: Film, end: false },
  { to: "/admin/coding", label: "编码 Agent", hint: "Code", icon: Code2, end: false },
  { to: "/admin/vault", label: "云端中转站", hint: "Vault", icon: HardDrive, end: false },
  { to: "/admin/notes", label: "笔记知识库", hint: "Notes", icon: NotebookPen, end: false },
  { to: "/admin/todos", label: "任务待办", hint: "Tasks", icon: ListTodo, end: false },
  { to: "/admin/posts", label: "文章发布", hint: "Posts", icon: FileText, end: false },
  { to: "/admin/settings", label: "系统与 Bot", hint: "Settings", icon: Settings, end: false },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="工作台导航">
      {NAV_ITEMS.map(({ to, label, hint, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          title={hint}
          className={({ isActive }) =>
            cn(
              "group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={cn(
                  "absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-primary transition-opacity",
                  isActive ? "opacity-100" : "opacity-0",
                )}
                aria-hidden
              />
              <Icon size={17} className="transition-transform group-hover:scale-105" />
              <span className="flex-1">{label}</span>
              <span className="text-[10px] font-medium tracking-wider text-muted-foreground/60">
                {hint}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function SidebarFooter({ onLogout }: { onLogout: () => void }) {
  return (
    <div className="space-y-1 border-t border-border p-3">
      <div className="mb-1.5 flex items-center justify-between px-2">
        <span className="text-[11px] font-medium text-muted-foreground">外观主题</span>
        <ThemeToggle />
      </div>
      <NavLink
        to="/m"
        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Smartphone size={16} className="text-primary" />
        手机 H5 指挥台
      </NavLink>
      <NavLink
        to="/bag"
        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Gift size={16} className="text-amber-500" />
        盲盒与图鉴乐园
      </NavLink>
      <NavLink
        to="/"
        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Home size={16} />
        返回公开主页
      </NavLink>
      <button
        onClick={onLogout}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
      >
        <LogOut size={16} />
        退出登录
      </button>
    </div>
  );
}

export function AdminLayout() {
  const navigate = useNavigate();
  const logout = useAuth((s) => s.logout);

  const handleLogout = async () => {
    logout();
    await navigate("/login");
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <CommandPalette />

      {/* 桌面端侧边栏 */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-border bg-card md:flex">
        <div className="flex h-15 items-center gap-2.5 border-b border-border px-4">
          <motion.span whileHover={{ scale: 1.06 }} transition={{ type: "spring", stiffness: 360, damping: 18 }}>
            <KoraLogo size={32} className="rounded-lg shadow-sm shadow-indigo-500/20" />
          </motion.span>
          <span className="flex flex-col leading-none">
            <span className="text-sm font-bold tracking-wider">Kora</span>
            <span className="mt-0.5 text-[10px] font-medium tracking-[0.22em] text-muted-foreground">
              COMMAND CENTER
            </span>
          </span>
        </div>

        {/* 全局搜索 / 速记入口 */}
        <div className="border-b border-border px-3 py-2.5">
          <button
            type="button"
            onClick={() => openCommandPalette("search")}
            className="flex w-full items-center gap-2 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:bg-muted hover:text-foreground"
          >
            <Search size={13} />
            <span className="flex-1 text-left">全局搜索 / 速记…</span>
            <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              ⌘K
            </kbd>
          </button>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-3">
          <NavLinks />
        </div>
        <SidebarFooter onLogout={handleLogout} />
      </aside>

      {/* 移动端顶部导航 */}
      <div className="fixed inset-x-0 top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <span className="flex items-center gap-2 text-sm font-bold tracking-wider">
            <KoraLogo size={28} className="rounded-lg" />
            Kora
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => openCommandPalette("search")}
              className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="全局搜索"
              title="全局搜索 / 速记"
            >
              <Search size={18} />
            </button>
            <button
              onClick={() => navigate("/m")}
              className="rounded-md p-2 text-primary hover:bg-muted"
              aria-label="手机 H5 指挥台"
              title="手机 H5 指挥台"
            >
              <Smartphone size={18} />
            </button>
            <ThemeToggle />
            <button
              onClick={() => navigate("/")}
              className="rounded-md p-2 text-muted-foreground hover:bg-muted"
              aria-label="返回主页"
            >
              <Home size={18} />
            </button>
            <button
              onClick={handleLogout}
              className="rounded-md p-2 text-muted-foreground hover:bg-muted"
              aria-label="退出登录"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
        <div className="overflow-x-auto px-2 pb-2">
          <div className="flex gap-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted",
                  )
                }
              >
                <Icon size={14} />
                {label}
              </NavLink>
            ))}
          </div>
        </div>
      </div>

      <main className="flex-1 px-4 pb-10 pt-[7.5rem] md:ml-60 md:pt-8">
        <div className="mx-auto w-full max-w-5xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
