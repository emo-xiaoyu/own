import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type Theme = "light" | "dark" | "system";

const STORAGE_KEY = "workbench-theme";

const ThemeContext = createContext<{ theme: Theme; setTheme: (t: Theme) => void }>({
  theme: "system",
  setTheme: () => {},
});

/** 沉浸式深色页面计数：> 0 时无论用户偏好一律深色 */
let immersiveCount = 0;

function applyTheme(theme: Theme) {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = immersiveCount > 0 || theme === "dark" || (theme === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", dark);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    // 浅色玉色系是默认视觉，未手动选择过时默认浅色
    return saved === "light" || saved === "dark" || saved === "system" ? saved : "light";
  });

  // 只在用户手动切换时持久化，默认浅色不落盘
  const setTheme = (t: Theme) => {
    localStorage.setItem(STORAGE_KEY, t);
    setThemeState(t);
  };

  useEffect(() => {
    applyTheme(theme);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => theme === "system" && applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

/** 读取用户持久化的主题偏好（与 ThemeProvider 同一套默认值） */
function savedTheme(): Theme {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === "light" || saved === "dark" || saved === "system" ? saved : "light";
}

/**
 * 沉浸式页面（如首页极光 Hero）挂载期间强制深色，
 * 卸载时按用户原本的偏好恢复，不产生副作用。
 * 用计数器而非直接 add class：React 挂载时父组件（ThemeProvider）
 * 的 effect 晚于子组件执行，会调用 applyTheme 覆盖掉 class。
 */
export function useImmersiveDark() {
  useEffect(() => {
    immersiveCount++;
    applyTheme(savedTheme());
    return () => {
      immersiveCount = Math.max(0, immersiveCount - 1);
      applyTheme(savedTheme());
    };
  }, []);
}

/** 头部主题切换按钮：浅色 → 深色 → 跟随系统 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const next = () =>
    setTheme(theme === "light" ? "dark" : theme === "dark" ? "system" : "light");
  const label = theme === "light" ? "浅色" : theme === "dark" ? "深色" : "系统";
  return (
    <button
      onClick={next}
      title={`当前：${label}，点击切换`}
      className={`inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground ${className}`}
    >
      <span aria-hidden>{theme === "light" ? "☀" : theme === "dark" ? "☾" : "◐"}</span>
      {label}
    </button>
  );
}
