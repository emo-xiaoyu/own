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
    <div className="kora-ambient-surface relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="relative z-10 grid w-full max-w-3xl overflow-hidden rounded-3xl border border-border/90 bg-card shadow-xl shadow-slate-950/5 md:grid-cols-2"
      >
        {/* 左：Kora OS 统一深空黑曜石品牌面 */}
        <div className="relative hidden flex-col items-center justify-center gap-5 bg-gradient-to-br from-[#0F172A] via-[#0B1120] to-[#060913] p-10 text-slate-100 md:flex">
          <KoraLogo size={60} className="rounded-2xl shadow-lg shadow-sky-500/20" />
          <div className="text-center">
            <p className="text-2xl font-bold tracking-wide">Kora OS</p>
            <p className="mt-2 text-xs leading-relaxed text-slate-300/80">
              云端个人智能工作台 · 长期记忆 · 多 Agent 协同
              <br />
              统一掌控项目、编码、中转站、知识库与自动化流
            </p>
          </div>
          <Link
            to="/m"
            className="mt-2 rounded-xl border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-sky-200 transition-colors hover:bg-white/10"
          >
            切换到手机 H5 指挥台 (/m)
          </Link>
        </div>

        {/* 右：登录表单 */}
        <div className="p-8 md:p-10">
          <div className="mb-6 flex items-center gap-2.5 md:hidden">
            <KoraLogo size={32} className="rounded-lg" />
            <span className="text-base font-bold tracking-wide">Kora OS</span>
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
            AUTHENTICATION
          </p>
          <h1 className="mt-1 text-xl font-bold tracking-tight">登录云端工作台</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            单用户私有实例 · 已启用防爆破限流与全站数据保护
          </p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="username">管理员账号</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                placeholder="输入管理员用户名"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">登录密码</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="输入登录密码"
                required
              />
            </div>
            {error && (
              <p className="rounded-xl border border-destructive/25 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "正在验证…" : "进入 Kora 工作台"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              初始账号由服务端环境变量 <code>ADMIN_USERNAME</code> / <code>ADMIN_PASSWORD</code> 配置
            </p>
            <p className="text-center">
              <Link to="/" className="text-xs font-medium text-primary hover:underline">
                ← 返回公开个人门户
              </Link>
            </p>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
