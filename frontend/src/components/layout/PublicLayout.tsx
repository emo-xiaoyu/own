import { Link, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Smartphone, Terminal } from "lucide-react";

import { KoraLogo } from "@/components/BrandLogo";
import { useAuth } from "@/lib/auth";
import { ThemeToggle } from "@/lib/theme";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", label: "主页" },
  { to: "/blog", label: "文章" },
  { to: "/notes", label: "笔记" },
  { to: "/bag", label: "盲盒" },
  { to: "/dex", label: "图鉴" },
];

function NavLink({ to, label }: { to: string; label: string }) {
  const location = useLocation();
  const isActive = to === "/" ? location.pathname === "/" : location.pathname.startsWith(to);

  return (
    <Link
      to={to}
      className={cn(
        "relative rounded-lg px-3 py-1.5 text-sm transition-colors",
        isActive ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
      {isActive && (
        <motion.span
          layoutId="public-nav-pill"
          className="absolute inset-0 -z-10 rounded-lg bg-secondary"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
        />
      )}
    </Link>
  );
}

export function PublicLayout() {
  const token = useAuth((s) => s.token);
  const location = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-15 w-full max-w-6xl items-center gap-3 px-4">
          <Link to="/" className="group flex items-center gap-2.5">
            <motion.span
              className="block"
              whileHover={{ scale: 1.06 }}
              transition={{ type: "spring", stiffness: 360, damping: 18 }}
            >
              <KoraLogo size={32} className="shadow-sm shadow-indigo-500/20 rounded-lg" />
            </motion.span>
            <span className="flex flex-col leading-none">
              <span className="text-sm font-bold tracking-wider">Kora</span>
              <span className="mt-0.5 text-[10px] font-medium tracking-[0.22em] text-muted-foreground">
                PERSONAL OS
              </span>
            </span>
          </Link>

          <nav className="ml-2 hidden items-center gap-0.5 sm:flex" aria-label="主导航">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} {...item} />
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Link
              to="/m"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
              title="手机免安装 H5 指挥台"
            >
              <Smartphone size={14} className="text-primary" />
              <span className="hidden sm:inline">手机 Bot</span>
            </Link>
            <Link
              to={token ? "/admin" : "/login"}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground shadow-sm shadow-primary/20 transition-opacity hover:opacity-90"
            >
              <Terminal size={14} />
              {token ? "工作台" : "登录"}
            </Link>
            <ThemeToggle />
          </div>
        </div>

        {/* 移动端二级横向导航 */}
        <nav className="flex items-center gap-1 overflow-x-auto border-t border-border/60 px-3 py-1.5 sm:hidden" aria-label="移动端主导航">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} {...item} />
          ))}
        </nav>
      </header>

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-border/70 py-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2">
            <span className="font-semibold tracking-wider text-foreground">Kora</span>
            <span>·</span>
            <span>个人智能工作台 · 长期记忆 · 多 Agent 协同</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/m" className="hover:text-foreground">
              手机 H5 端
            </Link>
            <a
              href="https://beian.miit.gov.cn/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground"
            >
              豫ICP备2026030678号-1
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
