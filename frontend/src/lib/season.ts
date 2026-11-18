import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Season = "spring" | "summer" | "autumn" | "winter";

export const SEASONS: Array<{ key: Season; label: string; hint: string }> = [
  { key: "spring", label: "春", hint: "万物生" },
  { key: "summer", label: "夏", hint: "草木盛" },
  { key: "autumn", label: "秋", hint: "果实沉" },
  { key: "winter", label: "冬", hint: "藏生机" },
];

/** 按月份推算当下季节（3-5 春 / 6-8 夏 / 9-11 秋 / 12-2 冬） */
export function seasonByMonth(d = new Date()): Season {
  const m = d.getMonth() + 1;
  if (m >= 3 && m <= 5) return "spring";
  if (m >= 6 && m <= 8) return "summer";
  if (m >= 9 && m <= 11) return "autumn";
  return "winter";
}

/** URL 带 ?season= 时优先使用（演示/验收用，不算手动选择、不持久化） */
function seasonOverride(): Season | null {
  const s = new URLSearchParams(window.location.search).get("season");
  return SEASONS.some(({ key }) => key === s) ? (s as Season) : null;
}

interface SeasonState {
  season: Season;
  /** 用户是否手动选过：没选过就跟随真实月份 */
  manual: boolean;
  setSeason: (s: Season) => void;
}

export const useSeason = create<SeasonState>()(
  persist(
    (set) => ({
      season: seasonOverride() ?? seasonByMonth(),
      manual: false,
      setSeason: (season) => set({ season, manual: true }),
    }),
    {
      name: "greenhouse-season",
      // 未手动选择时，每次到访都按真实月份刷新；URL 覆盖优先
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const o = seasonOverride();
        if (o) state.season = o;
        else if (!state.manual) state.season = seasonByMonth();
      },
    },
  ),
);

/** 把季节 class 挂到 <html> 上（CSS 变量换装），供布局层调用 */
export function applySeasonClass(season: Season) {
  const root = document.documentElement;
  for (const { key } of SEASONS) {
    root.classList.toggle(`season-${key}`, key === season);
  }
}
