import { useEffect, useState } from "react";

import { animatedUrl, artworkUrl, customArt } from "@/lib/blindbag/art";
import { cn } from "@/lib/utils";

/**
 * 宝可梦图标组件：支持高清官方立绘（默认）与 Showdown 动态精灵（animated=true）。
 * 若某只宝可梦缺少动态图或异色图，自动无感降级到官方高清立绘，绝不破图。
 */
export function PetIcon({
  id,
  dexId,
  shiny = false,
  animated = false,
  className,
  alt = "",
}: {
  id?: string;
  dexId?: number;
  shiny?: boolean;
  animated?: boolean;
  className?: string;
  alt?: string;
}) {
  const numId = dexId ?? (id ? Number(id) : 0);
  const custom = id ? customArt(id) : undefined;
  const primary = custom ?? (animated ? animatedUrl(numId, shiny) : artworkUrl(numId, shiny));
  const fallback = artworkUrl(numId, shiny);
  const plainFallback = artworkUrl(numId, false);

  const [src, setSrc] = useState(primary);
  useEffect(() => {
    setSrc(primary);
  }, [primary]);

  return (
    <img
      className={cn("bb-sprite-img", animated && "is-animated", shiny && "is-shiny", className)}
      src={src}
      alt={alt}
      loading="lazy"
      draggable={false}
      onError={() => {
        if (src !== fallback) setSrc(fallback);
        else if (src !== plainFallback) setSrc(plainFallback);
      }}
    />
  );
}
