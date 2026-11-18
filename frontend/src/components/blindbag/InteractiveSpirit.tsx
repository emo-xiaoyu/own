import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

import { gsap } from "@/lib/gsap";
import { fxColorOf, playAttack, playGreet, playUltimate, startIdleLife } from "@/lib/blindbag/actions";
import { customArt, stageArt } from "@/lib/blindbag/art";
import { burstOf, type StageNo } from "@/lib/blindbag/evolution";
import type { Move, Spirit } from "@/lib/blindbag/types";
import { petArtOf } from "@/components/blindbag/pets/registry";
import type { PetMood, Season } from "@/components/blindbag/pets/petkit";
import { useSeason } from "@/lib/season";
import { cn } from "@/lib/utils";

/**
 * 活体精灵：可拖拽、会看方向、有表情、会放招、能超进化、会跟同伴打招呼。
 *
 * 渲染优先级：开模组件（pets/registry.ts）→ CC0 位图兜底（art.ts）。
 * 脸（表情状态机）由开模组件内部管理；动作（GSAP）统一走 actions.ts。
 */

type MoodName = "normal" | "blink" | "surprised" | "squint" | "happy" | "lookL" | "lookR" | "dizzy" | "doze";

/** 内部情绪 → 开模组件表情 */
const FACE_OF: Record<MoodName, PetMood> = {
  normal: "normal",
  blink: "blink",
  surprised: "shock",
  squint: "sleepy",
  happy: "happy",
  lookL: "normal",
  lookR: "normal",
  dizzy: "dizzy",
  doze: "sleepy",
};

/** 内部情绪 → 位图兜底的 CSS 姿态类 */
const BITMAP_CLASS: Record<MoodName, string> = {
  normal: "",
  blink: "m-blink",
  surprised: "m-shock",
  squint: "m-tilt",
  happy: "m-cheer",
  lookL: "m-peek-l",
  lookR: "m-peek-r",
  dizzy: "m-dizzy",
  doze: "m-doze",
};

interface Personality {
  energy: number;
  chatty: number;
  sleepy: number;
}

function personalityOf(seed: string): Personality {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const r = (shift: number) => ((h >>> shift) % 1000) / 1000;
  return {
    energy: 0.35 + r(0) * 0.55,
    chatty: 0.2 + r(8) * 0.55,
    sleepy: 0.12 + r(16) * 0.45,
  };
}

export interface InteractiveSpiritProps {
  spirit: Spirit;
  /** 性格种子：同精灵不同实例也能有不同脾气 */
  seed: string;
  mode: "card" | "ground";
  size?: number;
  /** 当前形态（决定画哪张图）；ground 模式默认跟随 stageKey */
  stage?: StageNo;
  /** 异色闪光 */
  shiny?: boolean;
  /** ground 模式：放风场地的尺寸（px），变化时自动夹回边界 */
  bounds?: { w: number; h: number } | null;
  /** 出生 x 坐标（px，父组件按草地宽度均布） */
  x0?: number;
  /** 出生落地的延迟（错开多只一起蹦出来的节奏） */
  spawnDelay?: number;
  /** 当前形态序号（0 幼崽 / 1 成长 / 2 成熟）：升阶时自动播进化仪式 */
  stageKey?: number;
  /** 形态名（幼崽期/成长期/成熟期），显示在脚下 */
  stageLabel?: string;
  /** 距下一形态进度 0-100 */
  growthPct?: number;
  /** 进化仪式气泡文案 */
  celebrateName?: string;
  /** 亲密度版本号（驱动限时超进化） */
  careVersion?: number;
  /** 喂果信号：变化时演出吃果反应 */
  feedSignal?: number;
  /** 是否显示喂果按钮（有园果库存时） */
  canFeed?: boolean;
  /** 羁绊：>0 时向 bondDir 方向的同伴打招呼 */
  bondTick?: number;
  bondDir?: -1 | 1;
  onPoke?: () => void;
  /** 喂果回调 */
  onFeed?: () => void;
}

