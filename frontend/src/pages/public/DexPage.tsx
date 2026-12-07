import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { DigimonDexView } from "@/components/blindbag/DigimonDexView";
import { PetIcon } from "@/components/blindbag/PetIcon";
import { playMoveFx } from "@/lib/blindbag/actions";
import { playCry } from "@/lib/blindbag/art";
import { readMine } from "@/lib/blindbag/collection";
import { ALL_DIGIMON } from "@/lib/blindbag/digimon";
import { loadShinySet, unlockedDexSet } from "@/lib/blindbag/evolution";
import { ALL_POKEMON, evoLevelsOf, formatDexNo, pokemonByDex } from "@/lib/blindbag/spirits";
import { defenseMatchupOf } from "@/lib/blindbag/typechart";
import {
  MOVE_CAT_META,
  POKEMON_TAGS,
  RARITY,
  RARITY_ORDER,
  SERIES_BY_GEN,
  SERIES_LIST,
  STAT_LABELS,
  TYPE_ORDER,
  TYPES,
  type Pokemon,
  type PokemonMove,
  type PokemonTag,
  type PokemonType,
  type Rarity,
} from "@/lib/blindbag/types";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

import "@/components/blindbag/blindbag.css";

interface MineItem {
  sprite_id: string;
  draws: number;
  first_at: string;
}

const CLIENT_KEY = "greenhouse-blindbag-client";
const PAGE_SIZE = 60;

type DetailTab = "overview" | "matchup" | "moves";

function formatGender(rate: number): string {
  if (rate < 0) return "无性别";
  if (rate === 0) return "♂ 100%";
  if (rate === 8) return "♀ 100%";
  const female = (rate / 8) * 100;
  const male = 100 - female;
  return `♂ ${male.toFixed(1)}% / ♀ ${female.toFixed(1)}%`;
}

