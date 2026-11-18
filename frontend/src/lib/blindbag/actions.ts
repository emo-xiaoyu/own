import { gsap } from "@/lib/gsap";

/**
 * 宠物动作库（GSAP 只管「动」）。
 *
 * root = InteractiveSpirit 的外层 span（拖拽坐标系），
 * 部件按 .pt-* 契约在 root 内 querySelector。
 * 动作期间会临时挂 .is-acting，动作完成移除。
 */

export type FxColor = "grass" | "water" | "fire" | "wind" | "earth" | "ice" | "thunder" | "light" | "dark" | "super" | "time" | "dream" | "life" | "machine" | "generic";

const FX_MAIN: Record<FxColor, string> = {
  grass: "#6fcf4b",
  water: "#4fb8f5",
  fire: "#ff8a3b",
  wind: "#4fd6bd",
  earth: "#c9a468",
  ice: "#7fd4f0",
  thunder: "#ffd93d",
  light: "#ffd93d",
  dark: "#9b6bff",
  super: "#ff8fb4",
  time: "#d4a94e",
  dream: "#c2a1ff",
  life: "#5fe0a4",
  machine: "#8fb0cc",
  generic: "#ffd93d",
};

export function fxColorOf(fx: string): FxColor {
  return (fx in FX_MAIN ? fx : "generic") as FxColor;
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 在宠物容器内生成一圈粒子（.gh-fx-dot），按方向飞散消失 */
function burstDots(root: HTMLElement, color: string, count = 8, power = 46) {
  const holder = root.querySelector(".gh-pet-body") ?? root;
  for (let i = 0; i < count; i++) {
    const dot = document.createElement("span");
    dot.className = "gh-fx-dot";
    dot.style.background = color;
    holder.appendChild(dot);
    const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const dist = power * (0.6 + Math.random() * 0.8);
    gsap.fromTo(
      dot,
      { xPercent: -50, yPercent: -50, x: 0, y: 0, opacity: 1, scale: 0.5 + Math.random() * 0.6 },
      {
        x: Math.cos(ang) * dist,
        y: Math.sin(ang) * dist - power * 0.35,
        opacity: 0,
        scale: 0.2,
        rotation: Math.random() * 180,
        duration: 0.55 + Math.random() * 0.3,
        ease: "power2.out",
        onComplete: () => dot.remove(),
      },
    );
  }
}

/* ---------- 常驻：呼吸 + 尾巴摆动 ---------- */

/** 开启呼吸/摆尾循环，返回停止函数（组件卸载时调用） */
export function startIdleLife(root: HTMLElement): () => void {
  if (reduced()) return () => {};
  const body = root.querySelector<HTMLElement>(".pt-body");
  const tail = root.querySelector<HTMLElement>(".pt-tail");
  const head = root.querySelector<HTMLElement>(".pt-head");
  const tweens: Array<gsap.core.Tween> = [];
  if (body) {
    tweens.push(
      gsap.to(body, { scaleY: 0.975, duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: -1, transformOrigin: "50% 100%" }),
    );
  }
  if (tail) {
    tweens.push(
      gsap.to(tail, { rotation: 9, duration: 0.9, ease: "sine.inOut", yoyo: true, repeat: -1 }),
    );
  }
  if (head) {
    tweens.push(
      gsap.to(head, { rotation: 1.6, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1 }),
    );
  }
  return () => tweens.forEach((t) => t.kill());
}

/* ---------- 战斗向演出 ---------- */

/** 攻击：前扑 + 属性粒子 */
export function playAttack(root: HTMLElement, fx: FxColor, onDone?: () => void) {
  if (reduced()) {
    onDone?.();
    return;
  }
  gsap
    .timeline({ onComplete: () => onDone?.() })
    .to(root, { x: "+=14", duration: 0.14, ease: "power3.in" })
    .to(root, { x: "-=7", duration: 0.1, ease: "power1.out" })
    .to(root, { x: "-=7", duration: 0.22, ease: "elastic.out(1, 0.55)" });
  window.setTimeout(() => burstDots(root, FX_MAIN[fx], 7, 40), 120);
}

/** 受击：红闪 + 击退摇晃 */
export function playHurt(root: HTMLElement) {
  if (reduced()) return;
  const body = root.querySelector<HTMLElement>(".gh-pet-body");
  gsap
    .timeline()
    .fromTo(body, { filter: "brightness(1.6) sepia(0.9) hue-rotate(-40deg) saturate(2)" }, { filter: "none", duration: 0.42, ease: "power1.out" })
    .fromTo(root, { x: 0 }, { x: 10, duration: 0.08, ease: "power2.out" }, 0)
    .to(root, { x: 0, duration: 0.5, ease: "elastic.out(1, 0.35)" }, 0.1)
    .fromTo(root, { rotation: -6 }, { rotation: 0, duration: 0.45, ease: "elastic.out(1, 0.4)" }, 0.12);
}

/** 欢呼：连跳 + 星屑 */
export function playCheer(root: HTMLElement, baseY: number) {
  if (reduced()) return;
  gsap
    .timeline()
    .to(root, { y: baseY - 22, duration: 0.16, ease: "power1.out" })
    .to(root, { y: baseY, duration: 0.2, ease: "bounce.out" })
    .to(root, { y: baseY - 16, duration: 0.14, ease: "power1.out" })
    .to(root, { y: baseY, duration: 0.18, ease: "bounce.out" });
  window.setTimeout(() => burstDots(root, "#ffd66e", 9, 52), 260);
}

/** 大招：蓄力发光 → 屏幕微调色 → 大粒子 → 招式名牌（.gh-move-plate 由调用方展示台词/名字） */
export function playUltimate(root: HTMLElement, fx: FxColor, moveName: string, baseY: number, onDone?: () => void) {
  const body = root.querySelector<HTMLElement>(".gh-pet-body");
  if (reduced()) {
    showMovePlate(root, moveName, fx);
    onDone?.();
    return;
  }
  // 全屏微调色：body 挂短暂 tint 类（CSS 动画自己消散）
  document.body.classList.remove("gh-ult-tint-grass", "gh-ult-tint-water", "gh-ult-tint-fire", "gh-ult-tint-generic");
  void document.body.offsetWidth; // 重置动画
  document.body.classList.add(`gh-ult-tint-${fx}`);

  const tl = gsap.timeline({ onComplete: () => onDone?.() });
  // 蓄力：蹲一下再拔起，周身发光
  tl.to(root, { scaleY: 0.9, scaleX: 1.08, duration: 0.22, ease: "power2.in", transformOrigin: "50% 100%" })
    .to(root, { scaleY: 1.14, scaleX: 0.96, duration: 0.16, ease: "power2.out" })
    .to(root, { y: baseY - 30, scaleY: 1.22, scaleX: 1.04, duration: 0.2, ease: "power2.out" }, ">-0.02")
    .fromTo(
      body,
      { filter: "brightness(1) drop-shadow(0 0 0px rgba(255,214,110,0))" },
      { filter: "brightness(1.5) drop-shadow(0 0 18px rgba(255,214,110,0.95))", duration: 0.3 },
      "<",
    )
    .to(root, { y: baseY, scaleY: 1, scaleX: 1, duration: 0.34, ease: "bounce.out" })
    .to(body, { filter: "brightness(1) drop-shadow(0 3px 5px rgba(0,0,0,0.14))", duration: 0.55, ease: "power1.out" }, "<")
    .add(() => {
      // 大粒子环爆
      burstDots(root, FX_MAIN[fx], 14, 84);
      window.setTimeout(() => burstDots(root, "#ffe89a", 10, 64), 160);
      showMovePlate(root, moveName, fx);
    }, "<0.12");
}

/** 招式名牌：宠物头顶弹出名字，1.6s 后收走 */
export function showMovePlate(root: HTMLElement, text: string, fx: FxColor) {
  root.querySelectorAll(".gh-move-plate").forEach((el) => el.remove());
  const plate = document.createElement("span");
  plate.className = `gh-move-plate is-${fx}`;
  plate.textContent = text;
  root.appendChild(plate);
  gsap.fromTo(
    plate,
    { yPercent: 30, opacity: 0, scale: 0.6 },
    { yPercent: 0, opacity: 1, scale: 1, duration: 0.3, ease: "back.out(1.8)" },
  );
  gsap.to(plate, { opacity: 0, yPercent: -22, duration: 0.34, ease: "power1.in", delay: 1.45, onComplete: () => plate.remove() });
}

/* ---------- 社交向 ---------- */

/** 羁绊问候：看向同伴 + 冒爱心 */
export function playGreet(root: HTMLElement, dir: -1 | 1, partnerName: string) {
  if (reduced()) return;
  const body = root.querySelector<HTMLElement>(".gh-pet-body");
  gsap
    .timeline()
    .to(root, { rotation: dir * 5, duration: 0.2, ease: "sine.inOut" })
    .to(root, { rotation: dir * -3, duration: 0.24, ease: "sine.inOut" })
    .to(root, { rotation: 0, duration: 0.2, ease: "sine.inOut" });
  if (body) {
    gsap.fromTo(body, { filter: "brightness(1.25)" }, { filter: "none", duration: 0.7, ease: "power1.out" });
  }
  window.setTimeout(() => {
    const heart = document.createElement("span");
    heart.className = "gh-fx-heart";
    heart.textContent = "♥";
    (root.querySelector(".gh-pet-body") ?? root).appendChild(heart);
    gsap.fromTo(
      heart,
      { yPercent: 0, opacity: 0, scale: 0.4 },
      {
        yPercent: -220,
        opacity: 1,
        scale: 1.25,
        duration: 0.9,
        ease: "power1.out",
        onComplete: () => {
          gsap.to(heart, { opacity: 0, duration: 0.25, onComplete: () => heart.remove() });
        },
      },
    );
  }, 240);
  void partnerName;
}
