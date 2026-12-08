import { useRef, useState } from "react";
import type { CSSProperties } from "react";

import { playMoveFx } from "@/lib/blindbag/actions";
import { animatedUrl, artworkUrl, playCry } from "@/lib/blindbag/art";
import { DIGIMON_ATTRS, DIGIMON_LEVELS, type Digimon } from "@/lib/blindbag/digimon";
import { formatDexNo } from "@/lib/blindbag/spirits";
import { RARITY, TYPES, type Pokemon, type Rarity } from "@/lib/blindbag/types";
import { cn } from "@/lib/utils";

/**
 * 全新「精灵球 / 数码核扭蛋胶囊」互动开球台（替代旧版平面卡片）：
 * - 未开启状态：4 颗悬浮脉动的立体精灵球（宝可梦）或数码核光球（数码宝贝），外壳光环暗示稀有度（蓝/紫/金/七彩）
 * - 点击任意一颗：球体抖动弹开 → 属性光环爆发 + 播放原版叫声 → 宠物跃出悬停在全息底座上
 * - 开启后可直接点击底座上的「🔊 叫声」或「⚔️ 试放招式」实时触发 Canvas 柔光特效！
 * - 顶部/底部控制条绝对不遮挡，支持「⚡ 多米诺连环全开」与「🎁 再抽一盒」。
 */

export interface CapsuleItem {
  id: string;
  spirit?: Pokemon;
  digimon?: Digimon;
  rarity: Rarity;
  shiny: boolean;
}

function CapsuleSlot({
  item,
  index,
  open,
  onOpen,
}: {
  item: CapsuleItem;
  index: number;
  open: boolean;
  onOpen: () => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [popping, setPopping] = useState(false);

  const isDm = Boolean(item.digimon);
  const name = item.digimon ? item.digimon.name : item.spirit!.name;
  const sub = item.digimon ? item.digimon.type : item.spirit!.genus;
  const primaryColor = item.digimon
    ? DIGIMON_ATTRS[item.digimon.attr].color
    : TYPES[item.spirit!.type].color;
  const moves = item.digimon ? item.digimon.moves : item.spirit!.moves;

  // 精灵跃出后：宝可梦优先展示 Showdown 动态动画，数码宝贝优先 3D 透明模型
  const primaryImg = item.digimon
    ? item.digimon.imgUrl
    : animatedUrl(item.spirit!.dexId, item.shiny);
  const fallbackImg = item.digimon
    ? item.digimon.art2dUrl
    : artworkUrl(item.spirit!.dexId, item.shiny);
  const [src, setSrc] = useState(primaryImg);

  const handlePop = () => {
    if (open || popping) return;
    setPopping(true);
    window.setTimeout(() => {
      setPopping(false);
      if (item.spirit) playCry(item.spirit.dexId);
      onOpen();
    }, 340);
  };

  const castFirstMove = () => {
    if (!stageRef.current || moves.length === 0) return;
    playMoveFx(stageRef.current, moves[0], 0, -1);
  };

  return (
    <div
      className={cn(
        "cap-slot",
        open && "is-open",
        popping && "is-popping",
        item.shiny && "is-shiny",
      )}
      data-r={item.rarity}
      style={{ "--cap-c": primaryColor, "--cap-i": index } as CSSProperties}
    >
      {!open ? (
        /* 未开启：立体精灵球 / 数码核胶囊 */
        <button
          type="button"
          className={cn("cap-orb-btn", isDm && "is-dm")}
          onClick={handlePop}
          aria-label="点击开启精灵球"
        >
          <span className="cap-orb-aura" aria-hidden />
          <span className="cap-orb">
            <span className="cap-orb-top" />
            <span className="cap-orb-belt" />
            <span className="cap-orb-core" />
            <span className="cap-orb-shine" />
          </span>
          <span className="cap-orb-label">
            <b data-r={item.rarity}>{RARITY[item.rarity].label}</b>
            <i>点我弹开</i>
          </span>
        </button>
      ) : (
        /* 已开启：全息悬浮展台（可直接放招、听叫声） */
        <div className="cap-pedestal">
          <div className="cap-ped-head">
            <span className="cap-rar" data-r={item.rarity}>
              {item.shiny ? "✦ 异色 " : ""}
              {RARITY[item.rarity].label}
            </span>
            <span className="cap-badges">
              {item.digimon ? (
                <>
                  <i style={{ background: DIGIMON_LEVELS[item.digimon.level].color }}>{item.digimon.levelCn}</i>
                  <i style={{ background: DIGIMON_ATTRS[item.digimon.attr].color }}>{item.digimon.attrCn}</i>
                </>
              ) : (
                item.spirit!.types.map((t) => (
                  <i key={t} style={{ background: TYPES[t].color }}>{TYPES[t].cn}</i>
                ))
              )}
            </span>
          </div>

          <div
            ref={stageRef}
            className="cap-pet-stage"
            onClick={castFirstMove}
            title="点击立即试放招牌招式！"
          >
            <span className="gh-pet-body">
              <img
                src={src}
                alt={name}
                className={cn(
                  "cap-pet-img",
                  item.digimon && (item.digimon.has3d ? "dm-3d-img" : "dm-blend"),
                )}
                draggable={false}
                onError={() => {
                  if (src !== fallbackImg) setSrc(fallbackImg);
                }}
              />
            </span>
            <span className="cap-holo-disk" aria-hidden />
          </div>

          <div className="cap-pet-info">
            <strong>{name}</strong>
            <small>
              {item.spirit ? `${formatDexNo(item.spirit.dexId)} · ` : ""}
              {sub}
            </small>
          </div>

          <div className="cap-pet-btns">
            <button type="button" onClick={castFirstMove} title={moves[0]?.name}>
              ⚔️ {moves[0]?.name ?? "放招"}
            </button>
            {item.spirit && (
              <button type="button" onClick={() => playCry(item.spirit!.dexId)} title="播放原版叫声">
                🔊
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function CapsuleReveal({
  items,
  opened,
  onOpenOne,
  onOpenAll,
  onReset,
}: {
  items: CapsuleItem[];
  opened: Set<number>;
  onOpenOne: (index: number) => void;
  onOpenAll: () => void;
  onReset: () => void;
}) {
  const allOpen = items.length > 0 && opened.size >= items.length;

  /** 多米诺连环弹开：每隔 180ms 接连弹开未开的球，节奏感超爽 */
  const handleDominoOpen = () => {
    const remaining = items.map((_, i) => i).filter((i) => !opened.has(i));
    if (remaining.length === 0) return;
    remaining.forEach((idx, step) => {
      window.setTimeout(() => {
        const it = items[idx];
        if (step === 0 && it?.spirit) playCry(it.spirit.dexId);
        onOpenOne(idx);
      }, step * 180);
    });
    window.setTimeout(onOpenAll, remaining.length * 180 + 40);
  };

  return (
    <div className="cap-reveal">
      <div className="cap-grid">
        {items.map((item, index) => (
          <CapsuleSlot
            key={`${item.id}-${index}`}
            item={item}
            index={index}
            open={opened.has(index)}
            onOpen={() => onOpenOne(index)}
          />
        ))}
      </div>

      <div className="cap-toolbar">
        {!allOpen && (
          <button type="button" className="bx-btn bx-btn-shake" onClick={handleDominoOpen}>
            ⚡ 连环全开
          </button>
        )}
        <button type="button" className="bx-btn bx-btn-open" onClick={onReset}>
          🎁 再开一盒
        </button>
      </div>
    </div>
  );
}
