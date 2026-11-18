import type { StageNo } from "./evolution";

/**
 * 精灵图加载：幼年/成长/成熟 = <id>-0/1/2.png 三张不同的位图，
 * 全部来自 CC0 素材（AndHeGames, 32x32 creatures, OpenGameArt），
 * 打包进本地资产，不外链。hidden 隐藏款只有一张金色调换色图。
 */

const urls = import.meta.glob<string>("../../assets/blindbag/*.png", {
  eager: true,
  import: "default",
  query: "?url",
});

/** 自定义皮肤层：assets/blindbag/custom/<id>-<0|1|2|3>.png 存在时覆盖一切内置造型 */
const customUrls = import.meta.glob<string>("../../assets/blindbag/custom/*.png", {
  eager: true,
  import: "default",
  query: "?url",
});

const NO: StageNo = 0;

/** 自定义皮肤：custom/<id>-<stage>.png，缺阶依次退 3→2→1→0，没有则 undefined */
export function customArt(id: string, stage: StageNo): string | undefined {
  const base = "../../assets/blindbag/custom";
  for (let s = stage; s >= 0; s--) {
    const hit = customUrls[`${base}/${id}-${s}.png`];
    if (hit) return hit;
  }
  return undefined;
}

/** 某精灵某形态的图片地址；缺图时退回幼年图，再退回空串 */
export function stageArt(id: string, stage: StageNo): string {
  const base = "../../assets/blindbag";
  const hit = urls[`${base}/${id}-${stage}.png`] ?? urls[`${base}/${id}-${NO}.png`];
  return hit ?? "";
}

export const ART_CREDIT = "像素素材：AndHeGames（OpenGameArt，CC0）";
