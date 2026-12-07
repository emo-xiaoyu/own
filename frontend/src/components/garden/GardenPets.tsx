import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { InteractiveSpirit } from "@/components/blindbag/InteractiveSpirit";
import { GARDEN_MAX, readGarden } from "@/lib/blindbag/collection";
import { digimonById, isDigimonId } from "@/lib/blindbag/digimon";
import { careOf, growthOf, loadCareMap, loadShinySet, resolveEvoState } from "@/lib/blindbag/evolution";
import { api } from "@/lib/api";

/**
 * 首页花园放养层：从仓库「放花园」的宝可梦会在这里动态漫步、放招、互动。
 */

interface MineItem {
  sprite_id: string;
  draws: number;
  first_at: string;
}

const CLIENT_KEY = "greenhouse-blindbag-client";

export function GardenPets() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [ids, setIds] = useState<string[]>(readGarden);
  const [bounds, setBounds] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const on = () => setIds(readGarden());
    window.addEventListener("gh-garden-change", on);
    return () => window.removeEventListener("gh-garden-change", on);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setBounds({ w: r.width, h: r.height + 44 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ids.length]);

  const [clientKey] = useState(() => {
    try {
      return localStorage.getItem(CLIENT_KEY) ?? "bb_anonymous";
    } catch {
      return "bb_anonymous";
    }
  });

  const { data: mineData } = useQuery({
    queryKey: ["blindbox-mine", clientKey],
    queryFn: async () =>
      (
        await api.get<{ items: MineItem[] }>("/blindbox/mine", {
          headers: { "X-Client-Key": clientKey },
          timeout: 7_000,
        })
      ).data,
    retry: 0,
    staleTime: 120_000,
  });

  const drawCounts = useMemo(
    () => Object.fromEntries((mineData?.items ?? []).map((item) => [item.sprite_id, item.draws])),
    [mineData],
  );
  const shinySet = useMemo(loadShinySet, []);

  return (
    <div ref={wrapRef} className="gh-garden-pets" aria-hidden>
      {ids.slice(0, GARDEN_MAX).map((id, index) => {
        if (isDigimonId(id)) {
          const dm = digimonById(id);
          if (!dm) return null;
          return (
            <InteractiveSpirit
              key={id}
              digimon={dm}
              mode="ground"
              seed={`${id}-garden`}
              size={76}
              bounds={bounds}
              x0={bounds ? bounds.w * (0.16 + 0.22 * ((index % GARDEN_MAX) + 0.5)) : undefined}
              spawnDelay={index * 220}
              isFinal
            />
          );
        }
        const careMap = loadCareMap();
        const g = growthOf(drawCounts[id] ?? 0, careMap[id]?.total ?? careOf(id));
        const evo = resolveEvoState(id, g);
        if (!evo) return null;
        return (
          <InteractiveSpirit
            key={id}
            spirit={evo.pokemon}
            mode="ground"
            seed={`${id}-garden`}
            size={76}
            shiny={shinySet.has(evo.pokemon.dexId) || shinySet.has(evo.pokemon.root)}
            bounds={bounds}
            x0={bounds ? bounds.w * (0.16 + 0.22 * ((index % GARDEN_MAX) + 0.5)) : undefined}
            spawnDelay={index * 220}
            evoKey={evo.pokemon.dexId}
            isFinal={evo.pokemon.evos.length === 0}
          />
        );
      })}
    </div>
  );
}
