/**
 * 原版宝可梦双轨美术资源 & 官方游戏叫声加载器：
 * 1. 高清官方立绘：artworkUrl(dexId, shiny)
 * 2. 动态精灵动画：animatedUrl(dexId, shiny)
 * 3. 原版游戏叫声：cryUrl(dexId, legacy) / playCry(dexId, legacy)
 */

const CUSTOM_BASE = (import.meta.env.VITE_POKEMON_ASSET_BASE as string | undefined)?.replace(/\/+$/, "");

const POKEAPI_SPRITES_CDN =
  "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other";
const POKEAPI_CRIES_CDN =
  "https://cdn.jsdelivr.net/gh/PokeAPI/cries@main/cries/pokemon";

const customUrls = import.meta.glob<string>("../../assets/blindbag/custom/*.png", {
  eager: true,
  import: "default",
  query: "?url",
});

export function customArt(id: string): string | undefined {
  return customUrls[`../../assets/blindbag/custom/${id}-0.png`];
}

export function artworkUrl(dexId: number, shiny = false): string {
  if (CUSTOM_BASE) {
    return shiny ? `${CUSTOM_BASE}/artwork/shiny/${dexId}.webp` : `${CUSTOM_BASE}/artwork/${dexId}.webp`;
  }
  return shiny
    ? `${POKEAPI_SPRITES_CDN}/official-artwork/shiny/${dexId}.png`
    : `${POKEAPI_SPRITES_CDN}/official-artwork/${dexId}.png`;
}

export function animatedUrl(dexId: number, shiny = false): string {
  if (CUSTOM_BASE) {
    return shiny ? `${CUSTOM_BASE}/animated/shiny/${dexId}.webp` : `${CUSTOM_BASE}/animated/${dexId}.webp`;
  }
  return shiny
    ? `${POKEAPI_SPRITES_CDN}/showdown/shiny/${dexId}.gif`
    : `${POKEAPI_SPRITES_CDN}/showdown/${dexId}.gif`;
}

/** 原版游戏叫声（.ogg） */
export function cryUrl(dexId: number, legacy = false): string {
  return legacy
    ? `${POKEAPI_CRIES_CDN}/legacy/${dexId}.ogg`
    : `${POKEAPI_CRIES_CDN}/latest/${dexId}.ogg`;
}

let activeAudio: HTMLAudioElement | null = null;

/** 播放官方宝可梦原版叫声（自动防重叠，若经典版缺失自动回退最新版） */
export function playCry(dexId: number, legacy = false): void {
  try {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio = null;
    }
    const audio = new Audio(cryUrl(dexId, legacy));
    audio.volume = 0.48;
    activeAudio = audio;
    audio.onerror = () => {
      if (legacy) {
        const fallback = new Audio(cryUrl(dexId, false));
        fallback.volume = 0.48;
        activeAudio = fallback;
        void fallback.play().catch(() => {});
      }
    };
    void audio.play().catch(() => {});
  } catch {
    /* 浏览器自动播放策略阻止时静默忽略 */
  }
}

export const ART_CREDIT = "宝可梦原版立绘、动态精灵与叫声 · PokeAPI";
