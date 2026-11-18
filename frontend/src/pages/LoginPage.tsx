import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlantSprite } from "@/components/garden/PlantSprite";
import { api, errMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

function BrandMark({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" fill="none" aria-hidden>
      <path d="M4 12 L15 4 L26 12 V26 H4 Z" stroke="var(--gh-leaf-deep)" strokeWidth="2" strokeLinejoin="round" fill="var(--gh-sky-soft)" />
      <path d="M9 26 V18 M15 26 V16 M21 26 V18" stroke="var(--gh-leaf)" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="15" cy="13" r="2.6" fill="var(--gh-bloom)" />
    </svg>
  );
}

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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      <div className="noise-overlay" aria-hidden />
      {/* 一圈淡绿叶色光晕 */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full blur-3xl"
        style={{ background: "color-mix(in srgb, var(--gh-leaf) 14%, transparent)" }}
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 grid w-full max-w-3xl overflow-hidden rounded-3xl border border-border bg-card shadow-xl shadow-black/5 md:grid-cols-2"
      >
        {/* 左：品牌面 */}
        <div
          className="relative hidden flex-col items-center justify-center gap-5 p-10 md:flex"
          style={{ background: "var(--gh-leaf-soft)" }}
        >
          <div className="noise-overlay" aria-hidden />
          <BrandMark />
          <div className="text-center">
            <p className="font-display text-2xl font-semibold tracking-wide">园主请进</p>
            <p className="mt-2 text-sm text-muted-foreground">
              花园对外敞开，
              <br />
              工具房只认一把钥匙。
            </p>
          </div>
          <div className="flex items-end gap-5" aria-hidden>
            <svg width="26" height="34" viewBox="-14 -70 28 72" className="opacity-90">
              <PlantSprite state="sprout" windDelay="-0.2s" />
            </svg>
            <svg width="32" height="46" viewBox="-14 -70 28 72" className="opacity-90">
              <PlantSprite state="bud" species="tulip" windDelay="-0.9s" />
            </svg>
            <svg width="36" height="60" viewBox="-16 -78 32 82" className="opacity-90">
              <PlantSprite state="bloom" species="rose" windDelay="-1.6s" />
            </svg>
            <svg width="34" height="52" viewBox="-16 -78 32 82" className="opacity-90">
              <PlantSprite state="bloom" species="daisy" windDelay="-2.3s" />
            </svg>
          </div>
          <p className="font-display text-sm tracking-[0.2em] text-muted-foreground">手植的，都算数</p>
        </div>

        {/* 右：表单面 */}
        <div className="p-8 md:p-10">
          <div className="mb-6 flex items-center gap-3 md:hidden">
            <BrandMark size={34} />
            <span className="font-display font-semibold">暖房 GREENHOUSE</span>
          </div>
          <h1 className="font-display text-xl font-semibold tracking-wide">进工具房</h1>
          <p className="mt-1 text-sm text-muted-foreground">园主模式 · 农事台 / 苗圃 / 园丁</p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="username">园主名号</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">钥匙</Label>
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
              {loading ? "开门中…" : "开门进工具房"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              账号在服务端 .env 的 ADMIN_USERNAME / ADMIN_PASSWORD 中配置
            </p>
            <p className="text-center">
              <Link to="/" className="text-xs text-primary hover:underline">
                ← 不进去了，回花园逛逛
              </Link>
            </p>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
