import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Link } from "react-router-dom";

import { InteractiveSpirit } from "@/components/blindbag/InteractiveSpirit";
import { PetIcon } from "@/components/blindbag/PetIcon";
import { SpiritCard } from "@/components/blindbag/SpiritCard";
import { TearBag } from "@/components/blindbag/TearBag";
import { ART_CREDIT } from "@/lib/blindbag/art";
import {
  GARDEN_MAX,
  PARTY_MAX,
  checkedInToday,
  doCheckin,
  getFruits,
  readCheckin,
  readGarden,
  readMine,
  readParty,
  rememberOwned,
  toggleGarden,
  writeGarden,
  writeParty,
} from "@/lib/blindbag/collection";
import {
  addCare,
  careOf,
  evolveChainTo,
  growthOf,
  loadCareMap,
  loadShinySet,
  recordShiny,
  resolveEvoState,
  unlockedDexSet,
} from "@/lib/blindbag/evolution";
import {
  ALL_DIGIMON,
  DIGIMON_ATTRS,
  DIGIMON_LEVELS,
  DIGIMON_SERIES_LIST,
  digimonArtUrl,
  digimonById,
  drawDigimonLocally,
  formatDigimonNo,
  isDigimonId,
  type Digimon,
  type DigimonSeriesId,
} from "@/lib/blindbag/digimon";
import { drawLocally } from "@/lib/blindbag/gacha";
import { ALL_POKEMON, BASE_CHAINS, formatDexNo, spiritById } from "@/lib/blindbag/spirits";
import {
  RARITY,
  RARITY_ORDER,
  SERIES_BY_GEN,
  SERIES_LIST,
  TYPES,
  type Pokemon,
  type Rarity,
  type SeriesId,
} from "@/lib/blindbag/types";
import { api, errMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

import "@/components/blindbag/blindbag.css";

interface DrawCardPayload {
  sprite_id: string;
  rarity: Rarity;
}

interface BlindboxStats {
  total_bags: number;
  total_cards: number;
  collected: string[];
  by_rarity: Record<string, number>;
  recent: { at: string; cards: DrawCardPayload[] }[];
}

interface DrawResponse {
  batch: string;
  cards: DrawCardPayload[];
  remaining: number;
  night: boolean;
  stats: BlindboxStats;
}

interface MineItem {
  sprite_id: string;
  draws: number;
  first_at: string;
}

interface CardView {
  id: string;
  spirit?: Pokemon;
  digimon?: Digimon;
  rarity: Rarity;
  shiny: boolean;
}

const BAGS_KEY = "greenhouse-blindbag-bags";
const CLIENT_KEY = "greenhouse-blindbag-client";
const FRUITS_KEY = "greenhouse-fruits";

function isKnownId(id: string): boolean {
  return isDigimonId(id) ? Boolean(digimonById(id)) : Boolean(spiritById(id));
}

function readBagCount(): number {
  try {
    return Number(localStorage.getItem(BAGS_KEY) ?? 0) || 0;
  } catch {
    return 0;
  }
}

function toViews(list: DrawCardPayload[]): CardView[] {
  const views: CardView[] = [];
  for (const item of list) {
    if (isDigimonId(item.sprite_id)) {
      const dm = digimonById(item.sprite_id);
      if (!dm) continue;
      views.push({ id: dm.id, digimon: dm, rarity: item.rarity, shiny: false });
      continue;
    }
    const spirit = spiritById(item.sprite_id);
    if (!spirit) {
      console.warn(`[blindbag] 未知精灵 id: ${item.sprite_id}`);
      continue;
    }
    const shiny = Math.random() < 1 / 32;
    if (shiny) recordShiny(spirit.dexId);
    views.push({ id: spirit.id, spirit, rarity: item.rarity, shiny });
  }
  return views;
}

export function BlindBagPage() {
  const [universe, setUniverse] = useState<"pokemon" | "digimon">("pokemon");
  const [series, setSeries] = useState<SeriesId>("all");
  const [digiSeries, setDigiSeries] = useState<DigimonSeriesId>("digi_all");
  const [phase, setPhase] = useState<"bag" | "cards">("bag");
  const [round, setRound] = useState(0);
  const [cards, setCards] = useState<CardView[]>([]);
  const [opened, setOpened] = useState<Set<number>>(() => new Set());
  const [liveStats, setLiveStats] = useState<BlindboxStats | null>(null);
  const [notice, setNotice] = useState("");
  const [offline, setOffline] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [night, setNight] = useState(false);

  const [mine, setMine] = useState<string[]>(() => readMine().filter(isKnownId));
  const [party, setParty] = useState<string[]>(() => readParty().filter(isKnownId));
  const [careVersion, setCareVersion] = useState(0);
  const [evoVersion, setEvoVersion] = useState(0);
  const [fruits, setFruits] = useState<number>(getFruits);
  const [feedTick, setFeedTick] = useState<Record<string, number>>({});
  const [bags, setBags] = useState(readBagCount);
  const [eggTaps, setEggTaps] = useState(0);
  const [eggDoneAt, setEggDoneAt] = useState(0);
  const [hatchShow, setHatchShow] = useState<string | null>(null);
  const [bondTick, setBondTick] = useState(0);
  const [warehouseOpen, setWarehouseOpen] = useState(false);
  const [evolveModalRootId, setEvolveModalRootId] = useState<string | null>(null);
  const [gardenIds, setGardenIds] = useState<string[]>(() => readGarden().filter(isKnownId));
  const [checkin, setCheckin] = useState(readCheckin);

  const activeSeriesMeta = useMemo(
    () => SERIES_LIST.find((s) => s.id === series) ?? SERIES_LIST[0],
    [series],
  );
  const activeDigiMeta = useMemo(
    () => DIGIMON_SERIES_LIST.find((s) => s.id === digiSeries) ?? DIGIMON_SERIES_LIST[0],
    [digiSeries],
  );
  const seriesChainCount = useMemo(
    () => (activeSeriesMeta.gen === 0 ? BASE_CHAINS.length : BASE_CHAINS.filter((p) => p.gen === activeSeriesMeta.gen).length),
    [activeSeriesMeta.gen],
  );

  const addCareTo = useCallback((id: string) => {
    addCare(id);
    setCareVersion((v) => v + 1);
  }, []);

  const gainBagRewards = useCallback(() => {
    setBags((b) => {
      const next = b + 1;
      try {
        localStorage.setItem(BAGS_KEY, String(next));
      } catch {
        /* 忽略 */
      }
      return next;
    });
    setFruits((f) => {
      const next = f + 1;
      try {
        localStorage.setItem(FRUITS_KEY, String(next));
      } catch {
        /* 忽略 */
      }
      return next;
    });
  }, []);

  const feedFruit = useCallback(
    (id: string) => {
      if (fruits <= 0) return;
      setFruits((f) => {
        const next = Math.max(0, f - 1);
        try {
          localStorage.setItem(FRUITS_KEY, String(next));
        } catch {
          /* 忽略 */
        }
        return next;
      });
      addCareTo(id);
      setFeedTick((prev) => ({ ...prev, [id]: Date.now() }));
    },
    [fruits, addCareTo],
  );

  const pending = useRef<Promise<void> | null>(null);

  const [clientKey] = useState(() => {
    try {
      const saved = localStorage.getItem(CLIENT_KEY);
      if (saved) return saved;
      const fresh = `bb_${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem(CLIENT_KEY, fresh);
      return fresh;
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
    staleTime: 60_000,
  });

  const drawCounts = useMemo(
    () => Object.fromEntries((mineData?.items ?? []).map((item) => [item.sprite_id, item.draws])),
    [mineData],
  );
  const careMap = useMemo(() => loadCareMap(), [careVersion]);
  const shinySet = useMemo(() => loadShinySet(), [round, evoVersion]);

  const growthOfId = useCallback(
    (id: string) => growthOf(drawCounts[id] ?? 1, careMap[id]?.total ?? careOf(id)),
    [drawCounts, careMap],
  );

  const evoStateOf = useCallback(
    (id: string) => {
      void evoVersion;
      return resolveEvoState(id, growthOfId(id));
    },
    [growthOfId, evoVersion],
  );

  useEffect(() => {
    writeParty(party);
  }, [party]);

  const summon = useCallback((id: string) => {
    setParty((prev) => {
      writeGarden(readGarden().filter((x) => x !== id));
      setGardenIds(readGarden().filter(isKnownId));
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      return [...prev, id].slice(-PARTY_MAX);
    });
  }, []);

  const placeGarden = useCallback((id: string) => {
    const { garden } = toggleGarden(id);
    setGardenIds(garden.filter(isKnownId));
    setParty((prev) => (garden.includes(id) ? prev.filter((x) => x !== id) : prev));
  }, []);

  const handleCheckin = useCallback(() => {
    const result = doCheckin();
    setCheckin(readCheckin());
    setFruits(getFruits());
    if (!result.ok) setNotice("今天已经打过卡啦，明天再来～");
  }, []);

  const checked = checkedInToday();

  useEffect(() => {
    setParty((prev) => {
      if (prev.length > 0) return prev;
      const owned = readMine().filter((id) => isKnownId(id) && !readGarden().includes(id));
      if (owned.length === 0) return prev;
      return owned.slice(0, 2);
    });
  }, []);

  const { data: initialStats } = useQuery({
    queryKey: ["blindbox-stats"],
    queryFn: async () => (await api.get<BlindboxStats>("/blindbox/stats")).data,
    retry: 0,
    staleTime: 30_000,
  });

  const stats = liveStats ?? initialStats ?? null;
  const collected = useMemo(
    () => (stats?.collected ?? []).filter((id) => Boolean(spiritById(id))).length,
    [stats?.collected],
  );
  const myUnlockedCount = useMemo(() => {
    void evoVersion;
    return unlockedDexSet(mine).size;
  }, [mine, evoVersion]);

  const remember = useCallback((ids: string[]) => {
    rememberOwned(ids);
    setMine(readMine().filter(isKnownId));
  }, []);

  const mergeParty = useCallback((ids: string[]) => {
    setParty((prev) => {
      const additions = ids.filter((id) => !prev.includes(id) && !readGarden().includes(id));
      if (additions.length === 0) return prev;
      return [...prev, ...additions].slice(0, PARTY_MAX);
    });
  }, []);

  const runDraw = useCallback(() => {
    const activeSeries = universe === "digimon" ? digiSeries : series;
    const task = (async () => {
      setNotice("");
      try {
        const resp = await api.post<DrawResponse>(
          "/blindbox/draw",
          { client_key: clientKey, series: activeSeries },
          { headers: { "X-Client-Key": clientKey }, timeout: 7_000 },
        );
        const payload = resp.data;
        const views = toViews(payload.cards);

        if (views.length === 0) {
          throw new Error("服务端返回的精灵 id 无法识别");
        }

        setLiveStats(payload.stats);
        setRemaining(payload.remaining);
        setNight(payload.night);
        setOffline(false);
        setCards(views);
        remember(views.map((view) => view.id));
        mergeParty(views.map((view) => view.id));
        gainBagRewards();
      } catch (error) {
        const status = isAxiosError(error) ? error.response?.status : undefined;
        if (status === 429) {
          setNotice(errMessage(error));
          setCards([]);
          return;
        }
        setOffline(true);
        setNotice("后端连不上，这袋是本地抽的（没记账）");
        const local =
          universe === "digimon"
            ? drawDigimonLocally(digiSeries)
            : drawLocally(new Date().getHours() >= 20 || new Date().getHours() < 4, series);
        const views = toViews(local.map((c) => ({ sprite_id: c.spriteId, rarity: c.rarity })));
        setCards(views);
        remember(views.map((view) => view.id));
        mergeParty(views.map((view) => view.id));
        gainBagRewards();
      }
    })();

    pending.current = task;
  }, [clientKey, universe, series, digiSeries, remember, mergeParty, gainBagRewards]);

  const handleRipped = useCallback(() => {
    setPhase("cards");
  }, []);

  const handleOpen = useCallback((index: number) => {
    setOpened((prev) => {
      if (prev.has(index)) return prev;
      const next = new Set(prev);
      next.add(index);
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setPhase("bag");
    setCards([]);
    setOpened(new Set());
    setNotice("");
    setRemaining(null);
    setRound((value) => value + 1);
  }, []);

  const allOpen = cards.length > 0 && opened.size >= cards.length;

  const groundRef = useRef<HTMLDivElement>(null);
  const [groundBounds, setGroundBounds] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = groundRef.current;
    if (!el || phase !== "cards" || !allOpen) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      setGroundBounds({ w: rect.width, h: rect.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [phase, allOpen]);

  const step =
    phase === "bag"
      ? `STEP 1 · 划开${universe === "digimon" ? activeDigiMeta.cn : `${activeSeriesMeta.region}卡包`}`
      : allOpen
        ? "全部收齐"
        : "STEP 2 · 撕开封条";

  /* 羁绊：队伍里拥有相同属性的两只互相打招呼 */
  const bondPair = useMemo(() => {
    const seen = new Map<string, number>();
    for (let i = 0; i < party.length; i++) {
      const st = evoStateOf(party[i]);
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
    const t = window.setInterval(() => setBondTick((v) => v + 1), 13_000);
    return () => window.clearInterval(t);
  }, [bondPair]);

  /* 宝可梦蛋：每 3 袋一颗，摸 8 次破壳 */
  const eggActive = bags > 0 && bags % 3 === 0 && eggDoneAt !== bags;
  const hatchEgg = useCallback(() => {
    const pool = mine.length > 0 ? mine : party;
    const id = pool[Math.floor(Math.random() * pool.length)];
    setHatchShow(id ?? null);
    setEggDoneAt(bags);
    setEggTaps(0);
    window.setTimeout(() => setHatchShow(null), 2400);
  }, [mine, party, bags]);

  const tapEgg = useCallback(() => {
    setEggTaps((t) => {
      if (t + 1 >= 8) {
        hatchEgg();
        return 0;
      }
      return t + 1;
    });
  }, [hatchEgg]);

  /* 确认进化（单线或分歧进化分支选择） */
  const confirmEvolve = useCallback((rootId: string, targetDexId: number) => {
    evolveChainTo(rootId, targetDexId);
    setEvoVersion((v) => v + 1);
    setEvolveModalRootId(null);
  }, []);

  const evolveModalState = evolveModalRootId ? evoStateOf(evolveModalRootId) : null;

  return (
    <div className="bb-scene">
      <div className="bb-dots" aria-hidden />
      <div className="bb-rays" aria-hidden />
      <div className="bb-grain" aria-hidden />

      <div className="bb-topbar">
        <div className="bb-brand">
          {universe === "digimon" ? (
            <>数码宝贝盲袋 <b>DIGI PACK</b></>
          ) : (
            <>宝可梦盲袋 <b>POKÉ PACK</b></>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {night && <span className="bb-night">夜行时段 · 稀有权重上调</span>}
          <span className="bb-checkin" onClick={checked ? undefined : handleCheckin} role={checked ? undefined : "button"}>
            <i>🍎 {fruits}</i>
            <b className={checked ? "is-done" : ""}>{checked ? `已打卡 ${checkin.streak}天` : "打卡领树果"}</b>
          </span>
          <button type="button" className="bb-warehouse-btn" onClick={() => setWarehouseOpen(true)}>
            电脑箱 ({mine.length})
          </button>
          <Link to="/dex" className="bb-warehouse-btn">
            图鉴 ({myUnlockedCount}/{ALL_POKEMON.length})
          </Link>
          <span className="bb-step">{step}</span>
        </div>
      </div>

      {/* 双宇宙切换胶囊 + 系列卡包选择栏（拆袋阶段展示） */}
      {phase === "bag" && (
        <>
          <div className="dex-universe-bar is-compact" role="tablist" aria-label="盲袋宇宙切换">
            <button
              type="button"
              role="tab"
              aria-selected={universe === "pokemon"}
              className={cn("dex-universe-pill", universe === "pokemon" && "is-on is-pk")}
              onClick={() => setUniverse("pokemon")}
            >
              🔴 宝可梦盲袋 <small>1,025 只</small>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={universe === "digimon"}
              className={cn("dex-universe-pill", universe === "digimon" && "is-on is-dm")}
              onClick={() => setUniverse("digimon")}
            >
              🔵 数码宝贝盲袋 <small>{ALL_DIGIMON.length} 只</small>
            </button>
          </div>

          {universe === "pokemon" ? (
            <div className="bb-series-bar" role="tablist" aria-label="选择宝可梦系列卡包">
              {SERIES_LIST.map((s) => {
                const on = s.id === series;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    className={cn("bb-series-pill", on && "is-on")}
                    style={on ? { borderColor: s.accent, background: `${s.accent}18`, color: s.accent } : undefined}
                    onClick={() => setSeries(s.id)}
                  >
                    <PetIcon dexId={s.mascotId} className="bb-series-icon" />
                    <span>{s.region}</span>
                    <small>{s.gen === 0 ? "全9代" : `Gen${s.gen}`}</small>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="bb-series-bar" role="tablist" aria-label="选择数码宝贝系列卡包">
              {DIGIMON_SERIES_LIST.map((s) => {
                const on = s.id === digiSeries;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    className={cn("bb-series-pill", on && "is-on")}
                    style={on ? { borderColor: s.accent, background: `${s.accent}18`, color: s.accent } : undefined}
                    onClick={() => setDigiSeries(s.id)}
                  >
                    <img src={digimonArtUrl(s.mascotSlug)} alt="" className="bb-series-icon dm-thumb-img" />
                    <span>{s.cn}</span>
                    <small>{s.sub}</small>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {notice && (
        <p className="relative z-9 mx-auto mb-1 max-w-[520px] px-4 text-center text-xs text-muted-foreground">
          {notice}
        </p>
      )}

      <div className="bb-stage">
        {phase === "bag" ? (
          <TearBag
            key={`${round}-${universe}-${universe === "digimon" ? digiSeries : series}`}
            sub={
              universe === "digimon"
                ? `${activeDigiMeta.cn} · ${activeDigiMeta.sub} · 官方 ${ALL_DIGIMON.length} 只`
                : `${activeSeriesMeta.region}系列 · ${seriesChainCount} 条进化线 · ${activeSeriesMeta.range}`
            }
            hint="按住袋口，横向划开"
            onRipStart={runDraw}
            onRipped={handleRipped}
          />
        ) : (
          <div className={cn("bb-cards", cards.length > 0 && "is-in")}>
            {cards.length === 0 ? (
              <p className="text-sm text-muted-foreground">正在拆袋……</p>
            ) : (
              cards.map((card, index) => (
                <SpiritCard
                  key={`${card.id}-${index}`}
                  spirit={card.spirit}
                  digimon={card.digimon}
                  rarity={card.rarity}
                  index={index}
                  shiny={card.shiny}
                  open={opened.has(index)}
                  onOpen={() => handleOpen(index)}
                />
              ))
            )}
          </div>
        )}
      </div>

      {/* 动态放风草地 */}
      {phase === "cards" && allOpen && (
        <div className="bb-playground" ref={groundRef}>
          <span className="bb-ground-tip">
            放风草地 · 点击精灵释放原版招式/必杀技 · 拖拽互动 · 摸头/喂树果提升亲密度（树果 {fruits}）
          </span>
          <span className="bb-ground-line" aria-hidden />
          {party.map((id, index) => {
            if (isDigimonId(id)) {
              const dm = digimonById(id);
              if (!dm) return null;
              return (
                <InteractiveSpirit
                  key={id}
                  digimon={dm}
                  mode="ground"
                  seed={`${id}-${index}`}
                  size={92}
                  bounds={groundBounds}
                  x0={groundBounds ? groundBounds.w * (0.1 + (0.72 * (index + 0.5)) / Math.max(1, party.length)) : undefined}
                  spawnDelay={index * 130}
                  stageLabel={dm.name}
                  isFinal
                  careVersion={careVersion}
                  feedSignal={feedTick[id] ?? 0}
                  canFeed={fruits > 0}
                  onPoke={() => addCareTo(id)}
                  onFeed={() => feedFruit(id)}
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
                size={96}
                shiny={isShiny}
                bounds={groundBounds}
                x0={groundBounds ? groundBounds.w * (0.1 + (0.72 * (index + 0.5)) / Math.max(1, party.length)) : undefined}
                spawnDelay={index * 130}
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
                onPoke={() => addCareTo(id)}
                onFeed={() => feedFruit(id)}
                onEvolveClick={() => {
                  if (st.options.length === 1) {
                    confirmEvolve(id, st.options[0].target.dexId);
                  } else if (st.options.length > 1) {
                    setEvolveModalRootId(id);
                  }
                }}
              />
            );
          })}

          {eggActive && !hatchShow && (
            <button
              type="button"
              className={cn("bb-egg", eggTaps > 0 && `is-tap-${Math.min(eggTaps, 7)}`)}
              style={{ right: 14 }}
              onClick={tapEgg}
              title={`摸摸它（${eggTaps}/8）`}
              aria-label="宝可梦蛋"
            >
              <svg viewBox="0 0 40 48">
                <path
                  d="M20 4c9 0 15 9 15 20c0 11-7 19-15 19S5 35 5 24C5 13 11 4 20 4z"
                  fill="#f3ead8"
                  stroke="#6b5138"
                  strokeWidth="2.6"
                />
                <g stroke="#c9b48c" strokeWidth="1.8" fill="none">
                  <path d="M9 20q5 3 10 0t10 0" />
                  <path d="M12 30q4 3 8 0t8 0" />
                </g>
                {eggTaps >= 4 && <path d="M14 10l4 6-5 3" stroke="#6b5138" strokeWidth="2" fill="none" />}
                {eggTaps >= 6 && <path d="M26 14l-3 6 5 3" stroke="#6b5138" strokeWidth="2" fill="none" />}
              </svg>
              <i>{eggTaps}/8</i>
            </button>
          )}

          {hatchShow && (
            <div className="bb-hatch" aria-hidden>
              <span className="bb-hatch-flash" />
              <span className="bb-hatch-pet">
                <PetIcon id={hatchShow} animated />
              </span>
              <b>{spiritById(hatchShow)?.name ?? "???"} 破壳而出！</b>
            </div>
          )}
        </div>
      )}

      {/* 我的同行队列快捷栏 */}
      {phase === "cards" && mine.length > 0 && (
        <div className="bb-roster">
          <span className="bb-roster-title">我的宝可梦 · 点一只派出草地（同行最多 {PARTY_MAX} 只）</span>
          <div className="bb-roster-row">
            {mine.slice(0, 24).map((id) => {
              const active = party.includes(id);
              if (isDigimonId(id)) {
                const dm = digimonById(id);
                if (!dm) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    className={cn("bb-roster-cell", active && "is-active")}
                    onClick={() => summon(id)}
                    title={`${dm.name} (${dm.levelCn} · ${dm.attrCn})`}
                  >
                    <span className="bb-roster-sprite">
                      <img src={dm.imgUrl} alt={dm.name} className="dm-thumb-img" />
                    </span>
                    <i>{dm.name}</i>
                  </button>
                );
              }
              const st = evoStateOf(id);
              if (!st) return null;
              return (
                <button
                  key={id}
                  type="button"
                  className={cn("bb-roster-cell", active && "is-active")}
                  onClick={() => summon(id)}
                  title={`${st.pokemon.name} (${formatDexNo(st.pokemon.dexId)})`}
                >
                  <span className="bb-roster-sprite">
                    <PetIcon dexId={st.pokemon.dexId} />
                  </span>
                  <i>{st.pokemon.name}</i>
                </button>
              );
            })}
            {mine.length > 24 && (
              <button type="button" className="bb-roster-cell" onClick={() => setWarehouseOpen(true)}>
                <i>全部 {mine.length} 只…</i>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 全站集体进度条（轻量汇总 + 稀有度统计 + 直达 1025 全国图鉴） */}
      <div className="bb-side-panel">
        <div className="bb-recent">
          <span>全站已现世 {collected} / {BASE_CHAINS.length} 条进化线</span>
          {RARITY_ORDER.filter((rarity) => (stats?.by_rarity[rarity] ?? 0) > 0).map((rarity) => (
            <span key={rarity} className="bb-chip" data-r={rarity}>
              {RARITY[rarity].cn} {stats?.by_rarity[rarity]}
            </span>
          ))}
        </div>
      </div>

      <div className="bb-footer">
        <div className="bb-dex">
          全站已拆 <b>{stats?.total_bags ?? 0}</b> 袋 · 我的图鉴 <b>{myUnlockedCount}</b> / {ALL_POKEMON.length}
          {remaining !== null && <> · 今天还能拆 <b>{remaining}</b> 袋</>}
          {bags > 0 && <> · 我拆了 <b>{bags}</b> 袋（蛋进度 {bags % 3}/3）</>}
          {offline && <> · 离线</>}
          <span className="bb-credit">{ART_CREDIT}</span>
        </div>
        <button type="button" className="bb-again" onClick={reset} disabled={phase === "bag"}>
          {allOpen ? "再拆一袋" : phase === "bag" ? "先划开这袋" : "重来一袋"}
        </button>
      </div>

      {/* 分歧进化选择弹窗（如伊布 8 分支、拉鲁拉丝等） */}
      {evolveModalRootId && evolveModalState && evolveModalState.options.length > 0 && (
        <div className="bb-warehouse" role="dialog" aria-label="选择进化路线" onClick={() => setEvolveModalRootId(null)}>
          <div className="bb-evo-modal" onClick={(e) => e.stopPropagation()}>
            <div className="bb-warehouse-head">
              <b>✦ {evolveModalState.pokemon.name} 准备进化了！</b>
              <span>请选择你的进化分支</span>
              <button type="button" className="bb-warehouse-close" onClick={() => setEvolveModalRootId(null)}>✕</button>
            </div>
            <div className="bb-evo-options">
              {evolveModalState.options.map(({ edge, target }) => (
                <button
                  key={target.dexId}
                  type="button"
                  className="bb-evo-choice"
                  onClick={() => confirmEvolve(evolveModalRootId, target.dexId)}
                >
                  <PetIcon dexId={target.dexId} className="bb-evo-choice-img" />
                  <b>{target.name}</b>
                  <span className="bb-evo-choice-types">
                    {target.types.map((t) => (
                      <i key={t} style={{ background: TYPES[t].color }}>{TYPES[t].cn}</i>
                    ))}
                  </span>
                  <small>{edge.cond}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 宝可梦电脑箱（仓库） */}
      {warehouseOpen && (
        <div className="bb-warehouse" role="dialog" aria-label="宝可梦电脑箱" onClick={() => setWarehouseOpen(false)}>
          <div className="bb-warehouse-panel" onClick={(e) => e.stopPropagation()}>
            <div className="bb-warehouse-head">
              <b>宝可梦电脑箱</b>
              <span>
                已收服 {mine.length} 条进化线 · 草地 {party.length}/{PARTY_MAX} · 花园 {gardenIds.length}/{GARDEN_MAX}
              </span>
              <button type="button" className="bb-warehouse-close" onClick={() => setWarehouseOpen(false)}>✕</button>
            </div>
            <div className="bb-warehouse-grid">
              {mine.length === 0 && <p className="bb-wh-empty">还没有收服宝可梦，先去拆一袋吧～</p>}
              {mine.map((id) => {
                const inParty = party.includes(id);
                const inGarden = gardenIds.includes(id);
                if (isDigimonId(id)) {
                  const dm = digimonById(id);
                  if (!dm) return null;
                  return (
                    <div key={id} className="bb-wh-cell">
                      <span className="bb-wh-art">
                        <img src={dm.imgUrl} alt={dm.name} className="bb-sprite-img dm-thumb-img" />
                      </span>
                      <div className="bb-wh-info">
                        <b>
                          {dm.name}
                          <i>{formatDigimonNo(dm.no)}</i>
                        </b>
                        <em>
                          {RARITY[dm.rar].cn} · {DIGIMON_LEVELS[dm.level].cn} · {DIGIMON_ATTRS[dm.attr].cn}
                        </em>
                        <small>{dm.skills.slice(0, 2).join(" · ")}</small>
                      </div>
                      <div className="bb-wh-actions">
                        <button type="button" className={inParty ? "is-on" : ""} onClick={() => summon(id)}>
                          {inParty ? "收回" : "放草地"}
                        </button>
                        <button type="button" className={inGarden ? "is-on" : ""} onClick={() => placeGarden(id)}>
                          {inGarden ? "出花园" : "放花园"}
                        </button>
                      </div>
                    </div>
                  );
                }
                const st = evoStateOf(id);
                if (!st) return null;
                const p = st.pokemon;
                const genMeta = SERIES_BY_GEN[p.gen];
                return (
                  <div key={id} className="bb-wh-cell">
                    <span className="bb-wh-art">
                      <PetIcon dexId={p.dexId} shiny={shinySet.has(p.dexId) || shinySet.has(p.root)} />
                    </span>
                    <div className="bb-wh-info">
                      <b>
                        {p.name}
                        <i>{formatDexNo(p.dexId)}</i>
                      </b>
                      <em>
                        {RARITY[p.rar].cn} · {p.types.map((t) => TYPES[t].cn).join("/")} · {genMeta?.region ?? ""}
                      </em>
                      <span className="bb-wh-grow">
                        <i style={{ width: `${st.progress}%` }} />
                      </span>
                      <small>
                        {p.moves.slice(0, 2).map((mv) => mv.name).join(" · ")}
                      </small>
                    </div>
                    <div className="bb-wh-actions">
                      {st.canEvolve && (
                        <button
                          type="button"
                          className="is-on"
                          onClick={() => {
                            if (st.options.length === 1) confirmEvolve(id, st.options[0].target.dexId);
                            else setEvolveModalRootId(id);
                          }}
                        >
                          ✦ 进化
                        </button>
                      )}
                      <button type="button" className={inParty ? "is-on" : ""} onClick={() => summon(id)}>
                        {inParty ? "收回" : "放草地"}
                      </button>
                      <button type="button" className={inGarden ? "is-on" : ""} onClick={() => placeGarden(id)}>
                        {inGarden ? "出花园" : "放花园"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
