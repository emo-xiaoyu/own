import type { ComponentType } from "react";

import { GeneratedPet, registerGenerated } from "./generator";
import type { PetProps } from "./petkit";
import CrabStage0 from "./crab/Stage0";
import CrabStage1 from "./crab/Stage1";
import CrabStage2 from "./crab/Stage2";
import CrabStage3 from "./crab/Stage3";
import FrogStage0 from "./frog/Stage0";
import FrogStage1 from "./frog/Stage1";
import FrogStage2 from "./frog/Stage2";
import FrogStage3 from "./frog/Stage3";
import HiddenStage0 from "./hidden/Stage0";
import HiddenStage1 from "./hidden/Stage1";
import HiddenStage2 from "./hidden/Stage2";
import HiddenStage3 from "./hidden/Stage3";
import MushStage0 from "./mush/Stage0";
import MushStage1 from "./mush/Stage1";
import MushStage2 from "./mush/Stage2";
import MushStage3 from "./mush/Stage3";
import OddStage0 from "./odd/Stage0";
import OddStage1 from "./odd/Stage1";
import OddStage2 from "./odd/Stage2";
import OddStage3 from "./odd/Stage3";
import PetStage0 from "./pet/Stage0";
import PetStage1 from "./pet/Stage1";
import PetStage2 from "./pet/Stage2";
import PetStage3 from "./pet/Stage3";
import RockStage0 from "./rock/Stage0";
import RockStage1 from "./rock/Stage1";
import RockStage2 from "./rock/Stage2";
import RockStage3 from "./rock/Stage3";
import SeaStage0 from "./sea/Stage0";
import SeaStage1 from "./sea/Stage1";
import SeaStage2 from "./sea/Stage2";
import SeaStage3 from "./sea/Stage3";
import ArmorStage0 from "./armor/Stage0";
import ArmorStage1 from "./armor/Stage1";
import ArmorStage2 from "./armor/Stage2";
import ArmorStage3 from "./armor/Stage3";
import ChefStage0 from "./chef/Stage0";
import ChefStage1 from "./chef/Stage1";
import ChefStage2 from "./chef/Stage2";
import ChefStage3 from "./chef/Stage3";
import GearStage0 from "./gear/Stage0";
import GearStage1 from "./gear/Stage1";
import GearStage2 from "./gear/Stage2";
import GearStage3 from "./gear/Stage3";
import ShadeStage0 from "./shade/Stage0";
import ShadeStage1 from "./shade/Stage1";
import ShadeStage2 from "./shade/Stage2";
import ShadeStage3 from "./shade/Stage3";
import { ARCH_OF_GEN, GEN_SPECIES } from "@/lib/blindbag/species-gen";
import { spiritById } from "@/lib/blindbag/spirits";
import type { StageNo } from "@/lib/blindbag/evolution";

/**
 * 宠物造型解析：
 * 1. 手绘开模（御三家）→ PET_ART 组件
 * 2. 批量生成（g01..g88）→ GeneratedPet（原型+变体，按 id 确定性出造型）
 * 3. 其余 → CC0 位图兜底（art.ts）
 */

// 登记生成目录（id → 原型）
for (const s of GEN_SPECIES) registerGenerated(s.id, ARCH_OF_GEN[s.id] ?? "orb");

export const PET_ART: Record<string, ComponentType<PetProps>[]> = {
  mush: [MushStage0, MushStage1, MushStage2, MushStage3],
  sea: [SeaStage0, SeaStage1, SeaStage2, SeaStage3],
  chef: [ChefStage0, ChefStage1, ChefStage2, ChefStage3],
  crab: [CrabStage0, CrabStage1, CrabStage2, CrabStage3],
  frog: [FrogStage0, FrogStage1, FrogStage2, FrogStage3],
  pet: [PetStage0, PetStage1, PetStage2, PetStage3],
  rock: [RockStage0, RockStage1, RockStage2, RockStage3],
  odd: [OddStage0, OddStage1, OddStage2, OddStage3],
  gear: [GearStage0, GearStage1, GearStage2, GearStage3],
  shade: [ShadeStage0, ShadeStage1, ShadeStage2, ShadeStage3],
  armor: [ArmorStage0, ArmorStage1, ArmorStage2, ArmorStage3],
  hidden: [HiddenStage0, HiddenStage1, HiddenStage2, HiddenStage3],
};

export function petArtOf(id: string, stage: StageNo): ComponentType<PetProps> | undefined {
  const bespoke = PET_ART[id]?.[stage];
  if (bespoke) return bespoke;
  if (GEN_SPECIES.some((s) => s.id === id)) {
    const meta = spiritById(id);
    if (meta) {
      const Gen = (props: PetProps) => (
        <GeneratedPet genId={id} type={meta.type} plan={meta.plan} stage={stage} {...props} />
      );
      return Gen;
    }
  }
  return undefined;
}
