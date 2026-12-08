import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Link } from "react-router-dom";

import { BlindBox3D } from "@/components/blindbag/BlindBox3D";
import { CapsuleReveal } from "@/components/blindbag/CapsuleReveal";
import { GachaCutscene, cutsceneTierOf, type CutsceneTier } from "@/components/blindbag/GachaCutscene";
import { PetIcon } from "@/components/blindbag/PetIcon";
import { PetSanctuary } from "@/components/blindbag/PetSanctuary";
import { ART_CREDIT, artworkUrl } from "@/lib/blindbag/art";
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
  type ActiveEvoState,
} from "@/lib/blindbag/evolution";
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
    if (!spirit) continue;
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
  const [sanctuaryFull, setSanctuaryFull] = useState(false);

  const [phase, setPhase] = useState<"box" | "cutscene" | "cards">("box");
  const [cutsceneTier, setCutsceneTier] = useState<CutsceneTier>("normal");
  const [drawing, setDrawing] = useState(false);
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
    (id: string): ActiveEvoState | null => {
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
      return owned.slice(0, 4);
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

  /* 开启 3D 盲盒：先向后端抽卡，随后根据最高稀有度播放全屏「出金 / 出彩」演出 */
  const handleOpenBox = useCallback(async () => {
    if (drawing) return;
    setDrawing(true);
    setNotice("");
    const activeSeries = universe === "digimon" ? digiSeries : series;

    let views: CardView[] = [];
    try {
      const resp = await api.post<DrawResponse>(
        "/blindbox/draw",
        { client_key: clientKey, series: activeSeries },
        { headers: { "X-Client-Key": clientKey }, timeout: 7_000 },
      );
      const payload = resp.data;
      views = toViews(payload.cards);
      if (views.length === 0) throw new Error("无法识别返回的精灵");

      setLiveStats(payload.stats);
      setRemaining(payload.remaining);
      setNight(payload.night);
      setOffline(false);
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (status === 429) {
        setNotice(errMessage(error));
        setDrawing(false);
        return;
      }
      setOffline(true);
      setNotice("后端连不上，本盒为本地试抽（不记账）");
      const local =
        universe === "digimon"
          ? drawDigimonLocally(digiSeries)
          : drawLocally(new Date().getHours() >= 20 || new Date().getHours() < 4, series);
      views = toViews(local.map((c) => ({ sprite_id: c.spriteId, rarity: c.rarity })));
    }

    setCards(views);
    setOpened(new Set());
    remember(views.map((v) => v.id));
    mergeParty(views.map((v) => v.id));
    gainBagRewards();

    const tier = cutsceneTierOf(
      views.map((v) => v.rarity),
      views.some((v) => v.shiny),
    );
    setCutsceneTier(tier);
    setPhase("cutscene");
    setDrawing(false);
  }, [drawing, universe, digiSeries, series, clientKey, remember, mergeParty, gainBagRewards]);

  const handleCutsceneDone = useCallback(() => {
    setPhase("cards");
  }, []);

  const handleOpenCard = useCallback((index: number) => {
    setOpened((prev) => {
      if (prev.has(index)) return prev;
      const next = new Set(prev);
      next.add(index);
      return next;
    });
  }, []);

  const openAllCards = useCallback(() => {
    setOpened(new Set(cards.map((_, i) => i)));
  }, [cards]);

  const resetToBox = useCallback(() => {
    setPhase("box");
    setCards([]);
    setOpened(new Set());
    setNotice("");
    setRound((v) => v + 1);
  }, []);

  const confirmEvolve = useCallback((rootId: string, targetDexId: number) => {
    evolveChainTo(rootId, targetDexId);
    setEvoVersion((v) => v + 1);
    setEvolveModalRootId(null);
  }, []);

  const evolveModalState = evolveModalRootId ? evoStateOf(evolveModalRootId) : null;

  return (
    <div className={cn("bb-scene", sanctuaryFull && "is-sanctuary-full")}>
      <div className="bb-dots" aria-hidden />
      <div className="bb-rays" aria-hidden />
      <div className="bb-grain" aria-hidden />

      {/* 全屏「出金 / 出彩」电影级 Canvas 演出 */}
      {phase === "cutscene" && <GachaCutscene tier={cutsceneTier} onDone={handleCutsceneDone} />}

      {/* 顶部控制条 */}
      <div className="bb-topbar">
        <div className="flex flex-wrap items-center gap-2">
          <div className="bb-brand">
            {universe === "digimon" ? (
              <>数码宝贝盲盒 <b>DIGI BOX</b></>
            ) : (
              <>宝可梦盲盒 <b>POKÉ BOX</b></>
            )}
          </div>
          <div className="bx-mode-switch" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={!sanctuaryFull}
              className={cn(!sanctuaryFull && "is-on")}
              onClick={() => setSanctuaryFull(false)}
            >
              🎁 盲盒抽卡台
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sanctuaryFull}
              className={cn(sanctuaryFull && "is-on")}
              onClick={() => setSanctuaryFull(true)}
            >
              🌿 全屏大牧场
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {night && <span className="bb-night">夜行时段 · 出金概率 UP</span>}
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
        </div>
      </div>

      {/* ===== 上区：3D 潮玩盲盒抽卡台（全屏牧场模式下折叠） ===== */}
      {!sanctuaryFull && (
        <section className="bx-draw-zone" aria-label="盲盒抽卡舞台">
          {/* 双宇宙切换 + 系列主题卡包栏 */}
          {phase === "box" && (
            <>
              <div className="dex-universe-bar is-compact" role="tablist" aria-label="盲盒宇宙切换">
                <button
                  type="button"
                  role="tab"
                  aria-selected={universe === "pokemon"}
                  className={cn("dex-universe-pill", universe === "pokemon" && "is-on is-pk")}
                  onClick={() => setUniverse("pokemon")}
                >
                  🔴 宝可梦盲盒 <small>1,025 只</small>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={universe === "digimon"}
                  className={cn("dex-universe-pill", universe === "digimon" && "is-on is-dm")}
                  onClick={() => setUniverse("digimon")}
                >
                  🔵 数码宝贝盲盒 <small>{ALL_DIGIMON.length} 只</small>
                </button>
              </div>

              {universe === "pokemon" ? (
                <div className="bb-series-bar" role="tablist" aria-label="选择宝可梦系列盲盒">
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
                <div className="bb-series-bar" role="tablist" aria-label="选择数码宝贝系列盲盒">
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

          <div className="bb-stage is-compact">
            {phase === "box" ? (
              <BlindBox3D
                key={`${round}-${universe}-${universe === "digimon" ? digiSeries : series}`}
                universe={universe}
                title={universe === "digimon" ? activeDigiMeta.cn : `${activeSeriesMeta.region}系列`}
                sub={
                  universe === "digimon"
                    ? `${activeDigiMeta.sub} · 官方 ${ALL_DIGIMON.length} 只`
                    : `${seriesChainCount} 条进化线 · ${activeSeriesMeta.range}`
                }
                accent={universe === "digimon" ? activeDigiMeta.accent : activeSeriesMeta.accent}
                mascotUrl={
                  universe === "digimon"
                    ? digimonArtUrl(activeDigiMeta.mascotSlug)
                    : artworkUrl(activeSeriesMeta.mascotId)
                }
                busy={drawing}
                onOpenBox={() => void handleOpenBox()}
              />
            ) : (
              <CapsuleReveal
                items={cards}
                opened={opened}
                onOpenOne={handleOpenCard}
                onOpenAll={openAllCards}
                onReset={resetToBox}
              />
            )}
          </div>
        </section>
      )}

      {/* ===== 下区：宽屏生态大牧场（常驻可见，永不消失！最多 8 只自由漫步 + 抛树果 + 切磋对招） ===== */}
      <PetSanctuary
        party={party}
        fruits={fruits}
        fullscreen={sanctuaryFull}
        onToggleFullscreen={() => setSanctuaryFull((v) => !v)}
        evoStateOf={evoStateOf}
        shinySet={shinySet}
        careVersion={careVersion}
        feedTick={feedTick}
        onPoke={addCareTo}
        onFeed={feedFruit}
        onEvolveClick={(id, st) => {
          if (st.options.length === 1) confirmEvolve(id, st.options[0].target.dexId);
          else if (st.options.length > 1) setEvolveModalRootId(id);
        }}
        onOpenWarehouse={() => setWarehouseOpen(true)}
      />

      {/* 底部轻量统计栏 */}
      <div className="bb-footer">
        <div className="bb-dex">
          全站已拆 <b>{stats?.total_bags ?? 0}</b> 盒 · 宝可梦已现世 <b>{collected}</b> / {BASE_CHAINS.length}
          {RARITY_ORDER.filter((r) => (stats?.by_rarity[r] ?? 0) > 0).map((r) => (
            <span key={r} className="bb-chip ml-1.5" data-r={r}>
              {RARITY[r].cn} {stats?.by_rarity[r]}
            </span>
          ))}
          {remaining !== null && <> · 今日还能抽 <b>{remaining}</b> 盒</>}
          {bags > 0 && <> · 我已抽 <b>{bags}</b> 盒</>}
          {offline && <> · 离线</>}
          <span className="bb-credit">{ART_CREDIT}</span>
        </div>
      </div>

      {/* 分歧进化选择弹窗 */}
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

      {/* 电脑箱（仓库） */}
      {warehouseOpen && (
        <div className="bb-warehouse" role="dialog" aria-label="宠物电脑箱" onClick={() => setWarehouseOpen(false)}>
          <div className="bb-warehouse-panel" onClick={(e) => e.stopPropagation()}>
            <div className="bb-warehouse-head">
              <b>宠物电脑箱</b>
              <span>
                已收服 {mine.length} 只 · 牧场 {party.length}/{PARTY_MAX} · 花园 {gardenIds.length}/{GARDEN_MAX}
              </span>
              <button type="button" className="bb-warehouse-close" onClick={() => setWarehouseOpen(false)}>✕</button>
            </div>
            <div className="bb-warehouse-grid">
              {mine.length === 0 && <p className="bb-wh-empty">还没有收服宠物，先开一盒盲盒吧～</p>}
              {mine.map((id) => {
                const inParty = party.includes(id);
                const inGarden = gardenIds.includes(id);
                if (isDigimonId(id)) {
                  const dm = digimonById(id);
                  if (!dm) return null;
                  return (
                    <div key={id} className="bb-wh-cell">
                      <span className="bb-wh-art">
                        <img
                          src={dm.imgUrl}
                          alt={dm.name}
                          className={cn("bb-sprite-img", dm.has3d ? "dm-3d-img" : "dm-thumb-img dm-blend")}
                        />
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
                          {inParty ? "收回" : "进牧场"}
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
                      <small>{p.moves.slice(0, 2).map((mv) => mv.name).join(" · ")}</small>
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
                        {inParty ? "收回" : "进牧场"}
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
