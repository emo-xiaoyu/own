"""Compile complete official Simplified Chinese Digimon Reference Book dataset from digimon.net.

Generates:
  1. frontend/src/data/digimon-dex.json   (full ~1,300+ official CN Digimon encyclopedia)
  2. backend/app/data/digimon_pools.json  (gacha pools by attribute/theme & rarity)
"""
from __future__ import annotations

import concurrent.futures
import html
import json
import re
import subprocess
import time
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE_DIR = ROOT / ".cache" / "digimon_ref"
CACHE_DIR.mkdir(parents=True, exist_ok=True)
DETAIL_CACHE = CACHE_DIR / "details.json"

LIST_URL = "https://digimon.net/reference_zh-CHS/request.php"
DETAIL_URL = "https://digimon.net/reference_zh-CHS/detail.php?directory_name="

# Legendary / Royal Knights / Seven Demon Lords / Super-Ultimate highlights -> hidden tier
HIDDEN_SLUGS = {
    "omegamon", "omegamon_merciful", "omegamon_zwart", "omegamon_x", "omegamon_alter-s",
    "alphamon", "alphamon_ouryuken", "dukemon", "dukemon_crimson", "dukemon_x",
    "imperialdramon_pm", "susanoomon", "lucemon_falldown", "lucemon_satan",
    "beelzebumon_blast", "beelzebumon_x", "ulforcevdramon", "ulforcevdramon_x",
    "jesmon", "jesmon_gx", "jesmon_x", "examons", "examon", "examons_x",
    "magnamon", "magnamon_x", "gallantmon", "millenniummon", "zeedmillenniummon",
    "apocalymon", "armagemon", "chaosmon", "fanglongmon", "huanglongmon",
    "mastemon", "grace_novamon", "gracenovamon", "ragnalordmon", "shoutmon_x7_sm",
    "shinegreymon_bm", "miragegaogamon_bm", "rosemon_bm", "ravemon_bm",
    "belphemon_rm", "lilithmon", "leviamon", "barbamon", "demon", "ogudomon",
    "chronomon_hm", "wargreymon_x", "metalgarurumon_x", "seraphimon", "ophanimon",
}


def curl_get(url: str, timeout: int = 20) -> str:
    for attempt in range(4):
        res = subprocess.run(
            [
                "curl.exe", "--noproxy", "*", "-sS", "-f",
                "--max-time", str(timeout),
                "-H", "Referer: https://digimon.net/reference_zh-CHS/",
                "-H", "X-Requested-With: XMLHttpRequest",
                "-H", "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                url,
            ],
            capture_output=True,
        )
        if res.returncode == 0 and res.stdout:
            return res.stdout.decode("utf-8", errors="replace")
        time.sleep(0.35 * (attempt + 1))
    return ""


def fetch_all_rows() -> list[dict]:
    list_cache = CACHE_DIR / "rows.json"
    if list_cache.exists() and list_cache.stat().st_size > 10000:
        return json.loads(list_cache.read_text(encoding="utf-8"))

    rows: list[dict] = []
    seen: set[str] = set()
    offset = 0
    while True:
        raw = curl_get(f"{LIST_URL}?next={offset}&digimon_name=&name=&digimon_level=&attribute=&type=")
        if not raw:
            break
        data = json.loads(raw)
        batch = data.get("rows") or []
        if not batch:
            break
        added = 0
        for r in batch:
            slug = r.get("directory_name", "").strip()
            if not slug or slug in seen:
                continue
            seen.add(slug)
            rows.append({
                "slug": slug,
                "name": (r.get("name") or slug).strip(),
                "level": (r.get("level") or "").strip(),
                "level_order": int(r.get("level_order") or 0),
            })
            added += 1
        nxt = data.get("next")
        print(f"  fetched offset={offset}, batch={len(batch)}, total={len(rows)}, next={nxt}")
        if not nxt or added == 0 or int(nxt) <= offset:
            break
        offset = int(nxt)

    list_cache.write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
    return rows