export function DexPage() {
  const [universe, setUniverse] = useState<"pokemon" | "digimon">("pokemon");
  const [query, setQuery] = useState("");
  const [genF, setGenF] = useState<number>(0);
  const [typeF, setTypeF] = useState<PokemonType | "all">("all");
  const [tagF, setTagF] = useState<PokemonTag | "all">("all");
  const [rarF, setRarF] = useState<Rarity | "all">("all");
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [detailDex, setDetailDex] = useState<number | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>("overview");
  const [flavorIdx, setFlavorIdx] = useState(0);
  const [viewAnimated, setViewAnimated] = useState(true);
  const [viewShiny, setViewShiny] = useState(false);
  const [viewFormId, setViewFormId] = useState<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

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

  const ownedRoots = useMemo(
    () => new Set([...readMine(), ...(mineData?.items ?? []).map((i) => i.sprite_id)]),
    [mineData],
  );
  const unlockedSet = useMemo(() => unlockedDexSet(ownedRoots), [ownedRoots]);
  const shinySet = useMemo(loadShinySet, []);

  const genStats = useMemo(() => {
    const map: Record<number, { total: number; owned: number }> = {
      0: { total: ALL_POKEMON.length, owned: unlockedSet.size },
    };
    for (let g = 1; g <= 9; g++) map[g] = { total: 0, owned: 0 };
    for (const p of ALL_POKEMON) {
      map[p.gen].total += 1;
      if (unlockedSet.has(p.dexId)) map[p.gen].owned += 1;
    }
    return map;
  }, [unlockedSet]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_POKEMON.filter((p) => {
      if (genF !== 0 && p.gen !== genF) return false;
      if (typeF !== "all" && !p.types.includes(typeF)) return false;
      if (tagF !== "all" && !p.tags.includes(tagF)) return false;
      if (rarF !== "all" && p.rar !== rarF) return false;
      if (ownedOnly && !unlockedSet.has(p.dexId)) return false;
      if (q) {
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.en.toLowerCase().includes(q) ||
          p.ja.toLowerCase().includes(q) ||
          String(p.dexId).includes(q) ||
          formatDexNo(p.dexId).includes(q) ||
          p.genus.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [query, genF, typeF, tagF, rarF, ownedOnly, unlockedSet]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage],
  );

  const openDetail = (dexId: number) => {
    setDetailDex(dexId);
    setDetailTab("overview");
    setFlavorIdx(0);
    setViewFormId(null);
    setViewShiny(shinySet.has(dexId));
  };

  const detail: Pokemon | undefined = detailDex ? pokemonByDex(detailDex) : undefined;
  const detailEvoLevels = useMemo(() => (detail ? evoLevelsOf(detail.dexId) : []), [detail]);
  const detailMatchup = useMemo(() => (detail ? defenseMatchupOf(detail.types) : null), [detail]);
  const evText = useMemo(() => {
    if (!detail) return "";
    const parts = detail.evs
      .map((v, i) => (v > 0 ? `${STAT_LABELS[i]} +${v}` : ""))
      .filter(Boolean);
    return parts.length ? parts.join(" · ") : "无";
  }, [detail]);

  const testMoveOnStage = (mv: PokemonMove) => {
    if (!stageRef.current) return;
    playMoveFx(stageRef.current, mv, 0);
  };

  return (
    <div className="dex-page">
      {/* 双宇宙切换胶囊 */}
      <div className="dex-universe-bar" role="tablist" aria-label="图鉴宇宙切换">
        <button
          type="button"
          role="tab"
          aria-selected={universe === "pokemon"}
          className={cn("dex-universe-pill", universe === "pokemon" && "is-on is-pk")}
          onClick={() => setUniverse("pokemon")}
        >
          🔴 宝可梦全国图鉴 <small>{unlockedSet.size} / {ALL_POKEMON.length}</small>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={universe === "digimon"}
          className={cn("dex-universe-pill", universe === "digimon" && "is-on is-dm")}
          onClick={() => setUniverse("digimon")}
        >
          🔵 数码宝贝官方图鉴 <small>{ALL_DIGIMON.length} 只</small>
        </button>
      </div>

      {universe === "digimon" ? (
        <DigimonDexView ownedIds={ownedRoots} />
      ) : (
        <>
      <div className="dex-head">
        <div>
          <h1 className="dex-title">
            宝可梦全国图鉴 <b>{unlockedSet.size}</b>
            <span> / {ALL_POKEMON.length}</span>
            {shinySet.size > 0 && <em className="dex-shiny-count">✦ 异色 {shinySet.size}</em>}
          </h1>
          <p className="dex-sub">
            完整收录第一至第九世代 1,025 只原版宝可梦——含特性、属性相性、原版叫声、培育档案、进化树与完整升级招式表。
          </p>
        </div>
        <div className="dex-search-wrap">
          <input
            type="search"
            className="dex-search"
            placeholder="搜索中文 / 日文 / 英文名 / 编号（如 025、皮卡丘）"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {/* 9 大原版世代/地区筛选 */}
      <div className="dex-gen-tabs" role="tablist" aria-label="世代地区筛选">
        {SERIES_LIST.map((s) => {
          const st = genStats[s.gen] ?? { total: 0, owned: 0 };
          const on = genF === s.gen;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={on}
              className={cn("dex-gen-tab", on && "is-on")}
              style={on ? { borderColor: s.accent, background: `${s.accent}18`, color: s.accent } : undefined}
              onClick={() => {
                setGenF(s.gen);
                setPage(1);
              }}
            >
              <b>{s.region}</b>
              <small>{st.owned}/{st.total}</small>
            </button>
          );
        })}
      </div>

      {/* 18 原版属性 / 分类标签 / 稀有度筛选 */}
      <div className="dex-filters">
        <div className="dex-filter-row">
          <span className="dex-filter-label">属性</span>
          <button
            type="button"
            className={cn("dex-filter-chip", typeF === "all" && "is-on")}
            onClick={() => { setTypeF("all"); setPage(1); }}
          >
            全部
          </button>
          {TYPE_ORDER.map((t) => {
            const on = typeF === t;
            return (
              <button
                key={t}
                type="button"
                className={cn("dex-filter-chip", on && "is-on")}
                style={on ? { background: TYPES[t].color, borderColor: TYPES[t].color, color: "#fff" } : undefined}
                onClick={() => { setTypeF(t); setPage(1); }}
              >
                {TYPES[t].cn}
              </button>
            );
          })}
        </div>

        <div className="dex-filter-row">
          <span className="dex-filter-label">分类</span>
          <button
            type="button"
            className={cn("dex-filter-chip", tagF === "all" && "is-on")}
            onClick={() => { setTagF("all"); setPage(1); }}
          >
            全部
          </button>
          {(Object.entries(POKEMON_TAGS) as Array<[PokemonTag, { cn: string; color: string }]>).map(([k, v]) => {
            const on = tagF === k;
            return (
              <button
                key={k}
                type="button"
                className={cn("dex-filter-chip", on && "is-on")}
                style={on ? { background: v.color, borderColor: v.color, color: "#fff" } : undefined}
                onClick={() => { setTagF(k); setPage(1); }}
              >
                {v.cn}
              </button>
            );
          })}
        </div>

        <div className="dex-filter-row">
          <span className="dex-filter-label">稀有度</span>
          <button
            type="button"
            className={cn("dex-filter-chip", rarF === "all" && "is-on")}
            onClick={() => { setRarF("all"); setPage(1); }}
          >
            全部
          </button>
          {RARITY_ORDER.map((r) => (
            <button
              key={r}
              type="button"
              className={cn("dex-filter-chip", rarF === r && "is-on")}
              data-r={r}
              onClick={() => { setRarF(r); setPage(1); }}
            >
              {RARITY[r].label} · {RARITY[r].cn}
            </button>
          ))}
          <button
            type="button"
            className={cn("dex-filter-chip", ownedOnly && "is-on")}
            onClick={() => { setOwnedOnly((v) => !v); setPage(1); }}
          >
            仅看已收录
          </button>
        </div>
      </div>

      {/* 结果统计 + 顶部分页 */}
      <div className="dex-pager-bar">
        <span>共筛选出 <b>{filtered.length}</b> 只宝可梦（第 {safePage} / {totalPages} 页）</span>
        {totalPages > 1 && (
          <div className="dex-pager-btns">
            <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>上一页</button>
            <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>下一页</button>
          </div>
        )}
      </div>

      {/* 全国图鉴网格 */}
      <div className="dex-grid">
        {pageItems.map((p) => {
          const isOwned = unlockedSet.has(p.dexId);
          const hasShiny = shinySet.has(p.dexId);
          return (
            <button
              key={p.dexId}
              type="button"
              className={cn("dex-cell", isOwned && "is-owned")}
              data-r={p.rar}
              onClick={() => openDetail(p.dexId)}
              title={`${formatDexNo(p.dexId)} ${p.name} · ${p.genus}`}
            >
              <span className="dex-no">
                {formatDexNo(p.dexId)}
                {hasShiny && <i className="dex-cell-shiny"> ✦</i>}
              </span>
              <span className="dex-art">
                {isOwned ? (
                  <PetIcon dexId={p.dexId} shiny={hasShiny} />
                ) : (
                  <span className="dex-silhouette">
                    <PetIcon dexId={p.dexId} />
                  </span>
                )}
              </span>
              <span className="dex-name">{p.name}</span>
              <span className="dex-chips">
                {p.types.map((t) => (
                  <i key={t} style={{ background: TYPES[t].color, color: "#fff" }}>
                    {TYPES[t].cn}
                  </i>
                ))}
                <i data-r={p.rar}>{RARITY[p.rar].label}</i>
              </span>
            </button>
          );
        })}
        {pageItems.length === 0 && <p className="dex-empty">当前筛选条件下没有找到宝可梦……</p>}
      </div>

      {totalPages > 1 && (
        <div className="dex-pager-bar is-bottom">
          <button type="button" disabled={safePage <= 1} onClick={() => { setPage((p) => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
            ← 上一页
          </button>
          <span>第 {safePage} / {totalPages} 页</span>
          <button type="button" disabled={safePage >= totalPages} onClick={() => { setPage((p) => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
            下一页 →
          </button>
        </div>
      )}

      {/* 完整官方百科详情弹窗 */}
      {detail && (
        <div className="dex-detail" role="dialog" aria-label={`${detail.name} 官方百科档案`} onClick={() => setDetailDex(null)}>
          <div className="dex-detail-panel is-wide" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="dex-detail-close" onClick={() => setDetailDex(null)}>✕</button>

            {/* 左侧：展示台 + 叫声播放 + 形态切换 */}
            <div className="dex-detail-left">
              <div className="dex-detail-top-id">
                <span className="dex-no">{formatDexNo(detail.dexId)}</span>
                <span className="dex-gen-pill">{SERIES_BY_GEN[detail.gen]?.region} · Gen{detail.gen}</span>
              </div>

              <div className="dex-detail-stage" ref={stageRef}>
                <span className="gh-pet-body">
                  <PetIcon
                    dexId={viewFormId ?? detail.dexId}
                    shiny={viewShiny}
                    animated={viewAnimated && viewFormId === null}
                    alt={detail.name}
                  />
                </span>
                <span className="gh-pet-flash" aria-hidden />
              </div>

              {/* 原版游戏叫声 */}
              <div className="dex-cry-bar">
                <button type="button" className="dex-cry-btn" onClick={() => playCry(detail.dexId, false)}>
                  🔊 原版叫声
                </button>
                {detail.gen <= 5 && (
                  <button type="button" className="dex-cry-btn is-legacy" onClick={() => playCry(detail.dexId, true)}>
                    🎵 经典版
                  </button>
                )}
              </div>

              <div className="dex-stage-tabs">
                <button type="button" className={viewAnimated ? "is-on" : ""} onClick={() => setViewAnimated(true)}>
                  动态精灵
                </button>
                <button type="button" className={!viewAnimated ? "is-on" : ""} onClick={() => setViewAnimated(false)}>
                  官方立绘
                </button>
                <button type="button" className={viewShiny ? "is-on" : ""} onClick={() => setViewShiny((v) => !v)}>
                  ✦ {viewShiny ? "异色" : "普通"}
                </button>
              </div>

              {detail.forms.length > 0 && (
                <div className="dex-form-tabs">
                  <button type="button" className={viewFormId === null ? "is-on" : ""} onClick={() => setViewFormId(null)}>
                    标准形态
                  </button>
                  {detail.forms.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={viewFormId === f.id ? "is-on" : ""}
                      onClick={() => setViewFormId(f.id)}
                    >
                      {f.name}
                    </button>
                  ))}
                </div>
              )}

              <p className="dex-hw">身高 {detail.heightM} m · 体重 {detail.weightKg} kg</p>
              <p className="dex-hw">击败努力值：{evText}</p>
            </div>

            {/* 右侧：完整百科分页 */}
            <div className="dex-detail-right">
              <div className="dex-detail-title-row">
                <h2>
                  {detail.name}
                  {detail.ja && <small>{detail.ja}</small>}
                  <small>{detail.en}</small>
                </h2>
                <span className="dex-detail-rar" data-r={detail.rar}>
                  {RARITY[detail.rar].label} · {RARITY[detail.rar].cn}
                </span>
              </div>

              <p className="dex-detail-meta">
                {detail.types.map((t) => (
                  <i key={t} style={{ background: TYPES[t].color, color: "#fff" }}>{TYPES[t].cn}</i>
                ))}
                <i>{detail.genus}</i>
                {detail.tags.map((tg) => (
                  <i key={tg} style={{ background: `${POKEMON_TAGS[tg].color}22`, color: POKEMON_TAGS[tg].color }}>
                    {POKEMON_TAGS[tg].cn}
                  </i>
                ))}
                <i>{unlockedSet.has(detail.dexId) ? "✓ 已收录" : "未收录"}</i>
              </p>

              {/* 历代版本图鉴文案切换 */}
              {detail.flavors.length > 0 && (
                <div className="dex-flavor-box">
                  <div className="dex-flavor-tabs">
                    {detail.flavors.map((fl, idx) => (
                      <button
                        key={`${fl.v}-${idx}`}
                        type="button"
                        className={flavorIdx === idx ? "is-on" : ""}
                        onClick={() => setFlavorIdx(idx)}
                      >
                        {fl.v}
                      </button>
                    ))}
                  </div>
                  <p className="dex-detail-say">{detail.flavors[flavorIdx]?.t ?? detail.desc}</p>
                </div>
              )}

              {/* 三大百科分页 */}
              <div className="dex-subtabs" role="tablist">
                <button type="button" className={detailTab === "overview" ? "is-on" : ""} onClick={() => setDetailTab("overview")}>
                  档案与种族
                </button>
                <button type="button" className={detailTab === "matchup" ? "is-on" : ""} onClick={() => setDetailTab("matchup")}>
                  属性相性与培育
                </button>
                <button type="button" className={detailTab === "moves" ? "is-on" : ""} onClick={() => setDetailTab("moves")}>
                  完整升级招式 ({detail.learnset.length})
                </button>
              </div>

              {/* TAB 1：特性 + 种族值 + 进化树 + 4 代表招式试放 */}
              {detailTab === "overview" && (
                <>
                  {/* 官方特性（含隐藏特性） */}
                  {detail.abilities.length > 0 && (
                    <div className="dex-abilities">
                      <div className="dex-section-head">
                        <b>特性</b>
                        <span>含隐藏特性（梦特性）</span>
                      </div>
                      <div className="dex-ability-list">
                        {detail.abilities.map((ab) => (
                          <div key={`${ab.id}-${ab.hidden}`} className={cn("dex-ability-item", ab.hidden && "is-hidden")}>
                            <div className="dex-ab-head">
                              <b>{ab.name}</b>
                              {ab.hidden && <em>隐藏特性</em>}
                            </div>
                            {ab.desc && <small>{ab.desc}</small>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 六维种族值 */}
                  <div className="dex-stats">
                    <div className="dex-section-head">
                      <b>基础种族值</b>
                      <span>总和 {detail.bst}</span>
                    </div>
                    {detail.stats.map((val, idx) => (
                      <div key={STAT_LABELS[idx]} className="dex-stat-row">
                        <span>{STAT_LABELS[idx]}</span>
                        <b>{val}</b>
                        <div className="dex-stat-bar">
                          <i
                            style={{
                              width: `${Math.min(100, Math.round((val / 180) * 100))}%`,
                              background: val >= 110 ? "#2fbf7a" : val >= 80 ? "#4fb8f5" : val >= 55 ? "#f0a830" : "#e06252",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 完整原版进化链 */}
                  <div className="dex-evo-chain">
                    <div className="dex-section-head">
                      <b>进化路线</b>
                      <span>{detailEvoLevels.length <= 1 ? "无进化链" : "点击可切换查看"}</span>
                    </div>
                    <div className="dex-evo-levels">
                      {detailEvoLevels.map((lvl, lIdx) => (
                        <div key={lIdx} className="dex-evo-col">
                          {lvl.nodes.map(({ pokemon: node, cond }) => (
                            <button
                              key={node.dexId}
                              type="button"
                              className={cn("dex-evo-node", node.dexId === detail.dexId && "is-cur")}
                              onClick={() => openDetail(node.dexId)}
                            >
                              {cond && <em className="dex-evo-cond">→ {cond}</em>}
                              <PetIcon dexId={node.dexId} className="dex-evo-thumb" />
                              <span>{node.name}</span>
                            </button>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 4 个代表招式试放 */}
                  <div className="dex-moves-block">
                    <div className="dex-section-head">
                      <b>代表招式</b>
                      <span>点击招式在左侧舞台试放原版特效</span>
                    </div>
                    <div className="dex-detail-moves">
                      {detail.moves.map((mv) => (
                        <button
                          key={mv.id}
                          type="button"
                          className="dex-move-btn"
                          title={mv.desc}
                          onClick={() => testMoveOnStage(mv)}
                        >
                          <span className="dex-mv-type" style={{ background: TYPES[mv.type].color }}>
                            {TYPES[mv.type].cn}
                          </span>
                          <b>{mv.name}</b>
                          <small>{MOVE_CAT_META[mv.cat].cn}{mv.power ? ` · ${mv.power}` : ""}</small>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2：官方 18×18 防御属性相性表 + 培育与生态档案 */}
              {detailTab === "matchup" && detailMatchup && (
                <>
                  <div className="dex-matchup">
                    <div className="dex-section-head">
                      <b>防御属性相性</b>
                      <span>作为防守方受到各属性攻击时的倍率</span>
                    </div>
                    <MatchupRow label="4× 极弱" types={detailMatchup.quadWeak} tone="danger" />
                    <MatchupRow label="2× 弱点" types={detailMatchup.weak} tone="warn" />
                    <MatchupRow label="0.5× 抵抗" types={detailMatchup.resist} tone="good" />
                    <MatchupRow label="0.25× 强抗" types={detailMatchup.quadResist} tone="great" />
                    <MatchupRow label="0× 免疫" types={detailMatchup.immune} tone="immune" />
                  </div>

                  <div className="dex-breed-grid">
                    <div className="dex-breed-cell">
                      <span>性别比例</span>
                      <b>{formatGender(detail.breed.genderRate)}</b>
                    </div>
                    <div className="dex-breed-cell">
                      <span>蛋群</span>
                      <b>{detail.breed.eggGroups.join(" / ") || "未发现"}</b>
                    </div>
                    <div className="dex-breed-cell">
                      <span>孵化周期</span>
                      <b>{detail.breed.hatchCounter} 周期（约 {detail.breed.hatchCounter * 255} 步）</b>
                    </div>
                    <div className="dex-breed-cell">
                      <span>捕获率</span>
                      <b>{detail.breed.captureRate} / 255</b>
                    </div>
                    <div className="dex-breed-cell">
                      <span>基础亲密度</span>
                      <b>{detail.breed.baseHappiness}</b>
                    </div>
                    <div className="dex-breed-cell">
                      <span>成长速度</span>
                      <b>{detail.breed.growthRate}</b>
                    </div>
                    <div className="dex-breed-cell">
                      <span>官方颜色</span>
                      <b>{detail.breed.color || "—"}</b>
                    </div>
                    <div className="dex-breed-cell">
                      <span>栖息地</span>
                      <b>{detail.breed.habitat || "各地"}</b>
                    </div>
                    <div className="dex-breed-cell">
                      <span>击败努力值</span>
                      <b>{evText}</b>
                    </div>
                  </div>
                </>
              )}

              {/* TAB 3：完整官方升级招式表（每行都可点击试放特效！） */}
              {detailTab === "moves" && (
                <div className="dex-learnset">
                  <div className="dex-section-head">
                    <b>升级可学招式表（共 {detail.learnset.length} 招）</b>
                    <span>点击任意招式可在左侧舞台试放</span>
                  </div>
                  <div className="dex-learn-table">
                    {detail.learnset.map(({ level, move: mv }, idx) => (
                      <button
                        key={`${level}-${mv.id}-${idx}`}
                        type="button"
                        className="dex-learn-row"
                        title={mv.desc}
                        onClick={() => testMoveOnStage(mv)}
                      >
                        <span className="dex-lv">{level <= 1 ? "初始" : `Lv.${level}`}</span>
                        <span className="dex-mv-type" style={{ background: TYPES[mv.type].color }}>
                          {TYPES[mv.type].cn}
                        </span>
                        <b className="dex-learn-name">{mv.name}</b>
                        <span className="dex-learn-cat">{MOVE_CAT_META[mv.cat].cn}</span>
                        <span className="dex-learn-num">威力 {mv.power || "—"}</span>
                        <span className="dex-learn-num">命中 {mv.acc || "—"}</span>
                        <span className="dex-learn-num">PP {mv.pp || "—"}</span>
                      </button>
                    ))}
                    {detail.learnset.length === 0 && <p className="dex-empty">暂无升级招式数据</p>}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}

function MatchupRow({ label, types, tone }: { label: string; types: PokemonType[]; tone: string }) {
  if (types.length === 0) return null;
  return (
    <div className={cn("dex-mu-row", `is-${tone}`)}>
      <span className="dex-mu-label">{label}</span>
      <div className="dex-mu-chips">
        {types.map((t) => (
          <i key={t} style={{ background: TYPES[t].color, color: "#fff" }}>
            {TYPES[t].cn}
          </i>
        ))}
      </div>
    </div>
  );
}
