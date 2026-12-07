"""Enrich frontend/src/data/digimon-dex.json with CLEAN, level-ordered official evolutions,
fields, releaseDate, and xAntibody from cached digi-api.com data.

Fixes noisy card-game cross-evolutions and devolution loops by:
  1. Enforcing strict level progression (prior < current < next, with Ultimate->Ultimate Jogress allowed).
  2. Prioritizing canonical anime / same-family / same-attribute / 3D-featured evolutions first.
  3. Keeping up to 6 cleanest branches per side.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEX_PATH = ROOT / "frontend" / "src" / "data" / "digimon-dex.json"
API_CACHE = ROOT / ".cache" / "digi_api" / "all_details.json"

LEVEL_ORDER = {
    "baby1": 1,
    "baby2": 2,
    "child": 3,
    "adult": 4,
    "perfect": 5,
    "ultimate": 6,
    "armor": 4,
    "hybrid": 5,
    "unknown": 0,
}

# Canonical anime / flagship evolution edges (always pinned first!)
CANONICAL_EDGES: list[tuple[str, str]] = [
    # Adventure 01
    ("botamon", "koromon"), ("koromon", "agumon"), ("agumon", "greymon-first"), ("agumon", "geogreymon"),
    ("greymon-first", "metalgreymon-v"), ("metalgreymon-v", "wargreymon"), ("wargreymon", "omegamon"),
    ("punimon", "tunomon"), ("tunomon", "gabumon"), ("gabumon", "garurumon"),
    ("garurumon", "weregarurumon"), ("weregarurumon", "metalgarurumon"), ("metalgarurumon", "omegamon"),
    ("nyokimon", "pyocomon"), ("pyocomon", "piyomon"), ("piyomon", "birdramon"),
    ("birdramon", "garudamon"), ("garudamon", "hououmon"),
    ("babumon", "motimon"), ("motimon", "tentomon"), ("tentomon", "kabuterimon"),
    ("kabuterimon", "atlurkabuterimon"), ("atlurkabuterimon", "heraklekabuterimon"),
    ("yuramon", "tanemon"), ("tanemon", "palmon"), ("palmon", "togemon"),
    ("togemon", "lilimon"), ("lilimon", "rosemon"),
    ("pichimon", "pukamon"), ("pukamon", "gomamon"), ("gomamon", "ikkakumon"),
    ("ikkakumon", "zudomon"), ("zudomon", "vikemon"),
    ("poyomon", "tokomon"), ("tokomon", "patamon"), ("patamon", "angemon"),
    ("angemon", "holyangemon"), ("holyangemon", "seraphimon"),
    ("yukimibotamon", "nyaromon"), ("nyaromon", "plotmon"), ("plotmon", "tailmon"),
    ("tailmon", "angewomon"), ("angewomon", "ophanimon"), ("angewomon", "holydramon"),
    # Adventure 02
    ("chibomon", "chibimon"), ("chibimon", "v-mon"), ("v-mon", "xv-mon"),
    ("v-mon", "fladramon"), ("v-mon", "lighdramon"), ("v-mon", "magnamon"),
    ("xv-mon", "paildramon"), ("paildramon", "imperialdramon_dm"),
    ("imperialdramon_dm", "imperialdramon_fm"), ("imperialdramon_fm", "imperialdramon_pm"),
    ("leafmon", "minomon"), ("minomon", "wormmon"), ("wormmon", "stingmon"), ("stingmon", "paildramon"),
    # Tamers
    ("jarimon", "gigimon"), ("gigimon", "guilmon"), ("guilmon", "growmon"),
    ("growmon", "megalogrowmon"), ("megalogrowmon", "dukemon"), ("dukemon", "dukemon_crimson"),
    ("reremon", "pokomon"), ("pokomon", "renamon"), ("renamon", "kyubimon"),
    ("kyubimon", "taomon"), ("taomon", "sakuyamon"),
    ("zerimon", "gummymon"), ("gummymon", "terriermon"), ("terriermon", "galgomon"),
    ("galgomon", "rapidmon"), ("rapidmon", "saintgalgomon"),
    ("kiimon", "yarmon"), ("yarmon", "impmon"), ("impmon", "beelzebumon"), ("beelzebumon", "beelzebumon_blast"),
    # Savers & Royal Knights
    ("dorimon", "dorumon"), ("dorumon", "dorugamon"), ("dorugamon", "doruguremon"), ("doruguremon", "alphamon"),
    ("hackmon", "baohackmon"), ("baohackmon", "saviorhackmon"), ("saviorhackmon", "jesmon"),
]


def norm_key(s: str) -> str:
    return re.sub(r"[^a-z0-9]", "", s.lower())


def main() -> None:
    dex = json.loads(DEX_PATH.read_text(encoding="utf-8"))
    digimon_list: list[dict] = dex["digimon"]
    cache: dict[str, dict] = json.loads(API_CACHE.read_text(encoding="utf-8"))

    by_slug: dict[str, dict] = {d["slug"]: d for d in digimon_list}
    key_to_slug: dict[str, str] = {}
    for d in digimon_list:
        key_to_slug[norm_key(d["slug"])] = d["slug"]
        key_to_slug[norm_key(d["en"])] = d["slug"]

    api_by_key: dict[str, dict] = {norm_key(info["name"]): info for info in cache.values()}

    # Build canonical maps
    canon_next: dict[str, list[str]] = {}
    canon_prior: dict[str, list[str]] = {}
    for a, b in CANONICAL_EDGES:
        if a in by_slug and b in by_slug:
            canon_next.setdefault(a, []).append(b)
            canon_prior.setdefault(b, []).append(a)

    for d in digimon_list:
        d["lvCn"] = " ".join(d["lvCn"].split())
        slug = d["slug"]
        cur_ord = LEVEL_ORDER.get(d["lv"], 0)
        info = api_by_key.get(norm_key(d["en"])) or api_by_key.get(norm_key(slug))

        raw_prior: list[str] = list(canon_prior.get(slug, []))
        raw_next: list[str] = list(canon_next.get(slug, []))

        if info:
            for pname in info.get("prior", []):
                s = key_to_slug.get(norm_key(pname))
                if s and s != slug and s not in raw_prior:
                    raw_prior.append(s)
            for nname in info.get("next", []):
                s = key_to_slug.get(norm_key(nname))
                if s and s != slug and s not in raw_next:
                    raw_next.append(s)

        # Strict level filter
        clean_prior = []
        for ps in raw_prior:
            p = by_slug.get(ps)
            if not p:
                continue
            p_ord = LEVEL_ORDER.get(p["lv"], 0)
            is_canon = ps in canon_prior.get(slug, [])
            # Allow strictly lower level (ideal: cur_ord - 1), or Ultimate<-Ultimate Jogress if canonical
            if is_canon or (cur_ord > 0 and p_ord > 0 and p_ord < cur_ord and cur_ord - p_ord <= 2):
                clean_prior.append(ps)

        clean_next = []
        for ns in raw_next:
            n = by_slug.get(ns)
            if not n:
                continue
            n_ord = LEVEL_ORDER.get(n["lv"], 0)
            is_canon = ns in canon_next.get(slug, [])
            # Allow strictly higher level (ideal: cur_ord + 1), or Ultimate->Ultimate Jogress
            if is_canon or (
                cur_ord > 0
                and n_ord > 0
                and (
                    (n_ord > cur_ord and n_ord - cur_ord <= 2)
                    or (cur_ord == 6 and n_ord == 6 and ns in canon_next.get(slug, []))
                )
            ):
                clean_next.append(ns)

        # Rank: canonical first -> exact adjacent level (+/-1) -> same attribute -> has 3D model -> name similarity
        def rank_target(target_slug: str, is_next_dir: bool) -> tuple[int, int, int, int, int]:
            t = by_slug[target_slug]
            t_ord = LEVEL_ORDER.get(t["lv"], 0)
            is_canon = 1 if target_slug in (canon_next.get(slug, []) if is_next_dir else canon_prior.get(slug, [])) else 0
            exact_step = 1 if abs(t_ord - cur_ord) == 1 else 0
            same_attr = 1 if t["attr"] == d["attr"] else 0
            has_3d = 1 if t.get("img3d") else 0
            # Shared Chinese root character (e.g. 暴龙兽 / 机械暴龙兽 / 战斗暴龙兽)
            shared_cn = 1 if len(set(d["name"].replace("兽", "")) & set(t["name"].replace("兽", ""))) >= 1 else 0
            return (is_canon, exact_step, shared_cn, same_attr, has_3d)

        clean_prior.sort(key=lambda s: rank_target(s, False), reverse=True)
        clean_next.sort(key=lambda s: rank_target(s, True), reverse=True)

        if clean_prior:
            d["prior"] = clean_prior[:6]
        else:
            d.pop("prior", None)

        if clean_next:
            d["next"] = clean_next[:6]
        else:
            d.pop("next", None)

    DEX_PATH.write_text(json.dumps(dex, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # Verify iconic lines
    for s in ("koromon", "agumon", "greymon-first", "metalgreymon-v", "wargreymon", "omegamon", "gabumon", "patamon"):
        d = by_slug.get(s)
        if not d:
            continue
        pr = [by_slug[x]["name"] for x in d.get("prior", [])]
        nx = [by_slug[x]["name"] for x in d.get("next", [])]
        print(f"{d['name']} ({d['lvCn']}): 进化前={pr} | 进化后={nx}")


if __name__ == "__main__":
    main()