def clean_html(s: str) -> str:
    s = re.sub(r"<br\s*/?>", "\n", s, flags=re.I)
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s)
    return " ".join(s.split()).strip()


def parse_detail(slug: str) -> dict:
    raw = curl_get(f"{DETAIL_URL}{slug}", timeout=18)
    if not raw:
        return {}

    en_m = re.search(r'<div class="c-titleSet__sub">([^<]+)</div>', raw)
    en_name = html.unescape(en_m.group(1)).strip() if en_m else slug.replace("_", " ").title()

    fields: dict[str, str] = {}
    for dt, dd in re.findall(r"<dt[^>]*>(.*?)</dt>\s*<dd[^>]*>(.*?)</dd>", raw, flags=re.S):
        k = clean_html(dt)
        v = html.unescape(re.sub(r"<br\s*/?>", "\n", dd, flags=re.I))
        v = re.sub(r"<[^>]+>", "", v).strip()
        fields[k] = v

    prof_m = re.search(r'<p class="p-ref__txt -txtProfile">(.*?)</p>', raw, flags=re.S)
    desc = clean_html(prof_m.group(1)) if prof_m else ""

    raw_skills = fields.get("必杀技", "")
    skills = [
        s.strip("・•· \t\r\n")
        for s in re.split(r"[\n・•]", raw_skills)
        if s.strip("・•· \t\r\n")
    ]

    # Related Digimon slugs on official page
    rel_slugs = []
    for m in re.findall(r'detail\.php\?directory_name=([a-zA-Z0-9_\-]+)', raw):
        if m != slug and m not in rel_slugs:
            rel_slugs.append(m)

    return {
        "en": en_name,
        "level": fields.get("等级", ""),
        "type": fields.get("类型", ""),
        "attr": fields.get("属性", ""),
        "skills": skills[:8],
        "desc": desc,
        "rel": rel_slugs[:8],
    }


def norm_attr(attr: str) -> str:
    if "疫苗" in attr:
        return "vaccine"
    if "数据" in attr:
        return "data"
    if "病毒" in attr:
        return "virus"
    if "自由" in attr:
        return "free"
    if "可变" in attr:
        return "variable"
    return "unknown"


def norm_level(level: str) -> str:
    if "幼年期Ⅰ" in level or "幼年期I" in level or "幼年期1" in level:
        return "baby1"
    if "幼年期Ⅱ" in level or "幼年期II" in level or "幼年期2" in level:
        return "baby2"
    if "成长" in level:
        return "child"
    if "成熟" in level:
        return "adult"
    if "完全" in level:
        return "perfect"
    if "究极" in level or "超究极" in level:
        return "ultimate"
    if "装甲" in level:
        return "armor"
    if "混合" in level:
        return "hybrid"
    return "unknown"


def calc_rarity(slug: str, level_key: str, name: str) -> str:
    if slug in HIDDEN_SLUGS or (level_key == "ultimate" and ("X抗体" in name or "_x" in slug or "爆裂" in name or "圣骑士" in name)):
        return "hidden"
    if level_key == "ultimate":
        return "ur"
    if level_key in ("perfect", "hybrid"):
        return "ssr"
    if level_key in ("adult", "armor"):
        return "sr"
    if level_key == "child":
        return "r"
    return "n"


