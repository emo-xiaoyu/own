import { api } from "./api";

/**
 * 话园数据层：一句话种下 → 3 天成熟 → 收获进果篮。
 * 匿名访客身份走 X-Client-Key（localStorage），与盲袋一致。
 */

export type GardenStage = "sprout" | "grow" | "bloom" | "ready";

export interface GardenPlant {
  id: number;
  species: string | null; // 成熟才揭晓
  message: string | null; // 成熟才揭晓
  author: string;
  stage: GardenStage;
  hours_left: number;
  planted_at: string;
}

export interface GardenState {
  capacity: number;
  plants: GardenPlant[];
}

export interface BasketItem {
  id: number;
  species: string;
  message: string;
  author: string;
  harvested_at: string;
}

export interface BasketState {
  total: number;
  items: BasketItem[];
}

const CLIENT_KEY_LS = "gh-garden-client";

/** 访客匿名标识：种下/限流用，localStorage 持久 */
export function gardenClientKey(): string {
  try {
    let k = localStorage.getItem(CLIENT_KEY_LS);
    if (!k) {
      k = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `gh_${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(CLIENT_KEY_LS, k);
    }
    return k;
  } catch {
    return "gh_anonymous";
  }
}

export const fetchGarden = async (): Promise<GardenState> => (await api.get<GardenState>("/garden/plants")).data;

export const fetchBasket = async (): Promise<BasketState> => (await api.get<BasketState>("/garden/basket")).data;

export const plantSeed = async (payload: { message: string; author: string }): Promise<GardenPlant> =>
  (
    await api.post<GardenPlant>("/garden/plant", payload, {
      headers: { "X-Client-Key": gardenClientKey() },
    })
  ).data;

export const harvestPlant = async (id: number): Promise<BasketItem> =>
  (
    await api.post<BasketItem>(`/garden/plants/${id}/harvest`, null, {
      headers: { "X-Client-Key": gardenClientKey() },
    })
  ).data;

export const uprootPlant = async (id: number): Promise<void> =>
  api.delete(`/garden/plants/${id}`, { headers: { "X-Client-Key": gardenClientKey() } });

/** 相对时间：果篮/田格的轻量展示 */
export function relTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "刚刚";
  if (mins < 60) return `${mins} 分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
