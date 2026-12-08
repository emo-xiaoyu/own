import { useEffect, useMemo, useRef, useState } from "react";

import { InteractiveSpirit } from "@/components/blindbag/InteractiveSpirit";
import { digimonById, isDigimonId } from "@/lib/blindbag/digimon";
import type { ActiveEvoState } from "@/lib/blindbag/evolution";
import { cn } from "@/lib/utils";

/**
 * 宽屏生态大牧场（Pet Sanctuary）：
 * - 默认 1180×420px，支持一键展开全屏模式（75vh）
 * - 常驻展示最多 8 只宝可梦 & 数码宝贝，2D 纵深自由漫步（近大远小 + 动态 zIndex）
 * - 4 套精致生态场景切换：翠绿草原 / 海滨沙滩 / 星夜山丘 / 数码空间
 * - 趣味互动：抛树果（双击草地或点按钮，最近宠物跑来吃掉+亲密度）、双宠面对面切磋对招
 */

export type BiomeId = "meadow" | "beach" | "starry" | "digital";

const BIOMES: Array<{ id: BiomeId; cn: string; icon: string }> = [
  { id: "meadow",  cn: "翠绿草原", icon: "🌿" },
  { id: "beach",   cn: "海滨沙滩", icon: "🏖️" },
  { id: "starry",  cn: "星夜山丘", icon: "🌙" },
  { id: "digital", cn: "数码空间", icon: "💻" },
];

// 8 个错落有致的纵深位置（避免排成一条直线）
const DEPTH_SLOTS = [0.58, 0.78, 0.65, 0.88, 0.61, 0.83, 0.70, 0.91];

interface TossedBerry {
  id: number;
  x: number;
  y: number;
}

export interface PetSanctuaryProps {
  party: string[];
  fruits: number;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  evoStateOf: (id: string) => ActiveEvoState | null;
  shinySet: Set<number>;
  careVersion: number;
  feedTick: Record<string, number>;
  onPoke: (id: string) => void;
  onFeed: (id: string) => void;
  onEvolveClick: (id: string, st: ActiveEvoState) => void;
  onOpenWarehouse: () => void;
}

