import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

import { gsap, useGSAP } from "@/lib/gsap";
import { useSeason, type Season } from "@/lib/season";

/**
 * 四季四种转场机制，运动全部由 GSAP 时间线驱动：
 * 春·绽放 —— 十片花瓣 rotationX 折叠态错落「绽放」张满全屏 →
 *            逐片脱离花芯 → 沿 MotionPath 波浪轨迹飘落穿过新页；
 * 夏·涨潮 —— 海水 GSAP 缓动涨/退，双层浪错相漂移，泡泡按
 *            「上浮-摇摆-消散」时间线循环，水下光柱洒光；
 * 秋·风阵 —— 两层羽化风带 GSAP 平移错相扫过，枫叶沿小弧线打卷；
 * 冬·结霜 —— 半透冰霜 GSAP 蔓延爬满 → 融化滑落，六臂雪花晶体错落弹出闪烁。
 */

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

const MAPLE_FILL = ["#d9542f", "#c2622f", "#e2884f", "#b8712e"];
const MAPLE_D = "M0 -6 L1 -3.2 L3.6 -4.6 L2.5 -1.5 L5.4 -1.1 L3 0.9 L3.9 3.6 L0.9 2.4 L0 5.4 L-0.9 2.4 L-3.9 3.6 L-3 0.9 L-5.4 -1.1 L-2.5 -1.5 L-3.6 -4.6 L-1 -3.2 Z";