export function InteractiveSpirit({
  spirit,
  seed,
  mode,
  size = 92,
  stage,
  shiny = false,
  bounds = null,
  x0,
  spawnDelay = 0,
  stageKey = 0,
  stageLabel,
  growthPct,
  celebrateName,
  careVersion = 0,
  feedSignal = 0,
  canFeed = false,
  bondTick = 0,
  bondDir = 1,
  onPoke,
  onFeed,
}: InteractiveSpiritProps) {
  const petRef = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const season = useSeason((s) => s.season);
  const [mood, setMood] = useState<MoodName>("normal");
  const [line, setLine] = useState("");
  const [bubble, setBubble] = useState(false);
  const [burst, setBurst] = useState(false);
  const [cooling, setCooling] = useState(0);
  /** 点选技能菜单（点击宠物弹出） */
  const [menuOpen, setMenuOpen] = useState(false);

  const timers = useRef<number[]>([]);
  const pos = useRef({ x: 0, y: 0 });
  const drag = useRef({ on: false, moved: 0, px: 0, py: 0 });
  const moodRef = useRef<MoodName>("normal");
  const spawned = useRef(false);
  const lastMoveAt = useRef(0);
  const lastAutoCast = useRef(0);
  const personality = useMemo(() => personalityOf(seed), [seed]);

  const curStage = (stage ?? (mode === "ground" ? (stageKey as StageNo) : 0)) as StageNo;
  // 自定义皮肤最高优先（custom/<id>-<stage>.png）
  const custom = useMemo(() => customArt(spirit.id, curStage), [spirit.id, curStage]);
  const Art = custom ? undefined : petArtOf(spirit.id, curStage);
  // 位图素材没有第 4 阶立绘：造型停在成熟期，究极期用特效层表达
  const bitmapStage = (Math.min(curStage, 2) ?? 0) as StageNo;
  const bitmapArt = useMemo(
    () => (custom ?? (Art ? "" : stageArt(spirit.id, bitmapStage))),
    [custom, Art, spirit.id, bitmapStage],
  );
  const moves: Move[] = spirit.moves[curStage] ?? [];
  const isGround = mode === "ground";

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  /** 换表情并在 ms 后回到 normal（拖拽中的表情由 drag 逻辑自己管） */
  const showMood = (m: MoodName, ms = 650) => {
    if (drag.current.on) return;
    moodRef.current = m;
    setMood(m);
    later(() => {
      if (!drag.current.on && moodRef.current === m) {
        moodRef.current = "normal";
        setMood("normal");
      }
    }, ms);
  };

  /** 台词气泡 */
  const speak = (text?: string) => {
    const lines = spirit.say;
    setLine(text ?? lines[Math.floor(Math.random() * lines.length)]);
    setBubble(true);
    later(() => setBubble(false), 1900);
  };

  const poke = () => {
    speak();
    showMood("happy", 900);
    const el = petRef.current;
    if (el && !reduced) {
      gsap
        .timeline()
        .to(el, { y: (pos.current.y -= 16), duration: 0.14, ease: "power1.out" })
        .to(el, { y: (pos.current.y += 16), duration: 0.2, ease: "bounce.out" });
    }
    onPoke?.();
  };

  /* ---------- 放招（fromUser=false 时为随机触发，不走亲密度） ---------- */
  const fireMove = (index: number, fromUser = true) => {
    const mv = moves[index];
    if (!mv) return;
    const now = Date.now();
    const cd = index === 2 ? 6000 : 1400;
    if (now - lastMoveAt.current < cd) return;
    lastMoveAt.current = now;
    setCooling(index);
    later(() => setCooling(0), 420);

    const el = petRef.current;
    if (!el) return;
    const fx = fxColorOf(mv.fx);
    if (index === 2) {
      speak(`接招——${mv.name}！`);
      showMood("happy", 1500);
      playUltimate(el, fx, mv.name, pos.current.y);
    } else {
      speak(`${mv.name}！`);
      showMood(index === 0 ? "happy" : "surprised", 900);
      playAttack(el, fx);
    }
    if (fromUser) onPoke?.(); // 用户放招算互动走亲密度；随机触发不走
  };

  /* ---------- 地板 / 边界 ---------- */
  // 49 = 草地虚线（bottom:30）上方一点，脚踩线，脚下还给形态徽章留够空间
  const floorY = () => (bounds ? bounds.h - 49 - size * 0.82 : 0);
  const clampX = (x: number) => (bounds ? Math.min(bounds.w - size * 0.62, Math.max(size * 0.62 - size, x)) : x);
  const clampY = (y: number) => (bounds ? Math.min(floorY(), Math.max(-size * 1.4, y)) : y);

  /** 重力坠落 + 压扁回弹 */
  const fall = (fromY?: number) => {
    const el = petRef.current;
    if (!el) return;
    const start = fromY ?? (gsap.getProperty(el, "y") as number);
    const high = floorY() - start > 140;
    if (reduced) {
      gsap.to(el, { y: floorY(), duration: 0.3, ease: "power1.out" });
      pos.current.y = floorY();
      return;
    }
    setMood(high ? "dizzy" : "surprised");
    moodRef.current = high ? "dizzy" : "surprised";
    gsap
      .timeline()
      .to(el, { y: floorY(), duration: Math.max(0.28, (floorY() - start) / 1400), ease: "power2.in" })
      .to(el, { scaleY: 0.7, scaleX: 1.28, duration: 0.09, ease: "power1.out" })
      .to(el, { scaleY: 1, scaleX: 1, duration: 0.2, ease: "elastic.out(1, 0.4)" })
      .add(() => {
        pos.current.y = floorY();
        if (high) showMood("dizzy", 800);
        else showMood("happy", 600);
      });
  };

  /* ---------- 出生：先保证站在地板上，再表演一次蹦跳落地 ---------- */
  useEffect(() => {
    if (!isGround || !bounds) return;
    const el = petRef.current;
    if (!el) return;
    pos.current.x = clampX(x0 ?? bounds.w / 2 - size / 2);
    pos.current.y = floorY();
    spawned.current = true;
    gsap.killTweensOf(el);
    gsap.set(el, { x: pos.current.x, y: pos.current.y, rotation: 0 });
    const t = window.setTimeout(() => {
      if (reduced) return;
      setMood("surprised");
      gsap
        .timeline()
        .to(el, { y: (pos.current.y = floorY() - rnd(90, 150)), duration: 0.3, ease: "power1.out" })
        .to(el, { y: (pos.current.y = floorY()), duration: 0.42, ease: "bounce.out" })
        .to(el, { scaleY: 0.75, scaleX: 1.22, duration: 0.09, ease: "power1.out" })
        .to(el, { scaleY: 1, scaleX: 1, duration: 0.18, ease: "elastic.out(1, 0.4)" })
        .add(() => showMood("happy", 700));
    }, spawnDelay);
    timers.current.push(t);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGround, bounds?.w, bounds?.h, x0]);

  /** 尺寸变化时把宠物夹回边界内（出生前不动它） */
  useEffect(() => {
    if (!isGround || !bounds || !spawned.current) return;
    const el = petRef.current;
    if (!el) return;
    pos.current.x = clampX(pos.current.x);
    pos.current.y = Math.min(floorY(), pos.current.y);
    gsap.to(el, { x: pos.current.x, y: pos.current.y, duration: 0.3, ease: "power2.out" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bounds?.w, bounds?.h]);

  /* ---------- 常驻呼吸/摆尾（开模宠物） + 性格化随机动作 ---------- */
  useEffect(() => {
    let stopLife: (() => void) | undefined;
    if (Art && !reduced) stopLife = startIdleLife(petRef.current ?? document.body);

    let alive = true;
    const el = petRef.current;

    const doHop = () => {
      if (!el || reduced) return;
      setMood("happy");
      moodRef.current = "happy";
      gsap
        .timeline()
        .to(el, { y: (pos.current.y -= 26), duration: 0.16, ease: "power1.out" })
        .to(el, { y: (pos.current.y = floorY()), duration: 0.22, ease: "bounce.out" })
        .add(() => {
          moodRef.current = "normal";
          setMood("normal");
        });
    };
    const doWiggle = () => {
      if (!el || reduced) return;
      gsap.to(el, { keyframes: { rotation: [-9, 9, -5, 5, 0] }, duration: 0.55, ease: "sine.inOut" });
    };
    const doLook = () => {
      setMood(Math.random() < 0.5 ? "lookL" : "lookR");
      later(() => {
        moodRef.current = "normal";
        setMood("normal");
      }, 900);
    };
    const doTalk = () => {
      speak();
      showMood("happy", 1200);
    };
    const doDoze = () => {
      setMood("doze");
      moodRef.current = "doze";
      speak("Zzz…");
      later(() => {
        moodRef.current = "normal";
        setMood("normal");
      }, 1700);
    };
    /** 技能随机自动触发（只放普通技，大招留给用户） */
    const doCast = () => {
      if (!isGround || Date.now() - lastAutoCast.current < 9000) return;
      lastAutoCast.current = Date.now();
      fireMove(Math.random() < 0.5 ? 0 : 1, false);
    };

    const schedule = () => {
      if (!alive) return;
      const wait = rnd(1800, 4600) / Math.max(0.5, personality.energy);
      timers.current.push(
        window.setTimeout(() => {
          if (!alive || drag.current.on) {
            schedule();
            return;
          }
          const pool: Array<[number, () => void]> = [
            [personality.energy * 1.2, doHop],
            [personality.chatty, doTalk],
            [personality.sleepy * 1.1, doDoze],
            [0.55, doLook],
            [0.4, doWiggle],
            [isGround ? personality.energy * 0.7 : 0, doCast],
          ];
          const total = pool.reduce((sum, [w]) => sum + w, 0);
          let roll = Math.random() * total;
          for (const [w, act] of pool) {
            roll -= w;
            if (roll <= 0) {
              act();
              break;
            }
          }
          schedule();
        }, wait),
      );
    };

    // 卡片模式动作轻一些
    if (mode === "card") {
      const light = () => {
        if (!alive) return;
        const roll = Math.random();
        if (roll < 0.45) doLook();
        else if (roll < 0.75) doWiggle();
        else if (roll < 0.9 && !reduced) doHop();
        schedule();
      };
      timers.current.push(window.setTimeout(light, rnd(1200, 2600)));
      return () => {
        alive = false;
        clearTimers();
        stopLife?.();
        if (el) gsap.killTweensOf(el);
      };
    }

    timers.current.push(window.setTimeout(schedule, rnd(1400, 2600)));
    return () => {
      alive = false;
      clearTimers();
      stopLife?.();
      if (el) gsap.killTweensOf(el);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, Art, personality.energy, personality.chatty, personality.sleepy, reduced]);

  /* ---------- 眨眼循环 ---------- */
  useEffect(() => {
    let alive = true;
    const loop = () => {
      if (!alive) return;
      timers.current.push(
        window.setTimeout(() => {
          if (alive && moodRef.current === "normal") {
            setMood("blink");
            later(() => {
              if (moodRef.current === "blink") {
                moodRef.current = "normal";
                setMood("normal");
              }
            }, 150);
          }
          loop();
        }, rnd(2200, 5200)),
      );
    };
    loop();
    return () => {
      alive = false;
    };
  }, []);

  /* ---------- 进化仪式：频闪显形 + 光环脉冲 + 白闪 + 星屑迸发 + 宣告 ---------- */
  const prevStage = useRef(stageKey);
  useEffect(() => {
    const cur = stageKey;
    const prev = prevStage.current;
    prevStage.current = cur;
    if (cur <= prev || !isGround || reduced) return;
    const el = petRef.current;
    if (!el) return;
    speak(`进化成 ${celebrateName ?? "新形态"} 了！`);
    showMood("happy", 1600);

    const body = el.querySelector<HTMLElement>(".gh-pet-body");
    const ring = el.querySelector(".gh-pet-evo");
    const tl = gsap.timeline();
    // 游戏机式的进化频闪：身影忽明忽暗几下再定形
    if (body) {
      tl.fromTo(
        body,
        { filter: "brightness(2.5) saturate(0.15)" },
        { filter: "brightness(1) saturate(1)", duration: 0.62, ease: "steps(4)" },
        0,
      ).set(body, { clearProps: "filter" }, 0.64);
    }
    // 金色进化光环：胀一下再散掉
    if (ring) {
      tl.fromTo(
        ring,
        { opacity: 0, scale: 0.5 },
        { opacity: 1, scale: 1.16, duration: 0.3, ease: "power2.out" },
        0.05,
      ).to(ring, { opacity: 0, scale: 1.55, duration: 0.5, ease: "power1.out" }, ">-0.05");
    }
    tl.to(el, { scale: 1.35, duration: 0.24, ease: "power2.out" }, 0.3).to(
      el,
      { scale: 1, duration: 0.55, ease: "elastic.out(1, 0.35)" },
      ">",
    );

    const flash = el.querySelector(".gh-pet-flash");
    if (flash) gsap.fromTo(flash, { opacity: 0.95 }, { opacity: 0, duration: 0.7, ease: "power1.out" });

    const dots = el.querySelectorAll<HTMLElement>(".gh-pet-sparks i");
    dots.forEach((dot, i) => {
      const ang = (i / dots.length) * Math.PI * 2 + rnd(-0.35, 0.35);
      const dist = rnd(46, 78);
      gsap.fromTo(
        dot,
        { x: 0, y: 0, opacity: 1, scale: 0.5 },
        {
          x: Math.cos(ang) * dist,
          y: Math.sin(ang) * dist - 14,
          opacity: 0,
          scale: 1.2,
          rotation: rnd(-160, 160),
          duration: 0.9,
          ease: "power2.out",
          delay: 0.42,
        },
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageKey]);

  /* ---------- 限时超进化：成熟期亲密度摸满当日上限 → 爆发形态 ---------- */
  useEffect(() => {
    if (!isGround) return;
    const next = burstOf(spirit.id, curStage);
    setBurst((prev) => {
      if (next && !prev) {
        const el = petRef.current;
        if (el && !reduced) {
          speak("超进化！！");
          showMood("happy", 1800);
          gsap.timeline()
            .to(el, { scale: 1.3, duration: 0.26, ease: "power2.out" })
            .to(el, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.35)" });
          const flash = el.querySelector(".gh-pet-flash");
          if (flash) gsap.fromTo(flash, { opacity: 0.9 }, { opacity: 0, duration: 0.8, ease: "power1.out" });
        }
      }
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGround, spirit.id, curStage, careVersion]);

  /* ---------- 羁绊问候 ---------- */
  const prevBond = useRef(bondTick);
  useEffect(() => {
    if (bondTick <= prevBond.current) return;
    prevBond.current = bondTick;
    if (!isGround) return;
    playGreet(petRef.current ?? document.body, bondDir, "");
    showMood("happy", 1000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bondTick]);

  /* ---------- 吃果反应 ---------- */
  const prevFeed = useRef(feedSignal);
  useEffect(() => {
    if (feedSignal <= prevFeed.current) return;
    prevFeed.current = feedSignal;
    if (!isGround) return;
    speak("好吃——！");
    showMood("happy", 1100);
    playGreet(petRef.current ?? document.body, 1, "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedSignal]);

  /* ---------- 拖拽（仅 ground 模式） ---------- */
  const onPointerDown = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (!isGround) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* 忽略 */
    }
    drag.current = { on: true, moved: 0, px: e.clientX, py: e.clientY };
    setMenuOpen(false);
    const el = petRef.current;
    if (el) {
      gsap.killTweensOf(el, "y,rotation,scaleX,scaleY");
      clearTimers();
    }
    setMood("surprised");
    moodRef.current = "surprised";
    gsap.to(el, { scale: 1.09, rotation: 0, duration: 0.15, ease: "power1.out" });
  };

  const onPointerMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    const d = drag.current;
    if (!d.on) return;
    const dx = e.clientX - d.px;
    const dy = e.clientY - d.py;
    d.px = e.clientX;
    d.py = e.clientY;
    d.moved += Math.abs(dx) + Math.abs(dy);

    pos.current.x = clampX(pos.current.x + dx);
    pos.current.y = clampY(pos.current.y + dy);
    const el = petRef.current;
    if (el) gsap.set(el, { x: pos.current.x, y: pos.current.y });

    // 表情随速度：快拖=眯眼被风吹；慢拖=好奇看向拖动方向
    const speed = Math.abs(dx) + Math.abs(dy);
    if (speed > 26) {
      setMood("squint");
      moodRef.current = "squint";
    } else if (speed > 6) {
      setMood(dx > 0 ? "lookR" : "lookL");
      moodRef.current = dx > 0 ? "lookR" : "lookL";
    } else {
      setMood("surprised");
      moodRef.current = "surprised";
    }
    // 身体朝拖动方向倾斜，松劲回正
    gsap.to(el, { rotation: Math.max(-16, Math.min(16, dx * 1.4)), duration: 0.12, ease: "power1.out", overwrite: "auto" });
  };

  const onPointerUp = () => {
    const d = drag.current;
    if (!d.on) return;
    d.on = false;
    const el = petRef.current;
    gsap.to(el, { scale: 1, duration: 0.18, ease: "back.out(1.6)" });
    if (d.moved < 8) {
      // 只点了一下 = 弹出技能菜单（选中技能施放 / 摸头 / 喂果）
      setMenuOpen((v) => !v);
      later(() => setMenuOpen(false), 6000);
      return;
    }
    fall();
    // 落定后重新排队随机动作
    later(() => {
      moodRef.current = "normal";
      setMood("normal");
    }, 900);
  };

  const petStyle: React.CSSProperties = isGround
    ? { position: "absolute", left: 0, top: 0, width: size, touchAction: "none", cursor: "grab" }
    : { width: "100%", cursor: "inherit" };

  const faceMood = FACE_OF[mood];

  return (
    <span
      ref={petRef}
      className={cn(
        `gh-pet ${isGround ? "is-ground" : "is-card"}`,
        Art && "is-bespoke",
        shiny && "is-shiny",
        burst && "is-burst",
        !Art && curStage === 3 && "is-ult-fx",
        mood === "lookL" && "m-peek-l",
        mood === "lookR" && "m-peek-r",
      )}
      style={petStyle}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <span className="gh-pet-evo" aria-hidden />
      <span className={cn("gh-pet-body", !Art && BITMAP_CLASS[mood])}>
        {Art ? (
          <Art mood={faceMood} shiny={shiny} season={isGround ? season : undefined} />
        ) : (
          <img className="bb-sprite-img" src={bitmapArt} alt={spirit.name} draggable={false} />
        )}
        {!Art && mood === "surprised" && (
          <span className="gh-pet-mark" aria-hidden>
            ❗
          </span>
        )}
        {!Art && mood === "doze" && (
          <span className="gh-pet-mark gh-pet-zzz" aria-hidden>
            💤
          </span>
        )}
        {!Art && mood === "dizzy" && (
          <span className="gh-pet-mark" aria-hidden>
            💫
          </span>
        )}
      </span>
      <span className="gh-pet-flash" aria-hidden />
      <span className="gh-pet-sparks" aria-hidden>
        <i /><i /><i /><i /><i /><i /><i /><i />
      </span>

      {/* 点选技能菜单：点击宠物弹出，选中即施放（贴右缘时翻到左侧） */}
      {isGround && menuOpen && (moves.length > 0 || canFeed) && (
        <span
          className={cn(
            "gh-pet-menu",
            bounds && pos.current.x + size + 170 > bounds.w && "is-flip",
          )}
          aria-hidden
        >
          {moves.map((mv, i) => (
            <button
              key={mv.name}
              type="button"
              tabIndex={-1}
              className={cn("gh-menu-item", i === 2 && "is-ult", cooling === i && "is-cd")}
              title={mv.desc}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                fireMove(i);
              }}
            >
              <b>{i === 2 ? "★" : `技${i + 1}`}</b>
              {mv.name}
            </button>
          ))}
          <button
            type="button"
            tabIndex={-1}
            className="gh-menu-item is-care"
            title="摸摸头，加亲密度"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen(false);
              poke();
            }}
          >
            <b>✋</b>
            摸摸头
          </button>
          {canFeed && (
            <button
              type="button"
              tabIndex={-1}
              className="gh-menu-item is-feed"
              title="喂一颗园果，加亲密度"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onFeed?.();
              }}
            >
              <b>🍎</b>
              喂园果
            </button>
          )}
        </span>
      )}

      {isGround && stageLabel && (
        <span className="gh-pet-stage" aria-hidden>
          <b>{burst ? "超进化" : stageLabel}</b>
          {growthPct !== undefined && stageKey < 2 && (
            <i>
              <em style={{ width: `${growthPct}%` }} />
            </i>
          )}
          {stageKey >= 2 && <i className="is-max">★</i>}
        </span>
      )}
      <span className={`gh-pet-bubble ${bubble ? "is-on" : ""}`} aria-live="polite">
        {line || "…"}
      </span>
    </span>
  );
}

function rnd(a: number, b: number) {
  return a + Math.random() * (b - a);
}
