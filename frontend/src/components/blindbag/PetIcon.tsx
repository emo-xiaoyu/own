import { petArtOf } from "./pets/registry";
import { customArt, stageArt } from "@/lib/blindbag/art";
import type { StageNo } from "@/lib/blindbag/evolution";
import { cn } from "@/lib/utils";

/** 静态宠物图标：手绘开模 → 批量生成 → CC0 位图兜底 */
export function PetIcon({
  id,
  stage,
  shiny = false,
  className,
}: {
  id: string;
  stage: StageNo;
  shiny?: boolean;
  className?: string;
}) {
  const custom = customArt(id, stage);
  if (custom)
    return (
      <img
        className={cn("bb-sprite-img", shiny && "is-shiny", className)}
        src={custom}
        alt=""
        draggable={false}
      />
    );
  const Art = petArtOf(id, stage);
  if (Art) return <Art mood="normal" shiny={shiny} />;
  const src = stageArt(id, stage);
  return <img className={cn("bb-sprite-img", shiny && "is-shiny", className)} src={src} alt="" draggable={false} />;
}
