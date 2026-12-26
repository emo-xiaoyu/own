import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  Bot,
  ChevronRight,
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
  Mail,
  NotebookPen,
  PlusCircle,
  Search,
  Settings,
  Smartphone,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

import { KoraLogo } from "@/components/BrandLogo";
import { CommandPalette, openCommandPalette } from "@/components/CommandPalette";
import { useAuth } from "@/lib/auth";
import { ThemeToggle } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface NavItem {
  to: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  end?: boolean;
}

const NAV_GROUPS: Array<{ group: string; items: NavItem[] }> = [
  {
    group: "中枢 · CORE",
    items: [
      { to: "/admin", label: "工作台总览", hint: "Overview", icon: LayoutDashboard, end: true },
      { to: "/admin/mail", label: "邮箱中心", hint: "Mail", icon: Mail },
      { to: "/admin/chat", label: "Bot 指挥台", hint: "Agents", icon: Bot },
      { to: "/admin/vault", label: "云端中转站", hint: "Vault", icon: HardDrive },
    ],
  },
  {
    group: "推进 · EXECUTION",
    items: [
      { to: "/admin/projects", label: "项目管理", hint: "Kanban", icon: FolderKanban },
      { to: "/admin/coding", label: "编码 Agent", hint: "Code", icon: Code2 },
      { to: "/admin/todos", label: "任务待办", hint: "Tasks", icon: ListTodo },
    ],
  },
  {
    group: "沉淀 · KNOWLEDGE",
    items: [
      { to: "/admin/notes", label: "笔记知识库", hint: "Notes", icon: NotebookPen },
      { to: "/admin/learning", label: "学习空间", hint: "Learn", icon: GraduationCap },
      { to: "/admin/digests", label: "复盘总结", hint: "Digest", icon: Sparkles },
    ],
  },
  {
    group: "创作与系统 · STUDIO",
    items: [
      { to: "/admin/media", label: "创作画室", hint: "Media", icon: Film },
      { to: "/admin/posts", label: "文章发布", hint: "Posts", icon: FileText },
      { to: "/admin/settings", label: "系统与自动化", hint: "Settings", icon: Settings },
    ],
  },
];

const FLAT_NAV_ITEMS: Array<NavItem & { group: string }> = NAV_GROUPS.flatMap((g) =>
  g.items.map((item) => ({ ...item, group: g.group })),
);