export function PetSanctuary({
  party,
  fruits,
  fullscreen,
  onToggleFullscreen,
  evoStateOf,
  shinySet,
  careVersion,
  feedTick,
  onPoke,
  onFeed,
  onEvolveClick,
  onOpenWarehouse,
}: PetSanctuaryProps) {
  const [biome, setBiome] = useState<BiomeId>("meadow");
  const groundRef = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState<{ w: number; h: number } | null>(null);

  const [berries, setBerries] = useState<TossedBerry[]>([]);
  const [berryOrders, setBerryOrders] = useState<Record<string, { tick: number; x: number; y: number }>>({});
  const [sparOrders, setSparOrders] = useState<Record<string, { tick: number; dir: -1 | 1; targetX: number }>>({});
  const [bondTick, setBondTick] = useState(0);

  useEffect(() => {
    const el = groundRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setBounds({ w: r.width, h: r.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fullscreen]);

  /* 羁绊：同属性一对定期打招呼 */
  const bondPair = useMemo(() => {
    const seen = new Map<string, number>();
    for (let i = 0; i < party.length; i++) {
      const id = party[i];
      if (isDigimonId(id)) continue;
      const st = evoStateOf(id);
      if (!st) continue;
      for (const t of st.pokemon.types) {
        const prev = seen.get(t);
        if (prev !== undefined && prev !== i) return [prev, i] as const;
        seen.set(t, i);
      }
    }
    return null;
  }, [party, evoStateOf]);

  useEffect(() => {
    if (!bondPair) return;
    const t = window.setInterval(() => setBondTick((v) => v + 1), 14_000);
    return () => window.clearInterval(t);
  }, [bondPair]);

  /* 抛树果：随机或指定坐标抛出一颗树果，选一只宠物跑过去吃掉并加亲密度 */
  const tossBerry = (px?: number, py?: number) => {
    if (!bounds || party.length === 0 || fruits <= 0) return;
    const x = px ?? bounds.w * (0.2 + Math.random() * 0.6);
    const y = py ?? bounds.h * (0.58 + Math.random() * 0.28);
    const bid = Date.now() + Math.floor(Math.random() * 100);
    setBerries((prev) => [...prev, { id: bid, x, y }]);

    // 选一只离树果横向最近的宠物去吃
    const targetId = party[Math.floor(Math.random() * party.length)];
    setBerryOrders((prev) => ({ ...prev, [targetId]: { tick: bid, x, y } }));
    onFeed(targetId);

    window.setTimeout(() => {
      setBerries((prev) => prev.filter((b) => b.id !== bid));
    }, 1150);
  };

  /* 切磋对招：随机挑两只宠物面对面站位并同步释放原版招式 */
  const triggerSpar = () => {
    if (!bounds || party.length < 2) return;
    const shuffled = [...party].sort(() => Math.random() - 0.5);
    const leftId = shuffled[0];
    const rightId = shuffled[1];
    const tick = Date.now();
    setSparOrders({
      [leftId]: { tick, dir: 1, targetX: bounds.w * 0.32 - 48 },
      [rightId]: { tick, dir: -1, targetX: bounds.w * 0.68 - 48 },
    });
  };

  return (
    <section className={cn("sanc-wrap", fullscreen && "is-full")} aria-label="宽屏生态大牧场">
      {/* 牧场顶部控制条 */}
      <div className="sanc-bar">
        <div className="sanc-bar-left">
          <strong className="sanc-title">生态大牧场</strong>
          <span className="sanc-count">{party.length} / 8 只正在放风</span>
          <div className="sanc-biomes" role="tablist" aria-label="切换牧场生态场景">
            {BIOMES.map((b) => (
              <button
                key={b.id}
                type="button"
                role="tab"
                aria-selected={biome === b.id}
                className={cn("sanc-biome-btn", biome === b.id && "is-on")}
                onClick={() => setBiome(b.id)}
              >
                {b.icon} {b.cn}
              </button>
            ))}
          </div>
        </div>

        <div className="sanc-bar-right">
          <button
            type="button"
            className="sanc-tool-btn"
            disabled={fruits <= 0 || party.length === 0}
            title={fruits > 0 ? "向草地抛出一颗树果，宠物会跑过来吃掉！" : "树果用完啦，拆盒或打卡可领"}
            onClick={() => tossBerry()}
          >
            🍎 抛树果 ({fruits})
          </button>
          <button
            type="button"
            className="sanc-tool-btn"
            disabled={party.length < 2}
            title="随机两只宠物面对面释放原版招式切磋！"
            onClick={triggerSpar}
          >
            ⚔️ 切磋对招
          </button>
          <button type="button" className="sanc-tool-btn" onClick={onOpenWarehouse}>
            📦 换宠
          </button>
          <button type="button" className="sanc-tool-btn is-accent" onClick={onToggleFullscreen}>
            {fullscreen ? "🗗 退出全屏" : "⛶ 全屏大牧场"}
          </button>
        </div>
      </div>

      {/* 生态牧场主舞台 */}
      <div
        ref={groundRef}
        className={cn("sanc-arena", `is-${biome}`)}
        onDoubleClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          tossBerry(e.clientX - rect.left, e.clientY - rect.top);
        }}
      >
        {/* 场景装饰层（云朵/星光/远山/草坡/数码网格） */}
        <div className="sanc-sky" aria-hidden />
        <div className="sanc-hills" aria-hidden />
        <div className="sanc-meadow-floor" aria-hidden />

        {/* 抛出的树果 */}
        {berries.map((b) => (
          <span key={b.id} className="sanc-berry" style={{ left: b.x, top: b.y }} aria-hidden>
            🍎
          </span>
        ))}

        {party.length === 0 && (
          <div className="sanc-empty">
            <p>牧场还空着呢～快去上方开启一盒盲盒，或从「电脑箱」派出你的宝可梦和数码宝贝吧！</p>
          </div>
        )}

        {/* 最多 8 只宝可梦 & 数码宝贝 2D 纵深自由漫步 */}
        {party.map((id, index) => {
          const yRatio = DEPTH_SLOTS[index % DEPTH_SLOTS.length];
          const x0 = bounds
            ? bounds.w * (0.08 + (0.8 * (index + 0.5)) / Math.max(1, party.length))
            : undefined;

          if (isDigimonId(id)) {
            const dm = digimonById(id);
            if (!dm) return null;
            return (
              <InteractiveSpirit
                key={id}
                digimon={dm}
                mode="ground"
                seed={`${id}-${index}`}
                size={104}
                bounds={bounds}
                x0={x0}
                yRatio={yRatio}
                spawnDelay={index * 110}
                sparOrder={sparOrders[id] ?? null}
                berryOrder={berryOrders[id] ?? null}
                stageLabel={dm.name}
                isFinal
                careVersion={careVersion}
                feedSignal={feedTick[id] ?? 0}
                canFeed={fruits > 0}
                onPoke={() => onPoke(id)}
                onFeed={() => onFeed(id)}
              />
            );
          }

          const st = evoStateOf(id);
          if (!st) return null;
          const inBond = bondPair ? bondPair.includes(index) : false;
          const isShiny = shinySet.has(st.pokemon.dexId) || shinySet.has(st.pokemon.root);
          return (
            <InteractiveSpirit
              key={id}
              spirit={st.pokemon}
              mode="ground"
              seed={`${id}-${index}`}
              size={106}
              shiny={isShiny}
              bounds={bounds}
              x0={x0}
              yRatio={yRatio}
              spawnDelay={index * 110}
              sparOrder={sparOrders[id] ?? null}
              berryOrder={berryOrders[id] ?? null}
              evoKey={st.pokemon.dexId}
              stageLabel={st.pokemon.name}
              growthPct={st.progress}
              canEvolve={st.canEvolve}
              isFinal={st.pokemon.evos.length === 0}
              careVersion={careVersion}
              bondTick={inBond ? bondTick : 0}
              bondDir={bondPair && bondPair[0] === index ? -1 : 1}
              feedSignal={feedTick[id] ?? 0}
              canFeed={fruits > 0}
              onPoke={() => onPoke(id)}
              onFeed={() => onFeed(id)}
              onEvolveClick={() => onEvolveClick(id, st)}
            />
          );
        })}

        <span className="sanc-tip">
          提示：点击任意宠物放原版招式 · 拖拽甩着玩 · 双击草地抛树果 · 点击「切磋对招」看双宠对波
        </span>
      </div>
    </section>
  );
}
