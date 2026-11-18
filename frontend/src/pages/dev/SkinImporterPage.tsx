import { useMemo, useRef, useState } from "react";

import { SPIRITS, SPIRIT_NO } from "@/lib/blindbag/spirits";
import { STAGE_DEFS } from "@/lib/blindbag/evolution";
import { BODY_PLAN, RARITY, TYPES } from "@/lib/blindbag/types";
import { cn } from "@/lib/utils";

/**
 * 【开发工具】皮肤导入器：把你自己的图拖进来，自动改名落盘到
 * custom 皮肤目录（assets/blindbag/custom/），全站即时生效。
 * 仅 dev server 可用（写入走 /__skin-import 端点）。
 */

interface Imported {
  id: string;
  stage: number;
  url: string;
}

async function resizeImage(file: File, max = 512): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return canvas.toDataURL("image/png");
}

export function SkinImporterPage() {
  const [id, setId] = useState<string>(SPIRITS[0].id);
  const [stage, setStage] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "ready" | "saving" | "done" | "error">("idle");
  const [log, setLog] = useState<string[]>([]);
  const fileRef = useRef<File | null>(null);
  const spirit = useMemo(() => SPIRITS.find((s) => s.id === id)!, [id]);

  const take = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setStatus("error");
      setLog((l) => ["这不是图片文件", ...l]);
      return;
    }
    fileRef.current = file;
    setPreview(await resizeImage(file));
    setStatus("ready");
  };

  const import_ = async () => {
    if (!fileRef.current) return;
    setStatus("saving");
    const dataUrl = await resizeImage(fileRef.current);
    const resp = await fetch("/__skin-import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, stage, dataUrl }),
    });
    if (resp.ok) {
      setStatus("done");
      setLog((l) => [`${spirit.name} ${STAGE_DEFS[stage].cn} ✓ 已生效`, ...l].slice(0, 8));
    } else {
      setStatus("error");
      setLog((l) => [`导入失败：${resp.status}`, ...l].slice(0, 8));
    }
  };

  return (
    <div className="skin-importer">
      <h1 className="si-title">🎨 皮肤导入器</h1>
      <p className="si-sub">
        把你喜欢的图 <b>拖进下面的框</b>（或点框选文件）→ 选宠物和阶段 → 点「导入」→ 图鉴/卡面/草地立即生效。
        图会自动缩放，透明背景 PNG 效果最好。
      </p>

      <div className="si-body">
        {/* 左：宠物选择 */}
        <div className="si-picker">
          <div className="si-label">1 · 选宠物（{SPIRITS.length} 只）</div>
          <div className="si-species">
            {SPIRITS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={cn("si-species-btn", id === s.id && "is-on")}
                onClick={() => setId(s.id)}
                title={`${TYPES[s.type].cn}系 · ${BODY_PLAN[s.plan].cn} · ${RARITY[s.rar].cn}`}
              >
                <i>NO.{String(SPIRIT_NO[s.id]).padStart(3, "0")}</i>
                {s.name}
              </button>
            ))}
          </div>
        </div>

        {/* 中：拖图框 */}
        <div className="si-dropzone-col">
          <div className="si-label">2 · 拖图进来 / 点框选图</div>
          <div
            className={cn("si-dropzone", status === "ready" && "has-img", status === "error" && "is-err")}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) take(f);
            }}
>
            {preview ? (
              <img src={preview} alt="预览" />
            ) : (
              <span>
                把图拖到这里
                <br />
                <small>或点击选择文件</small>
              </span>
            )}
          </div>
          {/* 隐藏 input 的替代：直接弹文件选择 */}
          <button
            type="button"
            className="si-pick"
            onClick={() => {
              const input = document.createElement("input");
              input.type = "file";
              input.accept = "image/*";
              input.onchange = () => input.files?.[0] && take(input.files[0]);
              input.click();
            }}
          >
            点击选择图片文件
          </button>
        </div>

        {/* 右：阶段 + 导入 */}
        <div className="si-commit">
          <div className="si-label">3 · 选阶段</div>
          <div className="si-stages">
            {STAGE_DEFS.map((d) => (
              <button
                key={d.no}
                type="button"
                className={cn("si-stage-btn", stage === d.no && "is-on")}
                onClick={() => setStage(d.no)}
              >
                {d.cn}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={cn(
              "si-import-btn",
              status === "done" && "is-done",
              (status === "ready" || status === "done") && "can",
            )}
            disabled={status === "saving"}
            onClick={import_}
          >
            {status === "saving" ? "导入中…" : status === "done" ? "✓ 已生效！继续换下一张" : "导 入"}
          </button>
          <div className="si-target">
            目标：<b>{spirit.name}</b> · {STAGE_DEFS[stage].cn}
            <br />
            <small>
              {TYPES[spirit.type].cn}系 · {BODY_PLAN[spirit.plan].cn} · {RARITY[spirit.rar].cn}
            </small>
          </div>
          <div className="si-log">
            {log.map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
