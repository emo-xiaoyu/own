import { useMemo, useRef, useState } from "react";

import { playMoveFx } from "@/lib/blindbag/actions";
import {
  ALL_DIGIMON,
  DIGIMON_ATTR_ORDER,
  DIGIMON_ATTRS,
  DIGIMON_BY_SLUG,
  DIGIMON_LEVEL_ORDER,
  DIGIMON_LEVELS,
  formatDigimonNo,
  type Digimon,
  type DigimonAttrKey,
  type DigimonLevelKey,
} from "@/lib/blindbag/digimon";
import { MOVE_CAT_META, RARITY, RARITY_ORDER, TYPES, type PokemonMove, type Rarity } from "@/lib/blindbag/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 60;

export function DigimonDexView({ ownedIds }: { ownedIds: Set<string> }) {
  const [query, setQuery] = useState("");
  const [levelF, setLevelF] = useState<DigimonLevelKey | "all">("all");
  const [attrF, setAttrF] = useState<DigimonAttrKey | "all">("all");
  const [rarF, setRarF] = useState<Rarity | "all">("all");
  const [only3d, setOnly3d] = useState(false);
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [detailSlug, setDetailSlug] = useState<string | null>(null);
  const [prefer3d, setPrefer3d] = useState(true);
  const [liveMotion, setLiveMotion] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);

  const count3d = useMemo(() => ALL_DIGIMON.filter((d) => d.has3d).length, []);

  const ownedCount = useMemo(
    () => ALL_DIGIMON.filter((d) => ownedIds.has(d.id)).length,
    [ownedIds],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_DIGIMON.filter((d) => {
      if (levelF !== "all" && d.level !== levelF) return false;
      if (attrF !== "all" && d.attr !== attrF) return false;
      if (rarF !== "all" && d.rar !== rarF) return false;
      if (only3d && !d.has3d) return false;
      if (ownedOnly && !ownedIds.has(d.id)) return false;
      if (q) {
        const hit =
          d.name.toLowerCase().includes(q) ||
          d.en.toLowerCase().includes(q) ||
          d.type.toLowerCase().includes(q) ||
          d.skills.some((s) => s.toLowerCase().includes(q)) ||
          String(d.no).includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [query, levelF, attrF, rarF, only3d, ownedOnly, ownedIds]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage],
  );

  const detail: Digimon | undefined = detailSlug ? DIGIMON_BY_SLUG[detailSlug] : undefined;

  const testMove = (mv: PokemonMove) => {
    if (!stageRef.current) return;
    playMoveFx(stageRef.current, mv, 0, -1);
  };

  return (
    <>
      <div className="dex-head">
        <div>
          <h1 className="dex-title">
            数码宝贝官方图鉴 <b>{ownedCount}</b>
            <span> / {ALL_DIGIMON.length}</span>
          </h1>
          <p className="dex-sub">
            同步万代官方简体中文数码兽画册——包含完整进化等级、疫苗/数据/病毒/自由属性、官方简介与必杀技。
          </p>
        </div>
        <div className="dex-search-wrap">
          <input
            type="search"
            className="dex-search"
            placeholder="搜索数码宝贝名 / 英文 / 类型 / 必杀技（如 亚古兽、奥米加）"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {/* 官方进化等级筛选 */}
      <div className="dex-gen-tabs" role="tablist" aria-label="数码宝贝等级筛选">
        <button
          type="button"
          className={cn("dex-gen-tab", levelF === "all" && "is-on")}
          style={levelF === "all" ? { borderColor: "#2f9fe0", background: "#2f9fe018", color: "#2f9fe0" } : undefined}
          onClick={() => { setLevelF("all"); setPage(1); }}
        >
          <b>全等级</b>
          <small>{ALL_DIGIMON.length}</small>
        </button>
        {DIGIMON_LEVEL_ORDER.map((lv) => {
          const meta = DIGIMON_LEVELS[lv];
          const on = levelF === lv;
          return (
            <button
              key={lv}
              type="button"
              className={cn("dex-gen-tab", on && "is-on")}
              style={on ? { borderColor: meta.color, background: `${meta.color}18`, color: meta.color } : undefined}
              onClick={() => { setLevelF(lv); setPage(1); }}
            >
              <b>{meta.cn}</b>
            </button>
          );
        })}
      </div>

      {/* 官方属性 & 稀有度筛选 */}
      <div className="dex-filters">
        <div className="dex-filter-row">
          <span className="dex-filter-label">属性</span>
          <button
            type="button"
            className={cn("dex-filter-chip", attrF === "all" && "is-on")}
            onClick={() => { setAttrF("all"); setPage(1); }}
          >
            全部
          </button>
          {DIGIMON_ATTR_ORDER.map((a) => {
            const meta = DIGIMON_ATTRS[a];
            const on = attrF === a;
            return (
              <button
                key={a}
                type="button"
                className={cn("dex-filter-chip", on && "is-on")}
                style={on ? { background: meta.color, borderColor: meta.color, color: "#fff" } : undefined}
                onClick={() => { setAttrF(a); setPage(1); }}
              >
                {meta.cn}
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
          {count3d > 0 && (
            <button
              type="button"
              className={cn("dex-filter-chip", only3d && "is-on")}
              onClick={() => { setOnly3d((v) => !v); setPage(1); }}
            >
              ✦ 仅看 3D 模型 ({count3d})
            </button>
          )}
          <button
            type="button"
            className={cn("dex-filter-chip", ownedOnly && "is-on")}
            onClick={() => { setOwnedOnly((v) => !v); setPage(1); }}
          >
            仅看已收录
          </button>
        </div>
      </div>

      <div className="dex-pager-bar">
        <span>共筛选出 <b>{filtered.length}</b> 只数码宝贝（第 {safePage} / {totalPages} 页）</span>
        {totalPages > 1 && (
          <div className="dex-pager-btns">
            <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>上一页</button>
            <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>下一页</button>
          </div>
        )}
      </div>

      {/* 数码宝贝网格 */}
      <div className="dex-grid">
        {pageItems.map((d) => {
          const isOwned = ownedIds.has(d.id);
          return (
            <button
              key={d.slug}
              type="button"
              className={cn("dex-cell", isOwned && "is-owned")}
              data-r={d.rar}
              onClick={() => setDetailSlug(d.slug)}
              title={`${d.name} · ${d.levelCn} · ${d.attrCn}`}
            >
              <span className="dex-no">
                {formatDigimonNo(d.no)}
                {d.has3d && <i className="dm-3d-tag"> 3D</i>}
              </span>
              <span className="dex-art">
                <img
                  className={cn(
                    "bb-sprite-img",
                    d.has3d ? "dm-3d-img" : "dm-thumb-img dm-blend",
                    !isOwned && "is-locked-dm",
                  )}
                  src={d.imgUrl}
                  alt={d.name}
                  loading="lazy"
                  draggable={false}
                />
              </span>
              <span className="dex-name">{d.name}</span>
              <span className="dex-chips">
                <i style={{ background: DIGIMON_LEVELS[d.level].color, color: "#fff" }}>{d.levelCn}</i>
                <i style={{ background: DIGIMON_ATTRS[d.attr].color, color: "#fff" }}>{d.attrCn}</i>
                <i data-r={d.rar}>{RARITY[d.rar].label}</i>
              </span>
            </button>
          );
        })}
        {pageItems.length === 0 && <p className="dex-empty">当前筛选条件下没有找到数码宝贝……</p>}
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

      {/* 官方数码宝贝百科详情弹窗 */}
      {detail && (
        <div className="dex-detail" role="dialog" aria-label={`${detail.name} 官方档案`} onClick={() => setDetailSlug(null)}>
          <div className="dex-detail-panel is-wide" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="dex-detail-close" onClick={() => setDetailSlug(null)}>✕</button>

            <div className="dex-detail-left">
              <div className="dex-detail-top-id">
                <span className="dex-no">{formatDigimonNo(detail.no)}</span>
                <span className="dex-gen-pill">{detail.levelCn}</span>
              </div>

              <div className="dex-detail-stage" ref={stageRef}>
                <span className={cn("gh-pet-body", liveMotion && "dm-alive-body")}>
                  <img
                    className={cn(
                      "bb-sprite-img",
                      detail.has3d && prefer3d ? "dm-3d-img" : cn("dm-detail-img", liveMotion && "dm-blend"),
                    )}
                    src={detail.has3d && prefer3d ? detail.img3d! : detail.art2dUrl}
                    alt={detail.name}
                    draggable={false}
                  />
                </span>
                {liveMotion && <span className="dm-ground-shadow" aria-hidden />}
                <span className="gh-pet-flash" aria-hidden />
              </div>

              <div className="dex-stage-tabs">
                {detail.has3d && (
                  <>
                    <button type="button" className={prefer3d ? "is-on" : ""} onClick={() => setPrefer3d(true)}>
                      3D 模型
                    </button>
                    <button type="button" className={!prefer3d ? "is-on" : ""} onClick={() => setPrefer3d(false)}>
                      2D 画册
                    </button>
                  </>
                )}
                <button type="button" className={liveMotion ? "is-on" : ""} onClick={() => setLiveMotion((v) => !v)}>
                  {liveMotion ? "● 活体动态" : "○ 静态"}
                </button>
              </div>

              <p className="dex-hw">类型：{detail.type}</p>
              <p className="dex-hw">属性：{detail.attrCn}</p>
              {detail.year && <p className="dex-hw">初登场：{detail.year} 年</p>}
            </div>

            <div className="dex-detail-right">
              <div className="dex-detail-title-row">
                <h2>
                  {detail.name}
                  <small>{detail.en}</small>
                </h2>
                <span className="dex-detail-rar" data-r={detail.rar}>
                  {RARITY[detail.rar].label} · {RARITY[detail.rar].cn}
                </span>
              </div>

              <p className="dex-detail-meta">
                <i style={{ background: DIGIMON_LEVELS[detail.level].color, color: "#fff" }}>{detail.levelCn}</i>
                <i style={{ background: DIGIMON_ATTRS[detail.attr].color, color: "#fff" }}>{detail.attrCn}</i>
                <i>{detail.type}</i>
                {detail.xAntibody && <i style={{ background: "#f59e0b22", color: "#b45309" }}>X抗体</i>}
                {detail.fields.map((f) => (
                  <i key={f}>{f}</i>
                ))}
                <i>{ownedIds.has(detail.id) ? "✓ 已收录" : "未收录"}</i>
              </p>

              <p className="dex-detail-say">{detail.desc}</p>

              {/* 官方必杀技（点击直接试放 Canvas 柔光特效！） */}
              <div className="dex-moves-block">
                <div className="dex-section-head">
                  <b>官方必杀技（共 {detail.skills.length} 招）</b>
                  <span>点击任意必杀技在左侧舞台试放特效</span>
                </div>
                <div className="dex-detail-moves">
                  {detail.moves.map((mv) => (
                    <button
                      key={mv.id}
                      type="button"
                      className="dex-move-btn"
                      onClick={() => testMove(mv)}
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

              {/* 真实官方进化路线：进化前 ← 当前 → 进化后 */}
              <div className="dex-evo-chain">
                <div className="dex-section-head">
                  <b>官方进化路线</b>
                  <span>
                    {detail.prior.length === 0 && detail.next.length === 0
                      ? "暂无登记的进化分支"
                      : `进化前 ${detail.prior.length} · 进化后 ${detail.next.length}（点击可跳转）`}
                  </span>
                </div>
                {(detail.prior.length > 0 || detail.next.length > 0) && (
                  <div className="dm-evo-grid">
                    {detail.prior.length > 0 && (
                      <div className="dm-evo-group">
                        <span className="dm-evo-label">← 进化前（Prior）</span>
                        <div className="dm-evo-list">
                          {detail.prior.map((pSlug) => {
                            const prev = DIGIMON_BY_SLUG[pSlug];
                            if (!prev) return null;
                            return (
                              <button
                                key={pSlug}
                                type="button"
                                className="dex-evo-node"
                                onClick={() => setDetailSlug(pSlug)}
                              >
                                <img src={prev.imgUrl} alt={prev.name} className="dex-evo-thumb dm-thumb-img dm-blend" />
                                <span>{prev.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {detail.next.length > 0 && (
                      <div className="dm-evo-group">
                        <span className="dm-evo-label">→ 可进化为（Next）</span>
                        <div className="dm-evo-list">
                          {detail.next.map((nSlug) => {
                            const nxt = DIGIMON_BY_SLUG[nSlug];
                            if (!nxt) return null;
                            return (
                              <button
                                key={nSlug}
                                type="button"
                                className="dex-evo-node"
                                onClick={() => setDetailSlug(nSlug)}
                              >
                                <img src={nxt.imgUrl} alt={nxt.name} className="dex-evo-thumb dm-thumb-img dm-blend" />
                                <span>{nxt.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
