import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  Flower2,
  Home,
  LayoutDashboard,
  ListTodo,
  LogOut,
  MessageSquare,
  Settings,
  Sprout,
} from "lucide-react";

import { SeasonSwitcher } from "@/components/garden/SeasonSwitcher";
import { useAuth } from "@/lib/auth";
import { ThemeToggle } from "@/lib/theme";
import { cn } from "@/lib/utils";

/**
 * 园主工具房：登录后的工作台。
 * 功能密度不变，只换气质：花园命名 + 温室色板 + 四季换装。
 */
const NAV_ITEMS = [
  { to: "/admin", label: "农事台", hint: "总览", icon: LayoutDashboard, end: true },
  { to: "/admin/notes", label: "苗圃", hint: "笔记管理", icon: Sprout, end: false },
  { to: "/admin/todos", label: "农事历", hint: "待办", icon: ListTodo, end: false },
  { to: "/admin/posts", label: "标本馆", hint: "博客管理", icon: Flower2, end: false },
  { to: "/admin/chat", label: "园丁小屋", hint: "AI 对话", icon: MessageSquare, end: false },
  { to: "/admin/settings", label: "工具房", hint: "设置", icon: Settings, end: false },
];

function BrandMark() {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none" aria-hidden>
      <path d="M4 12 L15 4 L26 12 V26 H4 Z" stroke="var(--gh-leaf-deep)" strokeWidth="2" strokeLinejoin="round" fill="var(--gh-sky-soft)" />
      <path d="M9 26 V18 M15 26 V16 M21 26 V18" stroke="var(--gh-leaf)" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="15" cy="13" r="2.6" fill="var(--gh-bloom)" />
    </svg>
  );
}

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
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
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
              <Icon size={17} className="transition-transform group-hover:scale-110" />
              <span className="flex-1">{label}</span>
              <span className="text-[10px] tracking-wider text-muted-foreground/60">{hint}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function ShedFooter({ onLogout }: { onLogout: () => void }) {
  return (
    <div className="space-y-2 border-t p-3">
      <div className="flex items-center justify-between px-1 pb-1">
        <SeasonSwitcher />
        <ThemeToggle />
      </div>
      <NavLink
        to="/"
        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <Home size={17} />
        回花园看看
      </NavLink>
      <button
        onClick={onLogout}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <LogOut size={17} />
        锁上工具房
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
    <div className="flex min-h-screen">
      {/* 桌面端侧边栏 */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r bg-card md:flex">
        <div className="flex h-16 items-center gap-2.5 border-b px-4">
          <motion.span whileHover={{ rotate: -6, scale: 1.08 }} transition={{ type: "spring", stiffness: 300, damping: 15 }}>
            <BrandMark />
          </motion.span>
          <span className="flex flex-col leading-tight">
            <span className="font-display text-base font-semibold tracking-[0.06em]">暖房 · 工具房</span>
            <span className="text-[10px] tracking-[0.28em] text-muted-foreground">OWNER'S SHED</span>
          </span>
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto p-3">
          <NavLinks />
        </div>
        <ShedFooter onLogout={handleLogout} />
      </aside>

      {/* 移动端顶部导航 */}
      <div className="fixed inset-x-0 top-0 z-40 border-b bg-card md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <span className="flex items-center gap-2 font-semibold">
            <BrandMark />
            工具房
          </span>
          <div className="flex items-center gap-1">
            <SeasonSwitcher />
            <button
              onClick={() => navigate("/")}
              className="rounded-md p-2 text-muted-foreground hover:bg-accent"
              aria-label="回花园看看"
            >
              <Home size={18} />
            </button>
            <button
              onClick={handleLogout}
              className="rounded-md p-2 text-muted-foreground hover:bg-accent"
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
                    "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-accent",
                  )
                }
              >
                <Icon size={15} />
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
