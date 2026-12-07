"""Fetch official 3D transparent PNG renders from Wikimon 3D game categories
(Time Stranger, Digimon Linkz, Digimon Masters, Savers Another Mission)
and attach `img3d` URLs to matching entries in frontend/src/data/digimon-dex.json.
"""
from __future__ import annotations

import json
import re
import subprocess
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEX_PATH = ROOT / "frontend" / "src" / "data" / "digimon-dex.json"

# Priority order: highest quality 3D transparent models first
CATEGORIES = [
    ("Category:Video_Game_Images_(Digimon_Story:_Time_Stranger)", "ts"),
    ("Category:Video_Game_Images_(Digimon_Linkz)", "linkz"),
    ("Category:Video_Game_Images_(Digimon_Masters)", "dmo"),
    ("Category:Video_Game_Images_(Digimon_Savers:_Another_Mission)", "dsam"),
]


def norm_key(s: str) -> str:
    return re.sub(r"[^a-z0-9]", "", s.lower())


def curl_json(url: str) -> dict:
    res = subprocess.run(
        ["curl.exe", "--noproxy", "*", "-sS", "-f", "--max-time", "20", url],
        capture_output=True,
    )
    if res.returncode != 0 or not res.stdout:
        raise RuntimeError(f"curl failed for {url}")
    return json.loads(res.stdout.decode("utf-8", errors="replace"))


def extract_base_name(fname: str, tag: str) -> str | None:
    if not fname.lower().endswith(".png"):
        return None
    low = fname.lower()
    # Skip UI icons, screenshots, logos, banners, cards, sprites
    if any(bad in low for bad in ("icon", "screenshot", "logo", "banner", "card", "map", "bg", "title", "menu", "item", "egg", "dot", "vpet")):
        return None

    stem = fname[:-4]
    if tag == "ts":
        m = re.match(r"^(.+?)[\s_]Model[\s_]TS$", stem, flags=re.I)
        return m.group(1) if m else None
    if tag == "linkz":
        stem = re.sub(r"[\s_]?linkz\d*$", "", stem, flags=re.I)
        return stem
    if tag == "dmo":
        # e.g. OmegamonDMO, Agumon2006DMO, Wargreymon_dmo, Metalgarurumon_DM
        stem = re.sub(r"[\s_]?(dmo|dm)\d*$", "", stem, flags=re.I)
        stem = re.sub(r"\d+$", "", stem)
        return stem
    if tag == "dsam":
        stem = re.sub(r"[\s_]?(art[\s_])?dsam\d*$", "", stem, flags=re.I)
        return stem
    return None


def fetch_category_models(category: str, tag: str, out: dict[str, str]) -> int:
    gcmcontinue = ""
    added = 0
    while True:
        params = {
            "action": "query",
            "generator": "categorymembers",
            "gcmtitle": category,
            "gcmnamespace": "6",
            "gcmlimit": "50",
            "prop": "imageinfo",
            "iiprop": "url|size",
            "format": "json",
        }
        if gcmcontinue:
            params["gcmcontinue"] = gcmcontinue
        url = "https://wikimon.net/api.php?" + urllib.parse.urlencode(params)
        data = curl_json(url)
        pages = data.get("query", {}).get("pages", {})
        for p in pages.values():
            title: str = p.get("title", "")
            ii = (p.get("imageinfo") or [{}])[0]
            img_url: str = ii.get("url", "")
            w = ii.get("width", 0)
            h = ii.get("height", 0)
            if not img_url or w < 120 or h < 120:
                continue
            fname = title.replace("File:", "")
            base = extract_base_name(fname, tag)
            if not base:
                continue
            k = norm_key(base)
            if k and k not in out:
                out[k] = img_url
                added += 1

        cont = data.get("continue", {}).get("gcmcontinue", "")
        if not cont:
            break
        gcmcontinue = cont

    print(f"  {tag}: +{added} clean 3D transparent PNGs")
    return added


def main() -> None:
    models: dict[str, str] = {}
    for cat, tag in CATEGORIES:
        fetch_category_models(cat, tag, models)
    print(f"Total unique 3D model renders collected: {len(models)}")

    dex = json.loads(DEX_PATH.read_text(encoding="utf-8"))
    digimon_list: list[dict] = dex["digimon"]

    matched = 0
    for d in digimon_list:
        k_en = norm_key(d["en"])
        k_slug = norm_key(d["slug"])
        url = models.get(k_en) or models.get(k_slug)
        if url:
            d["img3d"] = url
            matched += 1
        else:
            d.pop("img3d", None)

    DEX_PATH.write_text(json.dumps(dex, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"SUCCESS! Matched {matched}/{len(digimon_list)} Digimon with official 3D transparent renders.")
    for d in digimon_list:
        if d["slug"] in ("agumon", "wargreymon", "omegamon", "metalgarurumon", "dukemon", "angewomon"):
            print(f"  {d['name']} -> {d.get('img3d', '(2D fallback)')}")


if __name__ == "__main__":
    main()
