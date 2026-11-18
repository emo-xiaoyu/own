import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { InteractiveSpirit } from "@/components/blindbag/InteractiveSpirit";
import { GARDEN_MAX, readGarden } from "@/lib/blindbag/collection";
import { careOf, growthOf, loadCareMap, stageOf, stageSpirit } from "@/lib/blindbag/evolution";
import { spiritById } from "@/lib/blindbag/spirits";
import { api } from "@/lib/api";

/**
 * 首页花园放养层：从仓库「放花园」的宠物会站在这里。
 *
 * 直接复用 InteractiveSpirit 的 ground 模式——可以拖、能放招、
 * 摸头加亲密度、随季节换装，跟盲袋页草地是同一套活体逻辑。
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

  /* 仓库那边的变动实时同步过来 */
  useEffect(() => {
    const on = () => setIds(readGarden());
    window.addEventListener("gh-garden-change", on);
    return () => window.removeEventListener("gh-garden-change", on);
  }, []);

  /* 花园插画是等比缩放的 SVG，容器尺寸变化时把宠物夹回边界 */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      // 边界向下延一段：让宠物脚踩到花园插画的地面线，而不是悬在半空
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

  const pets = ids.map((id) => spiritById(id)).filter(Boolean);

  return (
    <div ref={wrapRef} className="gh-garden-pets" aria-hidden>
      {pets.slice(0, GARDEN_MAX).map((spirit, index) => {
        const id = spirit!.id;
        const careMap = loadCareMap();
        const stage = stageOf(growthOf(drawCounts[id] ?? 0, careMap[id]?.total ?? careOf(id)));
        const staged = stageSpirit(spirit!, stage);
        return (
          <InteractiveSpirit
            key={id}
            spirit={staged}
            mode="ground"
            seed={`${id}-garden`}
            size={72}
            stage={stage}
            bounds={bounds}
            x0={bounds ? bounds.w * (0.16 + 0.22 * ((index % GARDEN_MAX) + 0.5)) : undefined}
            spawnDelay={index * 220}
          />
        );
      })}
    </div>
  );
}
