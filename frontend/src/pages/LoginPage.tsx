import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";

import { KoraLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, errMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export function LoginPage() {
  const navigate = useNavigate();
  const setSession = useAuth((s) => s.setSession);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const resp = await api.post<{ access_token: string }>("/auth/login", {
        username,
        password,
      });
      const me = await api.get<{ id: number; username: string }>("/auth/me", {
        headers: { Authorization: `Bearer ${resp.data.access_token}` },
      });
      setSession(resp.data.access_token, me.data);
      await navigate("/admin", { replace: true });
    } catch (err) {
      setError(errMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[32rem] w-[32rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-500/15 via-violet-500/15 to-fuchsia-500/10 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 grid w-full max-w-3xl overflow-hidden rounded-3xl border border-border bg-card shadow-xl shadow-black/5 md:grid-cols-2"
      >
        {/* 左：Kora 品牌面 */}
        <div className="relative hidden flex-col items-center justify-center gap-5 bg-gradient-to-br from-[#0F1324] via-[#121629] to-[#090B12] p-10 text-white md:flex">
          <KoraLogo size={64} className="rounded-2xl shadow-lg shadow-indigo-500/25" />
          <div className="text-center">
            <p className="text-2xl font-bold tracking-wider">Kora</p>
            <p className="mt-2 text-xs leading-relaxed text-indigo-200/75">
              个人智能中枢 · 长期记忆 · 多 Agent 协同
              <br />
              管理你的笔记、项目、开发与创作流
            </p>
          </div>
          <Link
            to="/m"
            className="mt-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs text-indigo-200 transition-colors hover:bg-white/10"
          >
            📱 切换到手机免安装 H5 端
          </Link>
        </div>

        {/* 右：登录表单 */}
        <div className="p-8 md:p-10">
          <div className="mb-6 flex items-center gap-3 md:hidden">
            <KoraLogo size={36} className="rounded-xl" />
            <span className="text-base font-bold tracking-wider">Kora</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight">登录 Kora 工作台</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            个人指挥中心 · Bot / 知识库 / 任务 / 文章
          </p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="username">管理员账号</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">密码</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "登录中…" : "进入工作台"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              账号在服务端 .env 的 ADMIN_USERNAME / ADMIN_PASSWORD 中配置
            </p>
            <p className="text-center">
              <Link to="/" className="text-xs text-primary hover:underline">
                ← 返回公开主页
              </Link>
            </p>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
