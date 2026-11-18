import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { PetIcon } from "@/components/blindbag/PetIcon";
import { readMine, readGarden, readParty } from "@/lib/blindbag/collection";
import {
  growthOf,
  loadCareMap,
  careOf,
  stageName,
  stageOf,
  STAGE_DEFS,
  type StageNo,
} from "@/lib/blindbag/evolution";
import { SPIRITS, SPIRIT_NO, spiritById } from "@/lib/blindbag/spirits";
import { BODY_PLAN, RARITY, RARITY_ORDER, TYPES, type BodyPlan, type Rarity, type SpiritType } from "@/lib/blindbag/types";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * 宠物图鉴：全 100 只收藏图鉴。
 * 未收录的显示剪影（半剧透），已收录的可看三形态、技能与养成进度。
 */

interface MineItem {
  sprite_id: string;
  draws: number;
  first_at: string;
}

const CLIENT_KEY = "greenhouse-blindbag-client";

type Filter = "all" | string;

export function DexPage() {
  const [typeF, setTypeF] = useState<Filter>("all");
  const [planF, setPlanF] = useState<Filter>("all");
  const [rarF, setRarF] = useState<Filter>("all");
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [stageView, setStageView] = useState<StageNo>(0);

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

  const ownedSet = useMemo(() => new Set([...readMine(), ...(mineData?.items ?? []).map((i) => i.sprite_id)]), [mineData]);
  const drawCounts = useMemo(
    () => Object.fromEntries((mineData?.items ?? []).map((item) => [item.sprite_id, item.draws])),
    [mineData],
  );
  const party = useMemo(readParty, []);
  const garden = useMemo(readGarden, []);

  const stageOfId = (id: string): StageNo =>
    stageOf(growthOf(drawCounts[id] ?? 0, loadCareMap()[id]?.total ?? careOf(id)));

  const filtered = useMemo(
    () =>
      SPIRITS.filter((s) => {
        if (typeF !== "all" && s.type !== typeF) return false;
        if (planF !== "all" && s.plan !== planF) return false;
        if (rarF !== "all" && s.rar !== rarF) return false;
        if (ownedOnly && !ownedSet.has(s.id)) return false;
        return true;
      }),
    [typeF, planF, rarF, ownedOnly, ownedSet],
  );

  const ownedCount = useMemo(() => SPIRITS.filter((s) => ownedSet.has(s.id)).length, [ownedSet]);
  const detail = detailId ? spiritById(detailId) : undefined;
  const detailStage = detail ? stageOfId(detail.id) : 0;

  return (
    <div className="dex-page">
      <div className="dex-head">
        <div>
          <h1 className="dex-title">
            宠物图鉴 <b>{ownedCount}</b>
            <span> / {SPIRITS.length}</span>
          </h1>
          <p className="dex-sub">收录这个花园里出现过的每一只小家伙——拆袋、摸头、喂果都会让它们长大。</p>
        </div>
      </div>

      {/* 筛选器 */}
      <div className="dex-filters">
        <FilterRow
          label="属性"
          value={typeF}
          onChange={setTypeF}
          options={Object.entries(TYPES).map(([k, v]) => ({ key: k, label: v.cn }))}
        />
        <FilterRow
          label="体派"
          value={planF}
          onChange={setPlanF}
          options={Object.entries(BODY_PLAN).map(([k, v]) => ({ key: k, label: v.cn }))}
        />
        <FilterRow
          label="稀有度"
          value={rarF}
          onChange={setRarF}
          options={RARITY_ORDER.map((k) => ({ key: k, label: RARITY[k].label }))}
        />
        <button
          type="button"
          className={cn("dex-filter-chip", ownedOnly && "is-on")}
          onClick={() => setOwnedOnly((v) => !v)}
        >
          只看已收录
        </button>
      </div>

      {/* 图鉴网格 */}
      <div className="dex-grid">
        {filtered.map((s) => {
          const isOwned = ownedSet.has(s.id);
          const no = SPIRIT_NO[s.id];
          return (
            <button
              key={s.id}
              type="button"
              className={cn("dex-cell", isOwned && "is-owned")}
              data-r={s.rar}
              onClick={() => {
                setDetailId(s.id);
                setStageView(stageOfId(s.id));
              }}
              title={isOwned ? stageName(s, stageOfId(s.id)) : "尚未遇见"}
            >
              <span className="dex-no">NO.{String(no).padStart(3, "0")}</span>
              <span className="dex-art">
                {isOwned ? (
                  <PetIcon id={s.id} stage={stageOfId(s.id)} />
                ) : (
                  <>
                    <span className="dex-silhouette">
                      <PetIcon id={s.id} stage={0} />
                    </span>
                    <span className="dex-q">?</span>
                  </>
                )}
              </span>
              <span className="dex-name">{isOwned ? stageName(s, stageOfId(s.id)) : "？？？"}</span>
              <span className="dex-chips">
                <i data-t={s.type}>{TYPES[s.type].cn}</i>
                <i>{BODY_PLAN[s.plan].cn}</i>
                <i data-r={s.rar}>{RARITY[s.rar].label}</i>
              </span>
              {party.includes(s.id) && <em className="dex-where">草地</em>}
              {garden.includes(s.id) && <em className="dex-where">花园</em>}
            </button>
          );
        })}
        {filtered.length === 0 && <p className="dex-empty">这个筛选条件下一只都没有……</p>}
      </div>

      {/* 详情弹窗 */}
      {detail && (
        <div className="dex-detail" role="dialog" onClick={() => setDetailId(null)}>
          <div className="dex-detail-panel" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="dex-detail-close" onClick={() => setDetailId(null)}>
              ✕
            </button>
            <div className="dex-detail-left">
              <span className="dex-no">NO.{String(SPIRIT_NO[detail.id]).padStart(3, "0")}</span>
              <div className="dex-detail-stage">
                <PetIcon id={detail.id} stage={stageView} />
              </div>
              <div className="dex-stage-tabs">
                {STAGE_DEFS.filter((d) => d.live).map((d) => (
                  <button
                    key={d.no}
                    type="button"
                    className={stageView === d.no ? "is-on" : ""}
                    onClick={() => setStageView(d.no)}
                  >
                    {d.cn}
                  </button>
                ))}
                {!STAGE_DEFS[3].live && <span className="dex-stage-locked">究极期 · 待解锁</span>}
              </div>
            </div>
            <div className="dex-detail-right">
              <h2>
                {ownedSet.has(detail.id) ? stageName(detail, stageView) : "？？?"}
                <span className="dex-detail-rar" data-r={detail.rar}>
                  {RARITY[detail.rar].label} · {RARITY[detail.rar].cn}
                </span>
              </h2>
              <p className="dex-detail-meta">
                <i data-t={detail.type}>{TYPES[detail.type].cn}系</i>
                <i>{BODY_PLAN[detail.plan].cn}</i>
                <i>编号 {SPIRIT_NO[detail.id]}</i>
                <i>{ownedSet.has(detail.id) ? "已收录" : "未遇见"}</i>
              </p>
              <div className="dex-detail-moves">
                {(detail.moves[stageView] ?? []).map((mv, i) => (
                  <span key={mv.name} className={cn("bb-move", i === 2 && "is-ult")} title={mv.desc}>
                    <b>{i === 2 ? "★" : `技${i + 1}`}</b>
                    {mv.name}
                  </span>
                ))}
              </div>
              <p className="dex-detail-say">「{(ownedSet.has(detail.id) ? detail.say[0] : "……？") ?? "……"}」</p>
              {ownedSet.has(detail.id) && (
                <p className="dex-detail-growth">
                  养成值 {growthOf(drawCounts[detail.id] ?? 0, loadCareMap()[detail.id]?.total ?? careOf(detail.id))} ·
                  当前 {STAGE_DEFS[stageOfId(detail.id)].cn}
                  {party.includes(detail.id) && " · 在草地上"}
                  {garden.includes(detail.id) && " · 在花园里"}
                </p>
              )}
              {!ownedSet.has(detail.id) && <p className="dex-detail-growth">拆盲袋遇见它，就会收录进花园。</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterRow({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: Filter;
  onChange: (v: Filter) => void;
  options: Array<{ key: string; label: string }>;
}) {
  return (
    <div className="dex-filter-row">
      <span className="dex-filter-label">{label}</span>
      <button
        type="button"
        className={cn("dex-filter-chip", value === "all" && "is-on")}
        onClick={() => onChange("all")}
      >
        全部
      </button>
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          className={cn("dex-filter-chip", value === o.key && "is-on")}
          data-t={label === "属性" ? o.key : undefined}
          data-r={label === "稀有度" ? o.key : undefined}
          onClick={() => onChange(o.key)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