function MapleSvg({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-8 -9 16 17" aria-hidden>
      <path d={MAPLE_D} fill={MAPLE_FILL[Math.floor(rnd(0, 3))] ?? "#c2622f"} />
      <path d="M0 5.4 v2.6" stroke="#8a4a26" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

/** 六臂雪花晶体 */
function SnowflakeSvg({ size = 24, className, style }: { size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={className} style={style}>
      <g stroke="#dceefb" strokeWidth="1.2" strokeLinecap="round" fill="none">
        {[0, 60, 120].map((a) => (
          <g key={a} transform={`rotate(${a} 12 12)`}>
            <path d="M12 1.5 V22.5" />
            <path
              d="M12 6 L9.7 3.7 M12 6 L14.3 3.7 M12 18 L9.7 20.3 M12 18 L14.3 20.3 M12 9.6 L10.2 7.8 M12 9.6 L13.8 7.8 M12 14.4 L10.2 16.2 M12 14.4 L13.8 16.2"
              strokeWidth="0.85"
            />
          </g>
        ))}
        <circle cx="12" cy="12" r="1.5" strokeWidth="1" />
      </g>
    </svg>
  );
}

/** 带渐变脉络的花瓣 */
function PetalSvg({ i }: { i: number }) {
  const gid = `gh-petal-g-${i}`;
  return (
    <svg viewBox="0 0 100 60" aria-hidden style={{ width: "100%", display: "block" }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fac9da" />
          <stop offset="52%" stopColor="#f3a8c4" />
          <stop offset="100%" stopColor="#ec8fb0" />
        </linearGradient>
      </defs>
      <path
        d="M2 30 C 24 4 66 2 97 30 C 66 58 24 56 2 30 Z"
        fill={`url(#${gid})`}
        stroke="rgba(214,110,150,0.4)"
        strokeWidth="1"
      />
      <path d="M7 30 C 34 25.5 68 25.5 93 30" stroke="rgba(255,255,255,0.5)" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <path d="M30 30 C 36 20 44 15 52 13 M52 30 C 50 22 52 17 56 14" stroke="rgba(214,110,150,0.3)" strokeWidth="0.9" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 飘落粒子：GSAP MotionPath 波浪轨迹下落 + 自转，首尾淡入淡出。
 * 元素由各季节 JSX 提供（.gh-fall，内联 left 定位），进入 DOM 即注册。
 */
function swayFall(el: HTMLElement) {
  const dur = rnd(2.2, 3);
  const sway = rnd(26, 70);
  const h = window.innerHeight * rnd(1.02, 1.16);
  gsap.set(el, { y: -70, opacity: 0, rotation: rnd(-40, 40) });
  gsap
    .timeline({ delay: rnd(0.4, 1.4) })
    .to(el, { opacity: 1, duration: 0.35, ease: "sine.out" }, 0)
    .to(el, { opacity: 0, duration: 0.5, ease: "sine.in" }, dur - 0.5)
    .to(
      el,
      {
        motionPath: {
          path: [
            { x: 0, y: 0 },
            { x: sway, y: h * 0.3 },
            { x: -sway * 0.7, y: h * 0.62 },
            { x: sway * 0.45, y: h },
          ],
        },
        duration: dur,
        ease: "none",
      },
      0,
    )
    .to(el, { rotation: `+=${rnd(100, 260)}`, duration: dur, ease: "none" }, 0);
  // 飘落中的呼吸缩放（像被气流轻拍）
  gsap.to(el, { scale: `+=${rnd(0.12, 0.26)}`, duration: dur / 3, repeat: 2, yoyo: true, ease: "sine.inOut" });
}

/* —— 春 · 绽放 —— */
function BloomSpring() {
  return (
    <>
      <div className="gh-bloom-disc" />
      {/* 花瓣容器只带径向 rotation；绽放/脱离由 GSAP 驱动内层 */}
      {Array.from({ length: 10 }, (_, i) => (
        <div key={`p${i}`} className="gh-bloom-petal" data-angle={i * 36}>
          <div className="gh-bloom-inner">
            <PetalSvg i={i} />
          </div>
        </div>
      ))}
      {/* 金蕊：花瓣张开后浮现，随后向上飘散 */}
      <div className="gh-bloom-stamens">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={`st${i}`} style={{ transform: `rotate(${i * 60 + 14}deg)` }} />
        ))}
      </div>
      {/* 绽放后沿波浪轨迹飘落的花瓣 */}
      {Array.from({ length: 14 }, (_, i) => (
        <span key={`f${i}`} className="gh-fall" style={{ left: `${rnd(2, 98)}%` }}>
          <span
            style={{
              display: "block",
              width: rnd(12, 18),
              height: rnd(9, 13),
              background: i % 2 ? "#f4a4c0" : "#f9c9d8",
              borderRadius: "72% 28% 65% 35% / 62% 55% 45% 38%",
              boxShadow: "inset 0 -2px 3px rgba(0,0,0,.05)",
            }}
          />
        </span>
      ))}
    </>
  );
}

/* —— 夏 · 涨潮 —— */
function TideSummer() {
  const wave = "M0 40 Q 75 8 150 40 T 300 40 T 450 40 T 600 40 T 750 40 T 900 40 T 1050 40 T 1200 40 T 1350 40 T 1500 40 T 1650 40 T 1800 40 T 1950 40 T 2100 40 T 2250 40 T 2400 40 V 60 H 0 Z";
  return (
    <div className="gh-tide">
      {/* 水下光柱 */}
      <span className="gh-tide-ray" style={{ left: "24%", animationDelay: "-2s" }} />
      <span className="gh-tide-ray" style={{ left: "56%", animationDelay: "-4s" }} />
      {/* 高光滑泡（GSAP 循环驱动） */}
      {Array.from({ length: 10 }, (_, i) => (
        <span
          key={`bb${i}`}
          className="gh-tide-bubble"
          style={{ left: `${rnd(4, 94)}%`, bottom: `${rnd(2, 30)}%`, width: rnd(6, 16), height: rnd(6, 16) }}
        />
      ))}
      {/* 微气泡（更小更快，增加水的生气） */}
      {Array.from({ length: 6 }, (_, i) => (
        <span
          key={`mb${i}`}
          className="gh-tide-bubble"
          style={{ left: `${rnd(6, 92)}%`, bottom: `${rnd(2, 26)}%`, width: rnd(3, 5), height: rnd(3, 5) }}
        />
      ))}
      {/* 浪尖高光线 */}
      {/* 滚浪潮层：海面里层层推进的涌浪（GSAP 错速漂移） */}
      <div className="gh-tide-band" style={{ top: "9vh" }}>
        <svg viewBox="0 0 2400 60" preserveAspectRatio="none" aria-hidden>
          <path d={wave} fill="rgba(140,195,230,0.4)" />
        </svg>
      </div>
      <div className="gh-tide-band" style={{ top: "22vh" }}>
        <svg viewBox="0 0 2400 60" preserveAspectRatio="none" aria-hidden>
          <path d={wave} fill="rgba(110,185,222,0.5)" />
        </svg>
      </div>
      {/* 后层浪（浅、慢） */}
      <div className="gh-tide-crest back">
        <svg viewBox="0 0 2400 60" preserveAspectRatio="none" aria-hidden>
          <path d={wave} fill="rgba(140,195,230,0.8)" />
        </svg>
      </div>
      {/* 浪花：浪尖上的飞溅水珠（GSAP 抛物线喷溅） */}
      {Array.from({ length: 20 }, (_, i) => (
        <span key={`sp${i}`} className="gh-tide-spray" style={{ left: `${rnd(2, 96)}%`, width: rnd(3, 8), height: rnd(3, 8) }} />
      ))}
      {/* 浪尖高光线 */}
      <span className="gh-tide-glint" />
      {/* 泡沫群 */}
      {Array.from({ length: 12 }, (_, i) => (
        <span
          key={`fm${i}`}
          className="gh-tide-foam"
          style={{
            left: `${(i % 6) * 17 + rnd(2, 9)}%`,
            top: i < 6 ? -12 : -20,
            width: rnd(6, 15),
            height: rnd(5, 12),
            animationDelay: `${rnd(-1.4, 0)}s`,
          }}
        />
      ))}
      {/* 前层浪（深、快） */}
      <div className="gh-tide-crest">
        <svg viewBox="0 0 2400 60" preserveAspectRatio="none" aria-hidden>
          <path d={wave} fill="rgba(70,150,210,0.9)" />
        </svg>
      </div>
    </div>
  );
}

/* —— 秋 · 风阵 —— */
function GustAutumn() {
  return (
    <>
      {/* 羽化风带（淡，只提供「一阵风」的方向感） */}
      <div className="gh-gust" />
      <div className="gh-gust lag" />
      {/* 枫叶各自沿 S 形轨迹横穿全屏（GSAP MotionPath，出发时间/速度/翻转各异；每第 9 片打漩涡） */}
      {Array.from({ length: 26 }, (_, i) => (
        <span
          key={`al${i}`}
          className="gh-aleaf"
          data-swirl={i % 9 === 0 ? "" : undefined}
          style={{ top: `${rnd(2, 88)}%`, left: "-12vw", filter: "drop-shadow(0 1px 3px rgba(138,74,38,.2))" }}
        >
          <MapleSvg size={rnd(16, 30)} />
        </span>
      ))}
      {/* 风过之后还在飘的枫叶 */}
      {Array.from({ length: 12 }, (_, i) => (
        <span key={`fl${i}`} className="gh-fall" style={{ left: `${rnd(2, 98)}%` }}>
          <MapleSvg size={rnd(16, 24)} />
        </span>
      ))}
    </>
  );
}

/* —— 冬 · 结霜 → 开裂 → 碎冰解冻 —— */
/* 冻屏沿裂纹切成 9 块不规则冰片（顶点共享，拼合无缝；裂纹画在这些边界上） */
const FRAGMENTS = [
  "0% 0%, 36% 0%, 42% 34%, 0% 30%",
  "36% 0%, 70% 0%, 66% 26%, 42% 34%",
  "70% 0%, 100% 0%, 100% 32%, 66% 26%",
  "0% 30%, 42% 34%, 38% 60%, 0% 64%",
  "42% 34%, 66% 26%, 70% 58%, 38% 60%",
  "66% 26%, 100% 32%, 100% 66%, 70% 58%",
  "0% 64%, 38% 60%, 40% 100%, 0% 100%",
  "38% 60%, 70% 58%, 72% 100%, 40% 100%",
  "70% 58%, 100% 66%, 100% 100%, 72% 100%",
];
/* 冰片重心（%），碎裂时沿离心方向飞坠 */
const FRAG_CENTER: Array<[number, number]> = [
  [18, 16], [53, 15], [84, 15],
  [17, 47], [54, 45], [84, 46],
  [19, 81], [55, 80], [85, 81],
];
/* 裂纹沿共享边界放射（GSAP 描线，先于碎裂出现） */
const CRACK_PATHS = [
  "M52 36 L42 34 L36 0",
  "M52 36 L66 26 L70 0",
  "M52 36 L66 26 L100 32",
  "M52 36 L42 34 L0 30",
  "M52 36 L42 34 L38 60 L0 64",
  "M52 36 L38 60 L40 100",
  "M52 36 L70 58 L72 100",
  "M52 36 L70 58 L100 66",
  "M52 36 L45 50 L38 60",
  "M52 36 L60 44 L66 60",
];

function FrostWinter() {
  return (
    <div className="gh-frost-wrap">
      {/* 九块冰片拼成整面冻屏，解冻时沿裂纹离心碎飞 */}
      {FRAGMENTS.map((poly, i) => (
        <div key={`fg${i}`} className="gh-frag" style={{ clipPath: `polygon(${poly})` }} />
      ))}
      {/* 冰裂纹：沿冰片边界从中心炸开（GSAP 描线） */}
      <span className="gh-crack-flash" />
      {Array.from({ length: 6 }, (_, i) => (
        <span key={`gn${i}`} className="gh-glint" style={{ top: `${rnd(28, 46)}%`, left: `${rnd(40, 64)}%`, width: rnd(3, 6), height: rnd(3, 6) }} />
      ))}
      <svg className="gh-cracks" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <g stroke="rgba(96,140,180,0.9)" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {CRACK_PATHS.map((d, i) => (
            <path key={i} d={d} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
        <g stroke="rgba(255,255,255,0.75)" strokeWidth="0.6" fill="none" strokeLinecap="round">
          {CRACK_PATHS.map((d, i) => (
            <path key={i} d={d} vectorEffect="non-scaling-stroke" transform="translate(0.8 0.6)" opacity="0.8" />
          ))}
        </g>
      </svg>
      {/* 冻在冰面上的雪花晶体 */}
      {Array.from({ length: 12 }, (_, i) => (
        <span key={`cr${i}`} className="gh-frost-crystal" style={{ top: `${rnd(6, 78)}%`, left: `${rnd(6, 88)}%` }}>
          <SnowflakeSvg size={rnd(22, 40)} />
        </span>
      ))}
      {/* 解冻时飘的雪 */}
      {Array.from({ length: 14 }, (_, i) => (
        <span key={`fs${i}`} className="gh-fall" style={{ left: `${rnd(2, 98)}%` }}>
          <SnowflakeSvg size={rnd(10, 18)} />
        </span>
      ))}
    </div>
  );
}

/** 常驻氛围层：四角大色晕 */
export function SeasonAmbient() {
  const season = useSeason((s) => s.season);
  return <div aria-hidden className={`gh-ambient gh-ambient-${season}`} />;
}

export function SeasonTransition() {
  const season = useSeason((s) => s.season);
  const prefersReduced = useReducedMotion();
  const prev = useRef<Season | null>(null);
  const [stx, setStx] = useState<{ key: number; season: Season } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prev.current === null) {
      prev.current = season; // 首次挂载不播
      return;
    }
    if (prev.current === season) return;
    prev.current = season;
    if (prefersReduced) return;
    setStx({ key: Date.now(), season });
    const t = window.setTimeout(() => setStx(null), 4400);
    return () => window.clearTimeout(t);
  }, [season, prefersReduced]);

  // GSAP 时间线：每次转场实例挂载时驱动一次，卸载即 revert 清理
  useGSAP(
    () => {
      if (!stx) return;
      const root = rootRef.current;
      if (!root) return;
      const S = stx.season;

      // 通用：缓落粒子沿波浪轨迹飘下
      gsap.utils.toArray<HTMLElement>(".gh-fall").forEach((el) => swayFall(el));

      if (S === "spring") {
        const disc = root.querySelector(".gh-bloom-disc");
        const petals = gsap.utils.toArray<HTMLElement>(".gh-bloom-petal");
        // 花瓣容器摆到各自的径向角度
        petals.forEach((p, i) => gsap.set(p, { rotation: i * 36, xPercent: 0 }));
        const inners = petals.map((p) => p.querySelector(".gh-bloom-inner") as HTMLElement);
        const stamens = root.querySelector(".gh-bloom-stamens");
        // 1) 花芯晕开
        gsap.fromTo(disc, { scale: 0 }, { scale: 1, duration: 1.1, ease: "expo.out" });
        gsap.to(disc, { opacity: 0, scale: 1.1, duration: 1.0, ease: "power1.out", delay: 1.7 });
        // 2) 花瓣折叠态（rotationX 折起）错落绽放
        gsap.fromTo(
          inners,
          { scale: 0, rotationX: 78, y: "-6vmax", transformPerspective: 700 },
          {
            scale: 1,
            rotationX: 0,
            y: "-42vmax",
            duration: 1.05,
            ease: "back.out(1.35)",
            stagger: { each: 0.065, from: "center" },
            delay: 0.12,
          },
        );
        // 金蕊：花瓣张开后浮现，再向上飘散
        gsap
          .timeline()
          .fromTo(stamens, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.7)", delay: 0.65 })
          .to(stamens, { y: "-34vmax", opacity: 0, duration: 1.1, ease: "power1.out", delay: 1.05 });
        // 3) 绽放完成后逐片脱离花芯，向外飘散消失
        inners.forEach((el) => {
          gsap.to(el, {
            y: "-112vmax",
            x: rnd(-9, 9) + "vmax",
            rotation: rnd(-160, 160),
            scale: rnd(0.55, 0.95),
            opacity: 0,
            duration: rnd(1.2, 1.8),
            ease: "power1.in",
            delay: rnd(1.75, 2.5),
          });
        });
      }

      if (S === "summer") {
        const tide = root.querySelector(".gh-tide");
        // 涨 → 液态回弹落定 → 退
        gsap
          .timeline()
          .fromTo(tide, { y: "106vh" }, { y: "-1.5vh", duration: 1.15, ease: "power2.inOut" })
          .to(tide, { y: "0vh", duration: 0.3, ease: "sine.inOut" })
          .to(tide, { y: "106vh", duration: 1.25, ease: "power2.in" }, 2.0);
        // 四层浪面错速漂移（前浪、后浪 + 两层滚浪潮带）
        root.querySelectorAll<HTMLElement>(".gh-tide-crest svg, .gh-tide-band svg").forEach((svg, i) => {
          gsap.fromTo(svg, { xPercent: 0 }, { xPercent: -50, duration: 1.7 + i * 0.55, ease: "none", repeat: -1, yoyo: true });
        });
        // 浪花：水珠沿抛物线从浪尖喷起再落下，循环
        root.querySelectorAll<HTMLElement>(".gh-tide-spray").forEach((s) => {
          gsap
            .timeline({ repeat: -1, delay: rnd(0, 1.6), repeatDelay: rnd(0.2, 0.8) })
            .fromTo(s, { y: 0, x: 0, opacity: 0 }, { opacity: 0.95, y: rnd(-52, -24), x: rnd(-16, 16), duration: rnd(0.45, 0.75), ease: "power1.out" })
            .to(s, { y: "+=36", x: `+=${rnd(6, 18)}`, opacity: 0, duration: rnd(0.4, 0.6), ease: "power1.in" });
        });
        // 浪尖高光线随波明灭
        const glintLine = root.querySelector(".gh-tide-glint");
        gsap.to(glintLine, { opacity: 0.85, duration: 0.9, ease: "sine.inOut", repeat: -1, yoyo: true });
        gsap.fromTo(glintLine, { xPercent: -6 }, { xPercent: 6, duration: 2.2, ease: "sine.inOut", repeat: -1, yoyo: true });
        // 泡泡：上浮 + 左右摇摆 + 出水前消散，循环
        root.querySelectorAll<HTMLElement>(".gh-tide-bubble").forEach((b) => {
          const d = rnd(1.3, 2.1);
          gsap
            .timeline({ repeat: -1, delay: rnd(0, 1.4), repeatDelay: rnd(0.1, 0.6) })
            .fromTo(b, { y: 0, opacity: 0, scale: 0.6 }, { opacity: 0.9, scale: 1, duration: d * 0.3, ease: "sine.out" })
            .to(b, { y: () => -window.innerHeight * 0.28, duration: d * 0.4, ease: "power1.out" }, 0)
            .to(b, { opacity: 0, scale: 1.12, duration: d * 0.3, ease: "sine.in" }, ">")
            .to(b, { x: "+=18", duration: d * 0.35, ease: "sine.inOut" }, 0)
            .to(b, { x: "-=26", duration: d * 0.35, ease: "sine.inOut" }, d * 0.35)
            .to(b, { x: "+=12", duration: d * 0.3, ease: "sine.inOut" }, d * 0.7);
        });
      }

      if (S === "autumn") {
        // 风带错相平移（淡，只给方向感）
        root.querySelectorAll<HTMLElement>(".gh-gust").forEach((band, i) => {
          gsap.set(band, { rotation: -13, x: "-125vw" });
          gsap.to(band, { x: "125vw", duration: 2.2, ease: "power1.inOut", delay: i * 0.18 });
        });
        // 枫叶各自沿 S 形轨迹横穿全屏：出发错落、速度各异、途中上下翻飞；
        // 每第 9 片（data-swirl）先打一个回旋漩涡再被风带走
        root.querySelectorAll<HTMLElement>(".gh-aleaf").forEach((leaf) => {
          const y0 = rnd(-6, 10) + "vh";
          gsap.set(leaf, { y: y0 });
          const swirl = leaf.hasAttribute("data-swirl");
          const W = window.innerWidth;
          const path = swirl
            ? [
                { x: 0, y: 0 },
                { x: W * 0.22, y: -6 + "vh" },
                { x: W * 0.34, y: 4 + "vh" },
                { x: W * 0.2, y: 10 + "vh" },
                { x: W * 0.38, y: -4 + "vh" },
                { x: W * 0.62, y: 6 + "vh" },
                { x: W * 0.52, y: 16 + "vh" },
                { x: W * 0.8, y: 2 + "vh" },
                { x: W * 1.1, y: 12 + "vh" },
              ]
            : [
                { x: 0, y: 0 },
                { x: W * 0.32, y: rnd(-16, 14) + "vh" },
                { x: W * 0.64, y: rnd(-12, 20) + "vh" },
                { x: W * 1.1, y: rnd(-10, 26) + "vh" },
              ];
          const dur = swirl ? rnd(3, 3.6) : rnd(1.8, 2.8);
          gsap
            .timeline({ delay: rnd(0, 0.9) })
            .to(leaf, { opacity: 1, duration: 0.2 }, 0)
            .to(leaf, { motionPath: { path }, duration: dur, ease: "none" }, 0)
            .to(leaf, { opacity: 0, duration: 0.3 }, ">-0.25");
          gsap.to(leaf, { rotation: rnd(-320, 320), duration: dur, ease: "none", delay: rnd(0, 0.9) });
        });
      }

      if (S === "winter") {
        const wrap = root.querySelector(".gh-frost-wrap");
        const crystals = gsap.utils.toArray<HTMLElement>(".gh-frost-crystal");
        const frags = gsap.utils.toArray<HTMLElement>(".gh-frag");
        const cracks = root.querySelector(".gh-cracks");
        // 第一幕：冰霜从右上角蔓延，冻结整屏
        gsap
          .timeline()
          .fromTo(wrap, { scale: 0, rotation: -8, transformOrigin: "88% 8%" }, { scale: 1, rotation: 0, duration: 1.05, ease: "power2.out" })
          .from(crystals, { scale: 0, opacity: 0, rotation: -120, duration: 0.5, ease: "back.out(2)", stagger: { each: 0.05, from: "random" } }, 0.7)
          // 第二幕：冻住的瞬间——轻微震屏，白闪炸开，冰裂纹沿冰片边界描出
          .to(wrap, { keyframes: { x: [4, -5, 3, 0], y: [2, -2, 1, 0] }, duration: 0.32, ease: "power1.inOut" }, 1.45);
        const flash = root.querySelector(".gh-crack-flash");
        gsap.fromTo(flash, { opacity: 0 }, { opacity: 0.9, duration: 0.09, ease: "power1.out", delay: 1.42 });
        gsap.to(flash, { opacity: 0, duration: 0.3, ease: "power1.in", delay: 1.51 });
        const glints = gsap.utils.toArray<HTMLElement>(".gh-glint");
        gsap.fromTo(
          glints,
          { scale: 0, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.3, ease: "back.out(2.5)", stagger: { each: 0.05, from: "random" }, delay: 1.5 },
        );
        gsap.to(glints, { opacity: 0, scale: 0.4, duration: 0.35, delay: 2.15 });
        gsap.utils.toArray<SVGPathElement>(".gh-cracks path").forEach((p, i) => {
          const len = p.getTotalLength();
          gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
          gsap.to(p, { strokeDashoffset: 0, duration: 0.38, ease: "power2.in", delay: 1.45 + i * 0.05 });
        });
        // 第三幕：解冻——冰片沿裂纹离心碎飞 + 坠落
        frags.forEach((f, i) => {
          const [cx, cy] = FRAG_CENTER[i];
          gsap.to(f, {
            x: `${(cx - 52) * rnd(1.6, 2.4)}vw`,
            y: `${(cy - 36) * rnd(0.9, 1.4) + 42}vh`,
            rotation: rnd(-46, 46),
            opacity: 0,
            duration: rnd(0.95, 1.3),
            ease: "power2.in",
            delay: 2.05 + i * 0.03,
          });
        });
        gsap.to(crystals, { opacity: 0, duration: 0.4, delay: 2.0 });
        gsap.to(cracks, { opacity: 0, duration: 0.3, delay: 2.1 });
      }
    },
    { scope: rootRef, dependencies: [stx?.key] },
  );

  if (!stx) return null;
  return (
    <div key={stx.key} ref={rootRef} className="gh-stx" aria-hidden>
      {stx.season === "spring" && <BloomSpring />}
      {stx.season === "summer" && <TideSummer />}
      {stx.season === "autumn" && <GustAutumn />}
      {stx.season === "winter" && <FrostWinter />}
    </div>
  );
}
