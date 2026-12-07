import { useMemo, useState } from "react";

import { PetIcon } from "@/components/blindbag/PetIcon";
import { ALL_POKEMON, formatDexNo } from "@/lib/blindbag/spirits";
import { TYPES } from "@/lib/blindbag/types";

/** 开发期自定义立绘覆盖工具（/skin-importer，仅 dev 可见） */
export function SkinImporterPage() {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("25");
  const [status, setStatus] = useState("");

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = q
      ? ALL_POKEMON.filter(
          (p) => p.name.toLowerCase().includes(q) || String(p.dexId).includes(q) || p.en.toLowerCase().includes(q),
        )
      : ALL_POKEMON;
    return base.slice(0, 60);
  }, [query]);

  const current = ALL_POKEMON.find((p) => p.id === selectedId) ?? ALL_POKEMON[0];

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const resp = await fetch("/__skin-import", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id: current.id, stage: 0, dataUrl: reader.result }),
        });
        setStatus(resp.ok ? `已保存 ${current.name} 自定义立绘` : `保存失败：${resp.status}`);
      } catch (err) {
        setStatus(`保存出错：${String(err)}`);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="skin-importer">
      <h1>宝可梦自定义立绘覆盖（DEV）</h1>
      <input
        type="search"
        placeholder="搜索宝可梦名或编号..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="flex flex-wrap gap-2 my-3">
        {list.map((p) => (
          <button
            key={p.id}
            type="button"
            className="px-2 py-1 text-xs rounded border"
            onClick={() => setSelectedId(p.id)}
          >
            {formatDexNo(p.dexId)} {p.name}
          </button>
        ))}
      </div>
      {current && (
        <div className="flex items-center gap-4 mt-4">
          <div style={{ width: 120, height: 120 }}>
            <PetIcon dexId={current.dexId} />
          </div>
          <div>
            <h2>{formatDexNo(current.dexId)} {current.name} ({current.types.map((t) => TYPES[t].cn).join("/")})</h2>
            <input type="file" accept="image/png,image/webp,image/jpeg" onChange={(e) => handleFile(e.target.files?.[0])} />
            {status && <p className="text-xs mt-2">{status}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
