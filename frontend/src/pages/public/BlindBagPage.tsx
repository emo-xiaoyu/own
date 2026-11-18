import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";

import { InteractiveSpirit } from "@/components/blindbag/InteractiveSpirit";
import { PetIcon } from "@/components/blindbag/PetIcon";
import { SpiritCard } from "@/components/blindbag/SpiritCard";
import { TearBag } from "@/components/blindbag/TearBag";
import { stageArt } from "@/lib/blindbag/art";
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
import { addCare, careOf, growthOf, growthProgress, loadCareMap, stageOf, stageName, stageSpirit, STAGE_DEFS, type StageNo } from "@/lib/blindbag/evolution";
import { drawLocally } from "@/lib/blindbag/gacha";
import { SPIRITS, spiritById } from "@/lib/blindbag/spirits";
import { BODY_PLAN, RARITY, RARITY_ORDER, TYPES, type Move, type Rarity, type Spirit } from "@/lib/blindbag/types";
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
  spirit: Spirit;
  rarity: Rarity;
  /** 异色闪光（1/32，前端演出层判定） */
  shiny: boolean;
}

const BAGS_KEY = "greenhouse-blindbag-bags";

function readBagCount(): number {
  try {
    return Number(localStorage.getItem(BAGS_KEY) ?? 0) || 0;
  } catch {
    return 0;
  }
}

const CLIENT_KEY = "greenhouse-blindbag-client";
const FRUITS_KEY = "greenhouse-fruits";

function toViews(list: DrawCardPayload[]): CardView[] {
  const views: CardView[] = [];
  for (const item of list) {
    const spirit = spiritById(item.sprite_id);
    if (!spirit) {
      // 前后端 id 漂移时宁可少一张，也别画错精灵
      console.warn(`[blindbag] 未知精灵 id: ${item.sprite_id}`);
      continue;
    }
    views.push({ spirit, rarity: item.rarity, shiny: Math.random() < 1 / 32 });
  }
  return views;
}