function NavGroups({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="space-y-4" aria-label="工作台导航">
      {NAV_GROUPS.map(({ group, items }) => (
        <div key={group} className="space-y-0.5">
          <p className="px-2.5 pb-1 text-[10px] font-semibold tracking-[0.16em] text-muted-foreground/75">
            {group}
          </p>
          {items.map(({ to, label, hint, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onNavigate}
              title={hint}
              className={({ isActive }) =>
                cn(
                  "group relative flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      "absolute left-0 top-1/2 h-4 w-1 -translate-y-1/2 rounded-full bg-primary transition-opacity",
                      isActive ? "opacity-100" : "opacity-0",
                    )}
                    aria-hidden
                  />
                  <Icon size={16} className="shrink-0 transition-transform group-hover:scale-105" />
                  <span className="flex-1 truncate">{label}</span>
                  <span className="text-[10px] font-medium tracking-wider text-muted-foreground/55">
                    {hint}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ onLogout }: { onLogout: () => void }) {
  return (
    <div className="space-y-0.5 border-t border-border/80 p-2.5">
      <NavLink
        to="/m"
        className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Smartphone size={15} className="text-primary" />
        <span>手机 H5 指挥台</span>
        <span className="ml-auto font-mono text-[10px] text-muted-foreground/70">/m</span>
      </NavLink>
      <NavLink
        to="/bag"
        className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Gift size={15} className="text-amber-500" />
        <span>3D 盲盒与图鉴</span>
      </NavLink>
      <NavLink
        to="/"
        className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Home size={15} />
        <span>公开个人门户</span>
      </NavLink>
      <button
        type="button"
        onClick={onLogout}
        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
      >
        <LogOut size={15} />
        <span>退出登录</span>
      </button>
    </div>
  );
}

export function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useAuth((s) => s.logout);
  const username = useAuth((s) => s.user?.username);

  const activeNav =
    FLAT_NAV_ITEMS.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
    ) ?? FLAT_NAV_ITEMS[0];

  const handleLogout = async () => {
    logout();
    await navigate("/login");
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <CommandPalette />

      {/* 桌面端侧边栏 */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-border/80 bg-card/95 backdrop-blur-md md:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-border/80 px-4">
          <motion.span whileHover={{ scale: 1.05 }} transition={{ type: "spring", stiffness: 360, damping: 18 }}>
            <KoraLogo size={30} className="rounded-lg shadow-xs" />
          </motion.span>
          <span className="flex flex-col leading-none">
            <span className="text-sm font-bold tracking-wide">Kora OS</span>
            <span className="mt-0.5 text-[10px] font-medium tracking-[0.2em] text-muted-foreground">
              CLOUD WORKBENCH
            </span>
          </span>
        </div>

        {/* 全局搜索入口 */}
        <div className="border-b border-border/70 px-3 py-2.5">
          <button
            type="button"
            onClick={() => openCommandPalette("search")}
            className="flex w-full items-center gap-2 rounded-xl border border-border bg-background/80 px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <Search size={13} />
            <span className="flex-1 text-left">搜索或跳转模块…</span>
            <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              ⌘K
            </kbd>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2.5 py-3">
          <NavGroups />
        </div>
        <SidebarFooter onLogout={handleLogout} />
      </aside>

      {/* 移动端顶部导航 */}
      <div className="fixed inset-x-0 top-0 z-40 border-b border-border/80 bg-card/95 backdrop-blur-md md:hidden">
        <div className="flex h-13 items-center justify-between px-3.5">
          <span className="flex items-center gap-2 text-sm font-bold tracking-wide">
            <KoraLogo size={26} className="rounded-lg" />
            Kora OS
          </span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => openCommandPalette("capture")}
              className="rounded-lg p-2 text-primary hover:bg-muted"
              aria-label="速记收件箱"
              title="云端速记"
            >
              <PlusCircle size={17} />
            </button>
            <button
              type="button"
              onClick={() => openCommandPalette("search")}
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="全局搜索"
              title="全局搜索"
            >
              <Search size={17} />
            </button>
            <button
              type="button"
              onClick={() => navigate("/m")}
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="手机 H5 指挥台"
              title="手机 H5 指挥台"
            >
              <Smartphone size={17} />
            </button>
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-destructive"
              aria-label="退出登录"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
        <div className="overflow-x-auto px-2 pb-2">
          <div className="flex gap-1">
            {FLAT_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    "flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted",
                  )
                }
              >
                <Icon size={13} />
                {label}
              </NavLink>
            ))}
          </div>
        </div>
      </div>

      {/* 主工作区 */}
      <div className="kora-ambient-surface flex min-h-screen min-w-0 flex-1 flex-col md:ml-60">
        {/* 桌面端顶部工作区状态栏 */}
        <header className="sticky top-0 z-30 hidden h-14 items-center justify-between border-b border-border/70 bg-background/80 px-6 backdrop-blur-md md:flex">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-medium">{activeNav.group.split(" · ")[0]}</span>
            <ChevronRight size={13} className="text-muted-foreground/60" />
            <span className="font-semibold text-foreground">{activeNav.label}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openCommandPalette("capture")}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent/60"
            >
              <PlusCircle size={13} className="text-primary" />
              云端速记
            </button>
            <ThemeToggle />
            {username && (
              <span className="rounded-lg border border-border/80 bg-muted/60 px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
                @{username}
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 pb-10 pt-[6.8rem] md:px-7 md:pt-6">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
