import { TYPE_ORDER, type PokemonType } from "./types";

/**
 * 宝可梦官方第 6–9 世代 18×18 属性相性矩阵（攻击属性 -> 防御属性 -> 倍率）。
 * 未列出的组合默认为 1 倍。
 */
const CHART: Record<PokemonType, Partial<Record<PokemonType, number>>> = {
  normal:   { rock: 0.5, ghost: 0, steel: 0.5 },
  fire:     { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
  water:    { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
  electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
  grass:    { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
  ice:      { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
  fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0, dark: 2, steel: 2, fairy: 0.5 },
  poison:   { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
  ground:   { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
  flying:   { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
  psychic:  { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
  bug:      { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5, fairy: 0.5 },
  rock:     { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
  ghost:    { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
  dragon:   { dragon: 2, steel: 0.5, fairy: 0 },
  dark:     { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
  steel:    { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5, fairy: 2 },
  fairy:    { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 },
};

export interface DefenseMatchup {
  quadWeak: PokemonType[];   // 4× 弱点
  weak: PokemonType[];       // 2× 弱点
  resist: PokemonType[];     // 0.5× 抵抗
  quadResist: PokemonType[]; // 0.25× 抵抗
  immune: PokemonType[];     // 0× 免疫
}

/** 计算一只单/双属性宝可梦的防御属性相性表 */
export function defenseMatchupOf(defTypes: PokemonType[]): DefenseMatchup {
  const res: DefenseMatchup = { quadWeak: [], weak: [], resist: [], quadResist: [], immune: [] };
  for (const atk of TYPE_ORDER) {
    let mult = 1;
    for (const def of defTypes) {
      mult *= CHART[atk][def] ?? 1;
    }
    if (mult === 0) res.immune.push(atk);
    else if (mult >= 4) res.quadWeak.push(atk);
    else if (mult >= 2) res.weak.push(atk);
    else if (mult <= 0.25) res.quadResist.push(atk);
    else if (mult < 1) res.resist.push(atk);
  }
  return res;
}
