import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

import { gsap } from "@/lib/gsap";
import { playGreet, playMoveFx } from "@/lib/blindbag/actions";
import { animatedUrl, artworkUrl, customArt, playCry } from "@/lib/blindbag/art";
import { burstOf } from "@/lib/blindbag/evolution";
import { MOVE_CAT_META, TYPES, type Pokemon, type PokemonMove } from "@/lib/blindbag/types";
import type { Digimon } from "@/lib/blindbag/digimon";
import { cn } from "@/lib/utils";

/**
 * 活体动态宝可梦：
 * - ground 模式：使用 Showdown 原生动态精灵动画（自动降级为高清立绘），会自主漫步、转向、蹦跳、打盹、说台词、放原版招式
 * - card 模式：使用高清官方立绘，轻盈悬浮
 * - 点击弹出 4 个原版招式菜单（含 18 属性色标 + 物理/特殊/变化图标 + 威力）+ 摸头 + 喂果 + 进化按钮
 */

type MoodName = "normal" | "blink" | "surprised" | "squint" | "happy" | "lookL" | "lookR" | "dizzy" | "doze";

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
    energy: 0.38 + r(0) * 0.55,
    chatty: 0.22 + r(8) * 0.5,
    sleepy: 0.12 + r(16) * 0.4,
  };
}

export interface InteractiveSpiritProps {
  spirit?: Pokemon;
  digimon?: Digimon;
  /** 性格种子 */
  seed: string;
  mode: "card" | "ground";
  size?: number;
  /** 异色闪光 */
  shiny?: boolean;
  /** ground 模式：放风场地的尺寸（px） */
  bounds?: { w: number; h: number } | null;
  x0?: number;
  /** 2D 牧场纵深位置比例（0.45=后景 ~ 0.92=前景）；缺省贴底 */
  yRatio?: number;
  spawnDelay?: number;
  /** 牧场切磋指令：收到后自动走到 targetX、面向 dir 并释放原版招式 */
  sparOrder?: { tick: number; dir: -1 | 1; targetX: number } | null;
  /** 牧场抛树果指令：收到后奔向树果位置吃掉 */
  berryOrder?: { tick: number; x: number; y: number } | null;
  /** 当前进化形态编号（变化时自动播放进化仪式） */
  evoKey?: number;
  /** 脚下状态标签（如宝可梦名/阶段） */
  stageLabel?: string;
  /** 距下一段进化的进度 0-100 */
  growthPct?: number;
  /** 是否可进化（亮出金色进化按钮） */
  canEvolve?: boolean;
  /** 是否已达最终形态 */
  isFinal?: boolean;
  /** 亲密度版本号 */
  careVersion?: number;
  feedSignal?: number;
  canFeed?: boolean;
  bondTick?: number;
  bondDir?: -1 | 1;
  onPoke?: () => void;
  onFeed?: () => void;
  onEvolveClick?: () => void;
}

