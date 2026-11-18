import { Link, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";

import { SeasonSwitcher } from "@/components/garden/SeasonSwitcher";
import { useAuth } from "@/lib/auth";
import { ThemeToggle } from "@/lib/theme";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", label: "花园" },
  { to: "/blog", label: "标本" },
  { to: "/notes", label: "幼苗" },
  { to: "/bag", label: "盲袋" },
  { to: "/dex", label: "图鉴" },
];

function NavLink({ to, label }: { to: string; label: string }) {
  const location = useLocation();
  const isActive = to === "/" ? location.pathname === "/" : location.pathname.startsWith(to);

  return (
    <Link
      to={to}
      className={cn(
        "relative rounded-full px-3.5 py-1.5 text-sm transition-colors",
        isActive ? "font-medium text-primary" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
      {isActive && (
        <motion.span
          layoutId="public-nav-pill"
          className="absolute inset-0 -z-10 rounded-full bg-secondary"
          transition={{ type: "spring", stiffness: 400, damping: 32 }}
        />
      )}
    </Link>
  );
}

/** 品牌标志：玻璃温室小图标 */
function GreenhouseMark() {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none" aria-hidden>
      <path d="M4 12 L15 4 L26 12 V26 H4 Z" stroke="var(--gh-leaf-deep)" strokeWidth="2" strokeLinejoin="round" fill="var(--gh-sky-soft)" />
      <path d="M9 26 V18 M15 26 V16 M21 26 V18" stroke="var(--gh-leaf)" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="15" cy="13" r="2.6" fill="var(--gh-bloom)" />
    </svg>
  );
}

export function PublicLayout() {
  const token = useAuth((s) => s.token);
  const location = useLocation();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/75 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-4 px-4">
          <Link to="/" className="group flex items-center gap-2.5">
            <motion.span
              className="block"
              whileHover={{ rotate: -6, scale: 1.08 }}
              transition={{ type: "spring", stiffness: 300, damping: 15 }}
            >
              <GreenhouseMark />
            </motion.span>
            <span className="flex flex-col leading-tight">
              <span className="font-display text-lg font-semibold tracking-[0.08em]">暖 房</span>
              <span className="text-[10px] tracking-[0.32em] text-muted-foreground">GREENHOUSE</span>
            </span>
          </Link>

          <nav className="ml-2 flex items-center gap-1" aria-label="主导航">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} {...item} />
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2.5">
            <SeasonSwitcher />
            <Link
              to={token ? "/admin" : "/login"}
              className="inline-flex items-center rounded-full border-[1.5px] border-primary px-4 py-1.5 text-sm font-medium text-primary transition-all hover:bg-primary hover:text-primary-foreground"
            >
              {token ? "工作台" : "园主入口"}
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-border/70 py-8">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-1.5 px-4 text-center text-sm text-muted-foreground">
          <span className="font-display tracking-[0.14em] text-foreground">手植的，都算数。</span>
          <span className="text-foreground/70">
            © {new Date().getFullYear()} 暖房 GREENHOUSE · 种子是 Markdown，土壤是 pgvector
          </span>
          <a
            href="https://beian.miit.gov.cn/"
            target="_blank"
            rel="noreferrer"
            className="mt-1 text-xs text-muted-foreground hover:text-foreground"
          >
            豫ICP备2026030678号-1
          </a>
        </div>
      </footer>
    </div>
  );
}
