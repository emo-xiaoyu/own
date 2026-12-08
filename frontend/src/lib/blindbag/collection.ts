import type { Spirit } from "./types";

/**
 * 宠物收藏体系数据层：果实经济 / 每日打卡 / 队伍与花园放养的持久化。
 *
 * 全部走 localStorage（站点无账号体系，与亲密度同一套匿名约定）；
 * 拥有哪几只宠物以服务端 /blindbox/mine 的抽卡记录为准，本地镜像兜底。
 */

/* ================= 果实经济 ================= */

const FRUITS_KEY = "greenhouse-fruits";

export function getFruits(): number {
  try {
    return Number(localStorage.getItem(FRUITS_KEY) ?? 0) || 0;
  } catch {
    return 0;
  }
}

function writeFruits(n: number) {
  try {
    localStorage.setItem(FRUITS_KEY, String(Math.max(0, n)));
  } catch {
    /* 忽略 */
  }
}

export function addFruits(n: number) {
  writeFruits(getFruits() + n);
}

/** 消耗果实；不够时返回 false */
export function spendFruit(n = 1): boolean {
  const have = getFruits();
  if (have < n) return false;
  writeFruits(have - n);
  return true;
}

/** 果实到账飘字（挂 body 上，2s 自毁） */
export function fruitToast(text: string) {
  const el = document.createElement("span");
  el.className = "gh-fruit-toast";
  el.textContent = text;
  document.body.appendChild(el);
  window.setTimeout(() => el.classList.add("is-out"), 1600);
  window.setTimeout(() => el.remove(), 2100);
}

/** 发果实 + 飘字一步到位 */
export function grantFruits(n: number, reason: string) {
  addFruits(n);
  fruitToast(`🍎 +${n} ${reason}`);
}

/* ================= 每日打卡 ================= */

const CHECKIN_KEY = "greenhouse-checkin";

export interface CheckinState {
  last: string;
  streak: number;
  total: number;
}

export function readCheckin(): CheckinState {
  try {
    const raw = localStorage.getItem(CHECKIN_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    const s = (parsed ?? {}) as Partial<CheckinState>;
    return {
      last: typeof s.last === "string" ? s.last : "",
      streak: Number(s.streak) || 0,
      total: Number(s.total) || 0,
    };
  } catch {
    return { last: "", streak: 0, total: 0 };
  }
}

const dayStr = (d = new Date()) => {
  const tz = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return tz.toISOString().slice(0, 10);
};

export function checkedInToday(): boolean {
  return readCheckin().last === dayStr();
}

/** 打卡奖励：基础 2 颗，连续 3 天 +1，连续 7 天起 +2 */
export function checkinReward(streak: number): number {
  if (streak >= 7) return 4;
  if (streak >= 3) return 3;
  return 2;
}

export function doCheckin(): { ok: boolean; reward: number; streak: number } {
  const state = readCheckin();
  const today = dayStr();
  if (state.last === today) return { ok: false, reward: 0, streak: state.streak };
  const yesterday = dayStr(new Date(Date.now() - 86400000));
  const streak = state.last === yesterday ? state.streak + 1 : 1;
  const reward = checkinReward(streak);
  const next: CheckinState = { last: today, streak, total: state.total + 1 };
  try {
    localStorage.setItem(CHECKIN_KEY, JSON.stringify(next));
  } catch {
    /* 忽略 */
  }
  grantFruits(reward, `打卡 · 连续 ${streak} 天`);
  return { ok: true, reward, streak };
}

/* ================= 队伍（放风草地）与花园放养 ================= */

const PARTY_KEY = "greenhouse-blindbag-party";
const GARDEN_KEY = "greenhouse-garden-pets";

export const PARTY_MAX = 8;
export const GARDEN_MAX = 4;

function readIds(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeIds(key: string, ids: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    /* 忽略 */
  }
}

export function readParty(): string[] {
  return readIds(PARTY_KEY).slice(0, PARTY_MAX);
}

export function writeParty(ids: string[]) {
  writeIds(PARTY_KEY, ids.slice(0, PARTY_MAX));
}

export function readGarden(): string[] {
  return readIds(GARDEN_KEY).slice(0, GARDEN_MAX);
}

export function writeGarden(ids: string[]) {
  writeIds(GARDEN_KEY, ids.slice(0, GARDEN_MAX));
  window.dispatchEvent(new Event("gh-garden-change"));
}

/** 放进 / 收出花园（一只宠物同时只能在草地或花园一处） */
export function toggleGarden(id: string): { garden: string[]; placed: boolean } {
  const garden = readGarden();
  if (garden.includes(id)) {
    const next = garden.filter((x) => x !== id);
    writeGarden(next);
    return { garden: next, placed: false };
  }
  const party = readParty().filter((x) => x !== id);
  writeParty(party);
  const next = [...garden, id].slice(-GARDEN_MAX);
  writeGarden(next);
  return { garden: next, placed: true };
}

/* ================= 本地拥有镜像（服务端 /mine 的兜底） ================= */

const MINE_KEY = "greenhouse-blindbag-mine";

export function readMine(): string[] {
  return readIds(MINE_KEY);
}

export function rememberOwned(ids: string[]) {
  const set = new Set([...readMine(), ...ids]);
  writeIds(MINE_KEY, [...set]);
}

/* ================= 仓库条目 ================= */

export interface WarehouseEntry {
  spirit: Spirit;
  /** 累计抽到次数（服务端记账） */
  draws: number;
  /** 当前形态序号 */
  stage: 0 | 1 | 2;
  /** 养成值 */
  growth: number;
  /** 在队伍 / 花园 / 仓库中的位置 */
  where: "party" | "garden" | "storage";
}
