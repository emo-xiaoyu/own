import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { animate } from "animejs";
import { Droplets, Flower2, Leaf, Send, Sprout } from "lucide-react";

import { DailyQuoteCard } from "@/components/garden/DailyQuoteCard";
import { GardenBeds } from "@/components/garden/GardenBeds";
import { GardenPets } from "@/components/garden/GardenPets";
import { HeroArt } from "@/components/garden/HeroArt";
import { SpecimenCard } from "@/components/garden/SpecimenCard";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { gsap, useGSAP } from "@/lib/gsap";
import { api, type Note, type Post } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { daysSince, gardenStats, notePlantState } from "@/lib/botany";

/** 标题分段：「长大」要重点装饰 */
const TITLE_SEGMENTS: Array<{ text: string; em?: boolean }> = [
  { text: "一座真的会" },
  { text: "长大", em: true },
  { text: "的花园" },
];

export function HomePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const [swept, setSwept] = useState(false);
  const token = useAuth((s) => s.token);

  const { data: notes } = useQuery({
    queryKey: ["public-notes"],
    queryFn: async () => (await api.get<Note[]>("/notes/public")).data,
  });
  const { data: posts } = useQuery({
    queryKey: ["posts"],
    queryFn: async () => (await api.get<Post[]>("/posts")).data,
  });

  const stats = useMemo(() => gardenStats(notes ?? [], posts ?? []), [notes, posts]);
  const published = useMemo(
    () => (posts ?? []).filter((p) => p.status === "published").slice(0, 3),
    [posts],
  );
  const seedlings = useMemo(
    () => [...(notes ?? [])].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 4),
    [notes],
  );

  /* ---------- GSAP：首屏入场时间线 ---------- */
  useGSAP(
    () => {
      if (prefersReduced) return;
      const tl = gsap.timeline({ delay: 0.1 });
      tl.from(".gh-overline", { opacity: 0, y: 14, duration: 0.6, ease: "power2.out" })
        .from(
          ".gh-char",
          { yPercent: 118, opacity: 0, stagger: 0.045, duration: 0.75, ease: "back.out(1.6)" },
          "-=0.3",
        )
        .from(".gh-hero-fade", { opacity: 0, y: 26, stagger: 0.1, duration: 0.7, ease: "power3.out" }, "-=0.35");
    },
    { scope: rootRef },
  );

  // 「长大」下划线横扫（等标题逐字落定后）
  useEffect(() => {
    if (prefersReduced) {
      setSwept(true);
      return;
    }
    const t = setTimeout(() => setSwept(true), 900);
    return () => clearTimeout(t);
  }, [prefersReduced]);

  /* ---------- anime.js：统计数字滚动 ---------- */
  useEffect(() => {
    const els = rootRef.current?.querySelectorAll<HTMLElement>("[data-count]");
    if (!els) return;
    els.forEach((el) => {
      const target = Number(el.dataset.count ?? "0");
      if (prefersReduced || target === 0) {
        el.textContent = String(target);
        return;
      }
      const obj = { n: 0 };
      animate(obj, {
        n: target,
        duration: 1300,
        ease: "out(3)",
        onUpdate: () => {
          el.textContent = String(Math.round(obj.n));
        },
      });
    });
  }, [stats.planted, stats.bloomed, prefersReduced]);

  /* ---------- GSAP：幼苗计量条依次长出 ---------- */
  useGSAP(
    () => {
      if (prefersReduced || !rootRef.current) return;
      const bars = rootRef.current.querySelectorAll(".gh-meter i");
      if (!bars.length) return;
      gsap.set(bars, { scaleX: 0 });
      gsap.to(bars, {
        scaleX: 1,
        duration: 0.9,
        stagger: 0.12,
        ease: "power3.out",
        scrollTrigger: { trigger: ".gh-seed-list", start: "top 85%", once: true },
      });
    },
    { scope: rootRef, dependencies: [seedlings.length, prefersReduced] },
  );

  return (
    <div ref={rootRef} className="relative w-full">
      <div className="noise-overlay" aria-hidden />

      {/* ================= Hero ================= */}
      <section className="relative">
        <div className="mx-auto grid w-full max-w-5xl items-center gap-10 px-4 pb-10 pt-14 md:grid-cols-[1.05fr_0.95fr] md:pt-20">
          <div className="text-center md:text-left">
            <p className="gh-overline text-xs font-semibold tracking-[0.38em] text-primary">GREENHOUSE · 数字暖房</p>
            <h1 className="font-display mt-5 text-4xl font-bold leading-snug tracking-wide md:text-5xl">
              {TITLE_SEGMENTS.map((seg) =>
                seg.em ? (
                  <span key={seg.text} className={`gh-emphasis ${swept ? "swept" : ""}`}>
                    {Array.from(seg.text).map((ch, i) => (
                      <span key={i} className="gh-char inline-block">
                        {ch}
                      </span>
                    ))}
                  </span>
                ) : (
                  <span key={seg.text}>
                    {Array.from(seg.text).map((ch, i) => (
                      <span key={i} className="gh-char inline-block">
                        {ch}
                      </span>
                    ))}
                  </span>
                ),
              )}
            </h1>
            <p className="gh-hero-fade mx-auto mt-5 max-w-md text-sm leading-relaxed text-muted-foreground md:mx-0 md:text-base">
              笔记是种子，文章是花。每写下一笔，园子里都会认真长出来——荒了两周的那畦，它自己会知道。
            </p>

            <div className="gh-hero-fade mt-8 flex flex-wrap justify-center gap-4 md:justify-start">
              <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.97 }} transition={{ type: "spring", stiffness: 400, damping: 18 }}>
                <Link
                  to="/blog"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-medium text-primary-foreground shadow-md shadow-primary/20"
                >
                  <Sprout size={15} />
                  进温室逛逛
                </Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.97 }} transition={{ type: "spring", stiffness: 400, damping: 18 }}>
                <a
                  href="#gardener"
                  className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-primary px-7 py-3 text-sm font-medium text-primary transition-colors hover:bg-secondary"
                >
                  问问园丁
                </a>
              </motion.div>
            </div>

            <div className="gh-hero-fade mt-9 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[13px] text-muted-foreground md:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <Leaf size={14} className="text-primary" />
                在种 <b className="tabular-nums text-foreground" data-count={stats.planted}>0</b> 株
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Flower2 size={14} style={{ color: "var(--gh-bloom)" }} />
                开花 <b className="tabular-nums text-foreground" data-count={stats.bloomed}>0</b> 次
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Droplets size={14} style={{ color: "var(--gh-sky)" }} />
                {stats.thirsty > 0 ? `${stats.thirsty} 株待浇` : "水分充足"}
              </span>
            </div>
          </div>

          <div className="relative">
            <HeroArt />
            <GardenPets />
          </div>
        </div>
      </section>

      {/* ================= 今日一言 ================= */}
      <section className="pb-2 pt-2">
        <div className="mx-auto w-full max-w-5xl px-4">
          <ScrollReveal y={22}>
            <DailyQuoteCard />
          </ScrollReveal>
        </div>
      </section>

      {/* ================= 花园畦 ================= */}
      <section className="py-14">
        <div className="mx-auto w-full max-w-5xl px-4">
          <ScrollReveal className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.35em]" style={{ color: "var(--gh-leaf)" }}>THE GARDEN · 花园</p>
              <h2 className="font-display mt-2 text-2xl font-semibold tracking-wide md:text-3xl">现在园子里</h2>
              <p className="mt-1 text-sm text-muted-foreground">每株植物是一篇公开笔记 · 点植物去看它，点「浇水」救活打蔫的</p>
            </div>
          </ScrollReveal>

          <ScrollReveal y={44}>
            <GardenBeds notes={notes ?? []} />
          </ScrollReveal>
        </div>
      </section>

      {/* ================= 标本馆 ================= */}
      <section className="py-14">
        <div className="mx-auto w-full max-w-5xl px-4">
          <ScrollReveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.35em]" style={{ color: "var(--gh-sky)" }}>HERBARIUM · 标本馆</p>
              <h2 className="font-display mt-2 text-2xl font-semibold tracking-wide md:text-3xl">开过花的，都成了标本</h2>
              <p className="mt-1 text-sm text-muted-foreground">文章即标本：拉丁学名、采集日期、原产畦俱全</p>
            </div>
            <Link to="/blog" className="group inline-flex items-center gap-1 text-sm text-primary hover:underline">
              全部标本
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
          </ScrollReveal>

          {published.length === 0 ? (
            <ScrollReveal>
              <p className="rounded-2xl border border-dashed border-border bg-card/60 p-12 text-center text-sm text-muted-foreground">
                还没有开过花 —— 去工作台把第一株养成文章
              </p>
            </ScrollReveal>
          ) : (
            <div className="grid gap-x-5 gap-y-9 md:grid-cols-3">
              {published.map((post, i) => (
                <ScrollReveal key={post.id} delay={i * 0.08} y={36}>
                  <SpecimenCard post={post} index={i} />
                </ScrollReveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ================= 幼苗池 + 园丁小屋 ================= */}
      <section className="py-14">
        <div className="mx-auto grid w-full max-w-5xl gap-5 px-4 md:grid-cols-2">
          {/* 幼苗池 */}
          <ScrollReveal y={32} className="h-full">
            <div className="h-full rounded-2xl border border-border bg-card p-6">
              <p className="text-xs font-semibold tracking-[0.35em]" style={{ color: "var(--gh-leaf)" }}>SEEDLINGS · 幼苗池</p>
              <h3 className="font-display mt-2 mb-3 text-xl font-semibold">刚种下的想法</h3>
              {seedlings.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">苗床空着，等一粒种子</p>
              ) : (
                <div className="gh-seed-list">
                  {seedlings.map((n) => {
                    const state = notePlantState(n);
                    const pct = n.is_public ? 100 : Math.min(92, 10 + daysSince(n.created_at) * 8);
                    const label =
                      state === "wilted"
                        ? `缺水 ${daysSince(n.updated_at)} 天`
                        : state === "bloom"
                          ? "已开花"
                          : state === "sprout"
                            ? "刚播种"
                            : `生长第 ${Math.max(1, daysSince(n.created_at))} 天`;
                    return (
                      <Link
                        key={n.id}
                        to={`/notes/${n.id}`}
                        className="flex items-center gap-3 border-b border-dashed border-border py-3 last:border-none hover:bg-accent/40"
                      >
                        <Sprout size={16} className={state === "wilted" ? "text-muted-foreground" : "text-primary"} />
                        <span className="min-w-0 flex-1">
                          <b className="block truncate text-sm font-medium">{n.title}</b>
                          <small className="text-xs text-muted-foreground">{label}</small>
                        </span>
                        <span className="gh-meter" aria-hidden>
                          <i style={{ width: `${pct}%` }} />
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </ScrollReveal>

          {/* 园丁小屋 */}
          <ScrollReveal y={32} delay={0.08} className="h-full">
            <div id="gardener" className="h-full scroll-mt-24 rounded-2xl border border-border bg-card p-6">
              <p className="text-xs font-semibold tracking-[0.35em]" style={{ color: "var(--gh-terra)" }}>GARDENER · 园丁小屋</p>
              <h3 className="font-display mt-2 mb-3 text-xl font-semibold">园丁替你照看一切</h3>

              <div className="ml-auto w-fit max-w-[92%] rounded-xl rounded-br-sm bg-secondary px-3.5 py-2.5 text-sm">
                上周记的 pgvector 调参要点，帮我找找
              </div>
              <div className="mt-2.5 max-w-[92%] rounded-xl rounded-bl-sm px-3.5 py-2.5 text-sm" style={{ background: "var(--gh-bloom-soft)" }}>
                在温室找到啦，要点有三：probes 从 10 起调；切片重叠 100 字更准；先过滤标签再检索能省一半时间。
                <b style={{ color: "var(--gh-leaf-deep)" }}> 来源 3 条：</b>
                <span className="mt-2 flex flex-wrap gap-2">
                  {["温室 · 架 B-12", "标本 No.041", "幼苗 · 生长中"].map((s) => (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs"
                      style={{ borderColor: "var(--gh-leaf)", color: "var(--gh-leaf-deep)" }}
                    >
                      <Leaf size={11} />
                      {s}
                    </span>
                  ))}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-full border-[1.5px] border-border px-4 py-1.5">
                <input
                  readOnly
                  placeholder="问问园丁……"
                  aria-label="问问园丁"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                />
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Link
                    to={token ? "/admin/chat" : "/login"}
                    aria-label="去问园丁"
                    className="grid h-8 w-8 place-items-center rounded-full text-primary-foreground"
                    style={{ background: "var(--gh-terra)" }}
                  >
                    <Send size={14} />
                  </Link>
                </motion.div>
              </div>
              <p className="mt-2.5 text-center text-xs text-muted-foreground">园丁 = 你的 AI 知识库助手，需园主模式</p>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
}