export function InteractiveSpirit({
  spirit,
  digimon,
  seed,
  mode,
  size = 92,
  shiny = false,
  bounds = null,
  x0,
  yRatio,
  spawnDelay = 0,
  sparOrder = null,
  berryOrder = null,
  evoKey,
  stageLabel,
  growthPct,
  canEvolve = false,
  isFinal = false,
  careVersion = 0,
  feedSignal = 0,
  canFeed = false,
  bondTick = 0,
  bondDir = 1,
  onPoke,
  onFeed,
  onEvolveClick,
}: InteractiveSpiritProps) {
  const petRef = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const [mood, setMood] = useState<MoodName>("normal");
  const [facing, setFacing] = useState<1 | -1>(1); // 1=朝左(Showdown默认), -1=水平翻转朝右
  const [line, setLine] = useState("");
  const [bubble, setBubble] = useState(false);
  const [burst, setBurst] = useState(false);
  const [cooling, setCooling] = useState(-1);
  const [menuOpen, setMenuOpen] = useState(false);

  const timers = useRef<number[]>([]);
  const pos = useRef({ x: 0, y: 0 });
  const drag = useRef({ on: false, moved: 0, px: 0, py: 0 });
  const moodRef = useRef<MoodName>("normal");
  const spawned = useRef(false);
  const lastMoveAt = useRef(0);
  const lastAutoCast = useRef(0);
  const personality = useMemo(() => personalityOf(seed), [seed]);

  const isGround = mode === "ground";
  const actorId = digimon ? digimon.id : spirit!.id;
  const actorName = digimon ? digimon.name : spirit!.name;
  const actorDexId = digimon ? 0 : spirit!.dexId;
  const actorRoot = digimon ? digimon.id : String(spirit!.root);
  const actorSay = digimon ? digimon.say : spirit!.say;
  const moves: PokemonMove[] = digimon ? digimon.moves : spirit!.moves;

  // 双轨立绘：数码宝贝用官方高清图；宝可梦 ground 模式优先 Showdown 动态 GIF，失败自动回退高清立绘
  const primarySrc = useMemo(
    () =>
      digimon
        ? digimon.imgUrl
        : (customArt(actorId) ?? (isGround ? animatedUrl(actorDexId, shiny) : artworkUrl(actorDexId, shiny))),
    [digimon, actorId, actorDexId, isGround, shiny],
  );
  const fallbackSrc = useMemo(() => (digimon ? digimon.imgUrl : artworkUrl(actorDexId, shiny)), [digimon, actorDexId, shiny]);
  const plainFallback = useMemo(() => (digimon ? digimon.imgUrl : artworkUrl(actorDexId, false)), [digimon, actorDexId]);
  const [imgSrc, setImgSrc] = useState(primarySrc);
  useEffect(() => {
    setImgSrc(primarySrc);
  }, [primarySrc]);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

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

  const speak = (text?: string) => {
    const lines = actorSay;
    setLine(text ?? lines[Math.floor(Math.random() * lines.length)]);
    setBubble(true);
    later(() => setBubble(false), 2100);
  };

  const poke = () => {
    if (!digimon && actorDexId > 0) playCry(actorDexId);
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

  /* ---------- 施放原版宝可梦招式 ---------- */
  const fireMove = (index: number, fromUser = true) => {
    const mv = moves[index];
    if (!mv) return;
    const now = Date.now();
    const cd = mv.power >= 90 ? 3200 : 1200;
    if (now - lastMoveAt.current < cd) return;
    lastMoveAt.current = now;
    setCooling(index);
    later(() => setCooling(-1), 420);

    const el = petRef.current;
    if (!el) return;
    speak(mv.power >= 90 ? `看招——${mv.name}！！` : `${mv.name}！`);
    showMood(mv.cat === "status" ? "happy" : "surprised", 1000);
    // facing === 1 表示 Showdown 默认朝左(-1)；facing === -1 表示水平翻转后朝右(1)
    playMoveFx(el, mv, floorY(), facing === -1 ? 1 : -1);
    if (fromUser) onPoke?.();
  };

  /* ---------- 地板 / 边界（支持 2D 纵深牧场） ---------- */
  const depthRatio = yRatio ?? 0.88;
  const floorY = () => (bounds ? Math.max(24, bounds.h * depthRatio - size * 0.82) : 0);
  const clampX = (x: number) => (bounds ? Math.min(bounds.w - size * 0.72, Math.max(8, x)) : x);
  const clampY = (y: number) => (bounds ? Math.min(floorY(), Math.max(-size * 1.1, y)) : y);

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
      .to(el, { scaleY: 0.72, scaleX: 1.24, duration: 0.09, ease: "power1.out" })
      .to(el, { scaleY: 1, scaleX: 1, duration: 0.2, ease: "elastic.out(1, 0.4)" })
      .add(() => {
        pos.current.y = floorY();
        showMood(high ? "dizzy" : "happy", high ? 800 : 600);
      });
  };

  /* ---------- 出生落地 ---------- */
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
        .to(el, { y: (pos.current.y = floorY() - rnd(70, 120)), duration: 0.28, ease: "power1.out" })
        .to(el, { y: (pos.current.y = floorY()), duration: 0.4, ease: "bounce.out" })
        .to(el, { scaleY: 0.78, scaleX: 1.18, duration: 0.08, ease: "power1.out" })
        .to(el, { scaleY: 1, scaleX: 1, duration: 0.18, ease: "elastic.out(1, 0.4)" })
        .add(() => showMood("happy", 700));
    }, spawnDelay);
    timers.current.push(t);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGround, bounds?.w, bounds?.h, x0]);

  useEffect(() => {
    if (!isGround || !bounds || !spawned.current) return;
    const el = petRef.current;
    if (!el) return;
    pos.current.x = clampX(pos.current.x);
    pos.current.y = Math.min(floorY(), pos.current.y);
    gsap.to(el, { x: pos.current.x, y: pos.current.y, duration: 0.3, ease: "power2.out" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bounds?.w, bounds?.h]);

  /* ---------- 自主漫步、蹦跳、打盹、自动放招 ---------- */
  useEffect(() => {
    let alive = true;
    const el = petRef.current;

    const doStroll = () => {
      if (!el || !isGround || !bounds || reduced || drag.current.on) return;
      const step = rnd(45, 120) * (Math.random() < 0.5 ? -1 : 1);
      const nextX = clampX(pos.current.x + step);
      const dx = nextX - pos.current.x;
      if (Math.abs(dx) < 12) return;
      // Showdown 精灵默认朝左，向右走时水平翻转
      setFacing(dx > 0 ? -1 : 1);
      pos.current.x = nextX;
      const dur = Math.min(1.9, Math.max(0.7, Math.abs(dx) / 68));
      gsap.to(el, { x: nextX, duration: dur, ease: "sine.inOut" });
    };

    const doHop = () => {
      if (!el || reduced) return;
      setMood("happy");
      moodRef.current = "happy";
      gsap
        .timeline()
        .to(el, { y: (pos.current.y -= 24), duration: 0.16, ease: "power1.out" })
        .to(el, { y: (pos.current.y = floorY()), duration: 0.22, ease: "bounce.out" })
        .add(() => {
          moodRef.current = "normal";
          setMood("normal");
        });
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

    const doCast = () => {
      if (!isGround || Date.now() - lastAutoCast.current < 8500 || moves.length === 0) return;
      lastAutoCast.current = Date.now();
      fireMove(Math.floor(Math.random() * moves.length), false);
    };

    const schedule = () => {
      if (!alive) return;
      const wait = rnd(2000, 4800) / Math.max(0.5, personality.energy);
      timers.current.push(
        window.setTimeout(() => {
          if (!alive || drag.current.on) {
            schedule();
            return;
          }
          const pool: Array<[number, () => void]> = [
            [isGround ? personality.energy * 1.6 : 0, doStroll],
            [personality.energy * 1.0, doHop],
            [personality.chatty, doTalk],
            [personality.sleepy * 0.9, doDoze],
            [isGround ? personality.energy * 0.9 : 0, doCast],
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

    if (mode === "card") {
      return () => {
        alive = false;
        clearTimers();
        if (el) gsap.killTweensOf(el);
      };
    }

    timers.current.push(window.setTimeout(schedule, rnd(1200, 2400)));
    return () => {
      alive = false;
      clearTimers();
      if (el) gsap.killTweensOf(el);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, bounds?.w, actorId, personality.energy, personality.chatty, personality.sleepy, reduced]);

  /* ---------- 进化仪式（evoKey 变化即播放经典白光频闪进化！） ---------- */
  const prevEvo = useRef(evoKey ?? actorDexId);
  useEffect(() => {
    const cur = evoKey ?? actorDexId;
    const prev = prevEvo.current;
    prevEvo.current = cur;
    if (cur === prev || !isGround || reduced) return;
    const el = petRef.current;
    if (!el) return;
    speak(`进化成了 ${actorName}！！`);
    showMood("happy", 1800);

    const body = el.querySelector<HTMLElement>(".gh-pet-body");
    const ring = el.querySelector(".gh-pet-evo");
    const tl = gsap.timeline();
    if (body) {
      tl.fromTo(
        body,
        { filter: "brightness(3) saturate(0)" },
        { filter: "brightness(1) saturate(1)", duration: 0.72, ease: "steps(5)" },
        0,
      ).set(body, { clearProps: "filter" }, 0.74);
    }
    if (ring) {
      tl.fromTo(ring, { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1.25, duration: 0.32, ease: "power2.out" }, 0.05)
        .to(ring, { opacity: 0, scale: 1.65, duration: 0.52, ease: "power1.out" }, ">-0.05");
    }
    tl.to(el, { scale: 1.38, duration: 0.26, ease: "power2.out" }, 0.32)
      .to(el, { scale: 1, duration: 0.55, ease: "elastic.out(1, 0.35)" }, ">");

    const flash = el.querySelector(".gh-pet-flash");
    if (flash) gsap.fromTo(flash, { opacity: 0.95 }, { opacity: 0, duration: 0.75, ease: "power1.out" });

    const dots = el.querySelectorAll<HTMLElement>(".gh-pet-sparks i");
    dots.forEach((dot, i) => {
      const ang = (i / dots.length) * Math.PI * 2 + rnd(-0.35, 0.35);
      const dist = rnd(48, 84);
      gsap.fromTo(
        dot,
        { x: 0, y: 0, opacity: 1, scale: 0.5 },
        {
          x: Math.cos(ang) * dist,
          y: Math.sin(ang) * dist - 14,
          opacity: 0,
          scale: 1.25,
          rotation: rnd(-160, 160),
          duration: 0.92,
          ease: "power2.out",
          delay: 0.4,
        },
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evoKey, actorDexId]);

  /* ---------- 亲密度爆发 ---------- */
  useEffect(() => {
    if (!isGround) return;
    const next = burstOf(actorRoot, isFinal);
    setBurst(next);
  }, [isGround, actorRoot, isFinal, careVersion]);

  /* ---------- 羁绊问候 ---------- */
  const prevBond = useRef(bondTick);
  useEffect(() => {
    if (bondTick <= prevBond.current) return;
    prevBond.current = bondTick;
    if (!isGround) return;
    playGreet(petRef.current ?? document.body, bondDir);
    showMood("happy", 1000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bondTick]);

  /* ---------- 牧场双宠切磋对招 ---------- */
  const prevSpar = useRef(0);
  useEffect(() => {
    if (!sparOrder || sparOrder.tick <= prevSpar.current || !isGround || !bounds) return;
    prevSpar.current = sparOrder.tick;
    const el = petRef.current;
    if (!el) return;
    const tx = clampX(sparOrder.targetX);
    pos.current.x = tx;
    // facing: 1=朝左, -1=朝右；sparOrder.dir: -1=朝左发射, 1=朝右发射
    setFacing(sparOrder.dir === 1 ? -1 : 1);
    gsap.to(el, {
      x: tx,
      y: floorY(),
      duration: 0.55,
      ease: "power2.inOut",
      onComplete: () => {
        if (moves.length > 0) {
          const mv = moves[Math.floor(Math.random() * Math.min(3, moves.length))];
          speak(`接招——${mv.name}！`);
          playMoveFx(el, mv, floorY(), sparOrder.dir);
        }
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sparOrder?.tick]);

  /* ---------- 牧场抛树果：主动跑去吃掉 ---------- */
  const prevBerry = useRef(0);
  useEffect(() => {
    if (!berryOrder || berryOrder.tick <= prevBerry.current || !isGround || !bounds) return;
    prevBerry.current = berryOrder.tick;
    const el = petRef.current;
    if (!el) return;
    const tx = clampX(berryOrder.x - size * 0.45);
    const dx = tx - pos.current.x;
    setFacing(dx > 0 ? -1 : 1);
    pos.current.x = tx;
    gsap.to(el, {
      x: tx,
      duration: Math.min(1.1, Math.max(0.45, Math.abs(dx) / 180)),
      ease: "power2.out",
      onComplete: () => {
        speak("树果真甜——！❤️");
        showMood("happy", 1300);
        playGreet(el, dx > 0 ? 1 : -1);
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [berryOrder?.tick]);

  /* ---------- 吃果反应 ---------- */
  const prevFeed = useRef(feedSignal);
  useEffect(() => {
    if (feedSignal <= prevFeed.current) return;
    prevFeed.current = feedSignal;
    if (!isGround) return;
    speak("树果真好吃——！");
    showMood("happy", 1100);
    playGreet(petRef.current ?? document.body, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedSignal]);

  /* ---------- 拖拽 ---------- */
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
      gsap.killTweensOf(el, "x,y,rotation,scaleX,scaleY");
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

    const speed = Math.abs(dx) + Math.abs(dy);
    if (speed > 26) {
      setMood("squint");
      moodRef.current = "squint";
    } else if (speed > 6) {
      setFacing(dx > 0 ? -1 : 1);
      setMood(dx > 0 ? "lookR" : "lookL");
      moodRef.current = dx > 0 ? "lookR" : "lookL";
    }
    gsap.to(el, { rotation: Math.max(-16, Math.min(16, dx * 1.4)), duration: 0.12, ease: "power1.out", overwrite: "auto" });
  };

  const onPointerUp = () => {
    const d = drag.current;
    if (!d.on) return;
    d.on = false;
    const el = petRef.current;
    gsap.to(el, { scale: 1, duration: 0.18, ease: "back.out(1.6)" });
    if (d.moved < 8) {
      setMenuOpen((v) => !v);
      later(() => setMenuOpen(false), 7500);
      return;
    }
    fall();
    later(() => {
      moodRef.current = "normal";
      setMood("normal");
    }, 900);
  };

  const depthScale = yRatio ? Number((0.84 + ((yRatio - 0.48) / 0.44) * 0.22).toFixed(2)) : 1;
  const petStyle: React.CSSProperties = isGround
    ? {
        position: "absolute",
        left: 0,
        top: 0,
        width: Math.round(size * depthScale),
        zIndex: Math.round(depthRatio * 20),
        touchAction: "none",
        cursor: "grab",
      }
    : { width: "100%", cursor: "inherit" };

  return (
    <span
      ref={petRef}
      className={cn(
        `gh-pet ${isGround ? "is-ground" : "is-card"}`,
        digimon && !digimon.has3d && "is-dm-2d",
        shiny && "is-shiny",
        burst && "is-burst",
        canEvolve && "is-evo-ready",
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
      <span className={cn("gh-pet-body", BITMAP_CLASS[mood], digimon && isGround && "dm-alive-body")}>
        <img
          className={cn(
            "bb-sprite-img",
            isGround && "is-animated",
            digimon && (digimon.has3d ? "dm-3d-img" : "dm-blend"),
          )}
          style={isGround && facing === -1 ? { transform: "scaleX(-1)" } : undefined}
          src={imgSrc}
          alt={actorName}
          draggable={false}
          onError={() => {
            if (imgSrc !== fallbackSrc) setImgSrc(fallbackSrc);
            else if (imgSrc !== plainFallback) setImgSrc(plainFallback);
          }}
        />
        {mood === "surprised" && <span className="gh-pet-mark" aria-hidden>❗</span>}
        {mood === "doze" && <span className="gh-pet-mark gh-pet-zzz" aria-hidden>💤</span>}
        {mood === "dizzy" && <span className="gh-pet-mark" aria-hidden>💫</span>}
      </span>
      <span className="gh-pet-flash" aria-hidden />
      <span className="gh-pet-sparks" aria-hidden>
        <i /><i /><i /><i /><i /><i /><i /><i />
      </span>

      {/* 可进化提示按钮（直达进化选择弹窗） */}
      {isGround && canEvolve && onEvolveClick && (
        <button
          type="button"
          className="gh-evo-badge"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onEvolveClick();
          }}
        >
          ✦ 可进化
        </button>
      )}

      {/* 原版 4 招式 + 互动菜单 */}
      {isGround && menuOpen && (
        <span
          className={cn(
            "gh-pet-menu",
            bounds && pos.current.x + size + 190 > bounds.w && "is-flip",
          )}
          aria-hidden
        >
          {moves.map((mv, i) => {
            const tMeta = TYPES[mv.type];
            const cMeta = MOVE_CAT_META[mv.cat];
            return (
              <button
                key={mv.id}
                type="button"
                tabIndex={-1}
                className={cn("gh-menu-item", mv.power >= 90 && "is-ult", cooling === i && "is-cd")}
                title={`${tMeta.cn} · ${cMeta.cn}${mv.power ? ` · 威力 ${mv.power}` : ""}\n${mv.desc}`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(false);
                  fireMove(i);
                }}
              >
                <span className="gh-mv-dot" style={{ background: tMeta.color }} />
                <span>{mv.name}</span>
                <small className="gh-mv-meta">{mv.power ? mv.power : cMeta.cn}</small>
              </button>
            );
          })}
          {canEvolve && onEvolveClick && (
            <button
              type="button"
              tabIndex={-1}
              className="gh-menu-item is-evo"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onEvolveClick();
              }}
            >
              <b>✦</b>
              立即进化
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            className="gh-menu-item is-care"
            title="摸摸头，增加亲密度"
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
              title="喂一颗树果，增加亲密度"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onFeed?.();
              }}
            >
              <b>🍎</b>
              喂树果
            </button>
          )}
        </span>
      )}

      {isGround && stageLabel && (
        <span className="gh-pet-stage" aria-hidden>
          <b>{burst ? `${stageLabel} ★` : stageLabel}</b>
          {growthPct !== undefined && !isFinal && (
            <i>
              <em style={{ width: `${growthPct}%` }} />
            </i>
          )}
          {isFinal && <i className="is-max">★</i>}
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