export function BlindBagPage() {
  const [phase, setPhase] = useState<"bag" | "cards">("bag");
  const [round, setRound] = useState(0);
  const [cards, setCards] = useState<CardView[]>([]);
  const [opened, setOpened] = useState<Set<number>>(() => new Set());
  const [liveStats, setLiveStats] = useState<BlindboxStats | null>(null);
  const [notice, setNotice] = useState("");
  const [offline, setOffline] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [night, setNight] = useState(false);
  const [mine, setMine] = useState<string[]>(readMine);
  const [party, setParty] = useState<string[]>(readParty);
  const [careVersion, setCareVersion] = useState(0);
  /** 袋里附赠的园果（喂养道具） */
  const [fruits, setFruits] = useState<number>(getFruits);
  /** 喂果信号：id → 时间戳，触发对应宠物的吃果反应 */
  const [feedTick, setFeedTick] = useState<Record<string, number>>({});
  /** 蛋：每拆 3 袋得一颗，摸满 8 次破壳 */
  const [bags, setBags] = useState(readBagCount);
  const [eggTaps, setEggTaps] = useState(0);
  const [eggDoneAt, setEggDoneAt] = useState(0);
  const [hatchShow, setHatchShow] = useState<string | null>(null);
  /** 羁绊问候节拍 */
  const [bondTick, setBondTick] = useState(0);
  /** 仓库弹窗 */
  const [warehouseOpen, setWarehouseOpen] = useState(false);
  /** 花园放养名单（与首页共享 localStorage） */
  const [gardenIds, setGardenIds] = useState<string[]>(readGarden);
  /** 打卡状态（streak/total 变化时刷新 UI） */
  const [checkin, setCheckin] = useState(readCheckin);

  /** 摸头亲密度（localStorage，每天每只上限 3） */
  const addCareTo = useCallback((id: string) => {
    addCare(id);
    setCareVersion((v) => v + 1);
  }, []);

  /** 拆袋奖励：袋数 +1，附赠一颗园果；每 3 袋的袋数会孵出一颗蛋 */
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

  /** 喂果：消耗一颗园果 → 亲密度 + 吃果反应 */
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

  /* 服务器端抽卡历史：每只精灵抽到几次（养成值的重要来源） */
  const { data: mineData } = useQuery({
    queryKey: ["blindbox-mine", clientKey],
    queryFn: async () =>
      (
        await api.get<{ items: MineItem[] }>("/blindbox/mine", {
          headers: { "X-Client-Key": clientKey },
          timeout: 7_000, // 后端挂了别挂着：快些走离线兜底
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

  /** 某精灵的当前形态：由养成值决定 */
  const stageOfId = useCallback(
    (id: string): StageNo => stageOf(growthOf(drawCounts[id] ?? 0, careMap[id]?.total ?? careOf(id))),
    [drawCounts, careMap],
  );
  const growthOfId = useCallback(
    (id: string) => growthOf(drawCounts[id] ?? 0, careMap[id]?.total ?? careOf(id)),
    [drawCounts, careMap],
  );

  /* 队伍持久化 */
  useEffect(() => {
    writeParty(party);
  }, [party]);

  /** 放出 / 收回（队伍满时先挤掉最旧的一只） */
  const summon = useCallback((id: string) => {
    setParty((prev) => {
      writeGarden(readGarden().filter((x) => x !== id)); // 一只宠物同一时间只在一处
      setGardenIds(readGarden());
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      return [...prev, id].slice(-PARTY_MAX);
    });
  }, []);

  /** 放进 / 收出花园（从队伍移除，避免一处重复出现） */
  const placeGarden = useCallback((id: string) => {
    const { garden } = toggleGarden(id);
    setGardenIds(garden);
    setParty((prev) => (garden.includes(id) ? prev.filter((x) => x !== id) : prev));
  }, []);

  /* ---------- 每日打卡 ---------- */
  const handleCheckin = useCallback(() => {
    const result = doCheckin();
    setCheckin(readCheckin());
    setFruits(getFruits());
    if (!result.ok) setNotice("今天已经打过卡啦，明天再来～");
  }, []);

  const checked = checkedInToday();

  /* 首次进来：历史抽到过的精灵自动放两只出来陪你 */
  useEffect(() => {
    setParty((prev) => {
      if (prev.length > 0) return prev;
      const owned = readMine().filter((id) => !readGarden().includes(id));
      if (owned.length === 0) return prev;
      return owned.slice(0, 2);
    });
  }, []);


  // 进来先看一眼全站进度：即使不拆袋，也能看到这个站被拆到什么程度
  const { data: initialStats } = useQuery({
    queryKey: ["blindbox-stats"],
    queryFn: async () => (await api.get<BlindboxStats>("/blindbox/stats")).data,
    retry: 0,
    staleTime: 30_000,
  });

  const stats = liveStats ?? initialStats ?? null;
  const collected = stats?.collected.length ?? 0;

  const remember = useCallback((ids: string[]) => {
    rememberOwned(ids);
    setMine(readMine());
  }, []);

  /** 抽到的新精灵自动入队（有空位才进；老队伍不动，宠物是持久的） */
  const mergeParty = useCallback((ids: string[]) => {
    setParty((prev) => {
      const additions = ids.filter((id) => !prev.includes(id) && !readGarden().includes(id));
      if (additions.length === 0) return prev;
      return [...prev, ...additions].slice(0, PARTY_MAX);
    });
  }, []);

  /** 撕到底的瞬间调用——随机数在服务端算 */
  const runDraw = useCallback(() => {
    const task = (async () => {
      setNotice("");
      try {
        const resp = await api.post<DrawResponse>(
          "/blindbox/draw",
          { client_key: clientKey },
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
        remember(views.map((view) => view.spirit.id));
        mergeParty(views.map((view) => view.spirit.id));
        gainBagRewards();
      } catch (error) {
        const status = isAxiosError(error) ? error.response?.status : undefined;

        if (status === 429) {
          setNotice(errMessage(error));
          setCards([]);
          return;
        }

        // 后端没起或网络断了，别把彩蛋变成死路：本地按同一套权重兜底
        setOffline(true);
        setNotice("后端连不上，这袋是本地抽的（没记账）");
        const local = drawLocally(new Date().getHours() >= 20 || new Date().getHours() < 4);
        const views = local
          .map((card) => {
            const spirit = spiritById(card.spriteId);
            return spirit ? { spirit, rarity: card.rarity } : null;
          })
          .filter((view): view is CardView => view !== null);
        setCards(views);
        remember(views.map((view) => view.spirit.id));
        mergeParty(views.map((view) => view.spirit.id));
        gainBagRewards();
      }
    })();

    pending.current = task;
  }, [clientKey, remember]);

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

  /* 放风草地：全部撕开后精灵跳出来，可以拖着甩 */
  const groundRef = useRef<HTMLDivElement>(null);
  const [groundBounds, setGroundBounds] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    // 草地挂载后才有尺寸：等 allOpen 时再测量 + 监听尺寸变化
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
    phase === "bag" ? "STEP 1 · 划开袋口" : allOpen ? "全部收齐" : "STEP 2 · 撕开封条";

  /* ---------- 羁绊：队伍里同属性的一对，隔一阵互相打招呼 ---------- */
  const bondPair = useMemo(() => {
    const seen = new Map<string, number>();
    for (let i = 0; i < party.length; i++) {
      const s = spiritById(party[i]);
      if (!s) continue;
      const prev = seen.get(s.type);
      if (prev !== undefined) return [prev, i] as const;
      seen.set(s.type, i);
    }
    return null;
  }, [party]);

  useEffect(() => {
    if (!bondPair) return;
    const t = window.setInterval(() => setBondTick((v) => v + 1), 13_000);
    return () => window.clearInterval(t);
  }, [bondPair]);

  /* ---------- 蛋：3 袋一颗，摸 8 次破壳 ---------- */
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

  return (
    <div className="bb-scene">
      <div className="bb-dots" aria-hidden />
      <div className="bb-rays" aria-hidden />
      <div className="bb-grain" aria-hidden />

      <div className="bb-topbar">
        <div className="bb-brand">
          盲袋 <b>SURPRISE</b>
        </div>
        <div className="flex items-center gap-2">
          {night && <span className="bb-night">夜行时段 · 稀有权重上调</span>}
          <span className="bb-checkin" onClick={checked ? undefined : handleCheckin} role={checked ? undefined : "button"}>
            <i>🍎 {fruits}</i>
            <b className={checked ? "is-done" : ""}>{checked ? `已打卡 ${checkin.streak}天` : "打卡领果"}</b>
          </span>
          <button type="button" className="bb-warehouse-btn" onClick={() => setWarehouseOpen(true)}>
            仓库
          </button>
          <span className="bb-step">{step}</span>
        </div>
      </div>

      {notice && (
        <p className="relative z-9 mx-auto mb-1 max-w-[520px] px-4 text-center text-xs text-muted-foreground">
          {notice}
        </p>
      )}

      <div className="bb-stage">
        {phase === "bag" ? (
          <TearBag
            key={round}
            sub={`${SPIRITS.length} 只精灵 · 全站已现世 ${collected}`}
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
                  key={`${card.spirit.id}-${index}`}
                  spirit={card.spirit}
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

      {/* 放风草地：队伍里的精灵站在这里，拖着甩会变表情，摸头加亲密度会进化，还能放招 */}
      {phase === "cards" && allOpen && (
        <div className="bb-playground" ref={groundRef}>
          <span className="bb-ground-tip">
            放风时间 · 拖着甩/摸摸头进化 · 头顶按钮放技能 · 园果喂食（库存 {fruits}）
          </span>
          <span className="bb-ground-line" aria-hidden />
          {party.map((id, index) => {
            const base = spiritById(id);
            if (!base) return null;
            const st = stageOfId(id);
            const spirit = stageSpirit(base, st);
            const inBond = bondPair ? bondPair.includes(index) : false;
            return (
              <InteractiveSpirit
                key={id}
                spirit={spirit}
                mode="ground"
                seed={`${id}-${index}`}
                size={92}
                stage={st}
                bounds={groundBounds}
                x0={groundBounds ? groundBounds.w * (0.1 + (0.72 * (index + 0.5)) / Math.max(1, party.length)) : undefined}
                spawnDelay={index * 130}
                stageKey={st}
                stageLabel={STAGE_DEFS[st].cn}
                growthPct={growthProgress(growthOfId(id))}
                celebrateName={stageName(base, st)}
                careVersion={careVersion}
                bondTick={inBond ? bondTick : 0}
                bondDir={bondPair && bondPair[0] === index ? -1 : 1}
                feedSignal={feedTick[id] ?? 0}
                canFeed={fruits > 0}
                onPoke={() => addCareTo(id)}
                onFeed={() => feedFruit(id)}
              />
            );
          })}

          {/* 蛋：每拆 3 袋出现一颗，摸 8 次破壳 */}
          {eggActive && !hatchShow && (
            <button
              type="button"
              className={cn("bb-egg", eggTaps > 0 && `is-tap-${Math.min(eggTaps, 7)}`)}
              style={{ right: 14 }}
              onClick={tapEgg}
              title={`摸摸它（${eggTaps}/8）`}
              aria-label="精灵蛋"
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

          {/* 破壳演出 */}
          {hatchShow && (
            <div className="bb-hatch" aria-hidden>
              <span className="bb-hatch-flash" />
              <span className="bb-hatch-pet">
                <PetIcon id={hatchShow} stage={0} />
              </span>
              <b>{spiritById(hatchShow)?.name ?? "???"} 破壳而出！</b>
            </div>
          )}
        </div>
      )}

      {/* 我的精灵花名册：历史抽到过的都在这里，点一只放出来 */}
      {phase === "cards" && mine.length > 0 && (
        <div className="bb-roster">
          <span className="bb-roster-title">我的精灵 · 点一只放出来（队伍最多 {PARTY_MAX} 只）</span>
          <div className="bb-roster-row">
            {mine.map((id) => {
              const base = spiritById(id);
              if (!base) return null;
              const st = stageOfId(id);
              const active = party.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  className={cn("bb-roster-cell", active && "is-active")}
                  onClick={() => summon(id)}
                  title={`${stageName(base, st)} · ${STAGE_DEFS[st].cn}`}
                >
                  <span className="bb-roster-sprite">
                    <PetIcon id={id} stage={st} />
                  </span>
                  <i>{STAGE_DEFS[st].cn}</i>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 全站集体图鉴：这里没有"个人存档"，有的是这个站一共被拆出了什么 */}
      <div className="bb-side-panel">
        <div className="bb-dex-grid">
          {SPIRITS.map((spirit) => {
            const owned = stats?.collected.includes(spirit.id) ?? false;
            return (
              <div
                key={spirit.id}
                className={cn("bb-dex-cell", owned && "is-owned")}
                data-r={spirit.rar}
                title={owned ? `${spirit.name} · ${RARITY[spirit.rar].cn}` : "尚未现世"}
              >
                {owned ? (
                  <PetIcon id={spirit.id} stage={0} />
                ) : (
                  <span>?</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="bb-recent">
          <span>已现世 {collected} / {SPIRITS.length}</span>
          {RARITY_ORDER.filter((rarity) => (stats?.by_rarity[rarity] ?? 0) > 0).map((rarity) => (
            <span key={rarity} className="bb-chip" data-r={rarity}>
              {RARITY[rarity].cn} {stats?.by_rarity[rarity]}
            </span>
          ))}
        </div>
      </div>

      <div className="bb-footer">
        <div className="bb-dex">
          全站已拆 <b>{stats?.total_bags ?? 0}</b> 袋 · 我的收藏 <b>{mine.length}</b> /{" "}
          {SPIRITS.length}
          {remaining !== null && <> · 今天还能拆 <b>{remaining}</b> 袋</>}
          {bags > 0 && <> · 我拆了 <b>{bags}</b> 袋（蛋进度 {bags % 3}/3）</>}
          {offline && <> · 离线</>}
          <span className="bb-credit">像素素材 AndHeGames · CC0</span>
        </div>
        <button type="button" className="bb-again" onClick={reset} disabled={phase === "bag"}>
          {allOpen ? "再拆一袋" : phase === "bag" ? "先划开这袋" : "重来一袋"}
        </button>
      </div>

      {/* 宠物仓库：所有抽到过的宠物都在这里持久安家 */}
      {warehouseOpen && (
        <div className="bb-warehouse" role="dialog" aria-label="宠物仓库" onClick={() => setWarehouseOpen(false)}>
          <div className="bb-warehouse-panel" onClick={(e) => e.stopPropagation()}>
            <div className="bb-warehouse-head">
              <b>宠物仓库</b>
              <span>
                拥有 {mine.length} 只 · 草地 {party.length}/{PARTY_MAX} · 花园 {gardenIds.length}/
                {GARDEN_MAX}
              </span>
              <button type="button" className="bb-warehouse-close" onClick={() => setWarehouseOpen(false)}>
                ✕
              </button>
            </div>
            <div className="bb-warehouse-grid">
              {mine.length === 0 && <p className="bb-wh-empty">还没有宠物，先去拆一袋吧～</p>}
              {mine.map((id) => {
                const base = spiritById(id);
                if (!base) return null;
                const st = stageOfId(id);
                const inParty = party.includes(id);
                const inGarden = gardenIds.includes(id);
                const stageMoves = base.moves[st];
                return (
                  <div key={id} className="bb-wh-cell">
                    <span className="bb-wh-art">
                      <PetIcon id={id} stage={st} />
                    </span>
                    <div className="bb-wh-info">
                      <b>
                        {stageName(base, st)}
                        <i>{STAGE_DEFS[st].cn}</i>
                      </b>
                      <em>
                        {RARITY[base.rar].cn} · {TYPES[base.type].cn}系 · {BODY_PLAN[base.plan].cn}
                      </em>
                      <span className="bb-wh-grow">
                        <i style={{ width: `${growthProgress(growthOfId(id))}%` }} />
                      </span>
                      <small>
                        {stageMoves[0]?.name} · 大招 {stageMoves[2]?.name}
                      </small>
                    </div>
                    <div className="bb-wh-actions">
                      <button type="button" className={inParty ? "is-on" : ""} onClick={() => summon(id)}>
                        {inParty ? "收回" : "放出"}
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