def main() -> None:
    print("1. Fetching official Simplified Chinese Digimon list from digimon.net...")
    rows = fetch_all_rows()
    print(f"   Total official Digimon: {len(rows)}")

    cached_details: dict[str, dict] = {}
    if DETAIL_CACHE.exists():
        try:
            cached_details = json.loads(DETAIL_CACHE.read_text(encoding="utf-8"))
        except Exception:
            cached_details = {}

    todo = [r["slug"] for r in rows if r["slug"] not in cached_details or not cached_details[r["slug"]].get("desc")]
    print(f"2. Fetching details for {len(todo)} Digimon (cached: {len(rows) - len(todo)})...")

    if todo:
        done = 0
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
            futs = {pool.submit(parse_detail, slug): slug for slug in todo}
            for fut in concurrent.futures.as_completed(futs):
                slug = futs[fut]
                try:
                    info = fut.result()
                    if info:
                        cached_details[slug] = info
                except Exception:
                    pass
                done += 1
                if done % 150 == 0 or done == len(todo):
                    print(f"   progress: {done}/{len(todo)}")
                    DETAIL_CACHE.write_text(json.dumps(cached_details, ensure_ascii=False), encoding="utf-8")

    # Sort nicely: classic/shorter slugs or by level_order then name
    valid_slugs = {r["slug"] for r in rows}
    digimon_list: list[dict] = []

    for idx, r in enumerate(rows, start=1):
        slug = r["slug"]
        d = cached_details.get(slug, {})
        lvl_cn = d.get("level") or r["level"] or "未知"
        lvl_key = norm_level(lvl_cn)
        attr_cn = d.get("attr") or "无"
        attr_key = norm_attr(attr_cn)
        rar = calc_rarity(slug, lvl_key, r["name"])
        rel = [s for s in d.get("rel", []) if s in valid_slugs]

        entry = {
            "no": idx,
            "slug": slug,
            "name": r["name"],
            "en": d.get("en") or slug.replace("_", " ").title(),
            "lv": lvl_key,
            "lvCn": lvl_cn,
            "attr": attr_key,
            "attrCn": attr_cn,
            "type": d.get("type") or "未知型",
            "rar": rar,
            "skills": d.get("skills") or ["数码冲击"],
            "desc": d.get("desc") or f"{r['name']}，{lvl_cn}{d.get('type') or '数码宝贝'}。",
        }
        if rel:
            entry["rel"] = rel
        digimon_list.append(entry)

    # Write frontend JSON
    fe_out = ROOT / "frontend" / "src" / "data" / "digimon-dex.json"
    fe_out.parent.mkdir(parents=True, exist_ok=True)
    fe_out.write_text(
        json.dumps({"digimon": digimon_list}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    # Write backend pools JSON (ids prefixed with "dm:" so they never collide with Pokemon numeric ids)
    RAR_KEYS = ("n", "r", "sr", "ssr", "ur", "hidden")
    pools_all: dict[str, list[str]] = defaultdict(list)
    pools_series: dict[str, dict[str, list[str]]] = {
        "digi_vaccine": defaultdict(list),
        "digi_data": defaultdict(list),
        "digi_virus": defaultdict(list),
        "digi_free": defaultdict(list),
        "digi_ultimate": defaultdict(list),
    }

    for item in digimon_list:
        did = f"dm:{item['slug']}"
        rar = item["rar"]
        pools_all[rar].append(did)
        if item["attr"] == "vaccine":
            pools_series["digi_vaccine"][rar].append(did)
        elif item["attr"] == "data":
            pools_series["digi_data"][rar].append(did)
        elif item["attr"] == "virus":
            pools_series["digi_virus"][rar].append(did)
        elif item["attr"] in ("free", "variable"):
            pools_series["digi_free"][rar].append(did)
        if item["lv"] in ("perfect", "ultimate"):
            pools_series["digi_ultimate"][rar].append(did)

    be_out = ROOT / "backend" / "app" / "data" / "digimon_pools.json"
    be_out.parent.mkdir(parents=True, exist_ok=True)
    be_payload = {
        "total": len(digimon_list),
        "digi_all": {k: pools_all[k] for k in RAR_KEYS},
        "series": {
            sk: {k: sv[k] for k in RAR_KEYS}
            for sk, sv in pools_series.items()
        },
    }
    be_out.write_text(json.dumps(be_payload, ensure_ascii=False, indent=2), encoding="utf-8")

    print("SUCCESS!")
    print(f"  Frontend digimon-dex.json: {fe_out} ({fe_out.stat().st_size // 1024} KB)")
    print(f"  Backend digimon_pools.json: {be_out} ({be_out.stat().st_size // 1024} KB)")
    print("  Rarity distribution:", {k: len(v) for k, v in be_payload["digi_all"].items()})


if __name__ == "__main__":
    main()
