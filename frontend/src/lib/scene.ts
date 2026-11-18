import { useEffect, useState } from "react";

/** 一天中的场景相位（按访客本地时钟自动推断） */
export type ScenePhase = "dawn" | "day" | "dusk" | "night";

const PHASES: ScenePhase[] = ["dawn", "day", "dusk", "night"];

export const PHASE_META: Record<ScenePhase, { label: string; hint: string }> = {
  dawn: { label: "清晨", hint: "朝霞与晨雾" },
  day: { label: "白天", hint: "日光正好" },
  dusk: { label: "黄昏", hint: "低日与暖风" },
  night: { label: "夜晚", hint: "月星与萤火" },
};

export function phaseByHour(d = new Date()): ScenePhase {
  const h = d.getHours();
  if (h >= 5 && h < 8) return "dawn";
  if (h >= 8 && h < 16) return "day";
  if (h >= 16 && h < 19) return "dusk";
  return "night";
}

/**
 * 当前场景相位；每 30 秒重算一次（跨过时段边界自动换景）。
 * URL 带 ?phase=dawn|day|dusk|night 时优先使用（演示/验收用）。
 */
export function useScenePhase(): ScenePhase {
  const [phase, setPhase] = useState<ScenePhase>(() => readOverride() ?? phaseByHour());

  useEffect(() => {
    const t = window.setInterval(() => {
      setPhase(readOverride() ?? phaseByHour());
    }, 30_000);
    return () => window.clearInterval(t);
  }, []);

  return phase;
}

function readOverride(): ScenePhase | null {
  const p = new URLSearchParams(window.location.search).get("phase");
  return PHASES.includes(p as ScenePhase) ? (p as ScenePhase) : null;
}

/** 把相位 class 挂到 <html> 上：全站天色（背景光罩等）跟随一天中的时间 */
export function applyPhaseClass(phase: ScenePhase) {
  const root = document.documentElement;
  for (const p of PHASES) {
    root.classList.toggle(`phase-${p}`, p === phase);
  }
}
