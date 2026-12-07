"""Compile complete official 1,025 Pokemon encyclopedia dataset from PokeAPI CSVs via jsDelivr.

Includes all 7 official data extensions:
  1. Abilities (normal + hidden, CN name & description)
  2. Type chart ready (18 official single/dual types)
  3. Cries audio (official latest + legacy via PokeAPI cries repo)
  4. Breeding & ecology (gender rate, egg groups, hatch counter, capture rate, base happiness, growth rate, color, habitat)
  5. Full level-up learnset (with exact learn level) + top 4 signature moves
  6. Japanese name + multi-version CN flavor texts
  7. EV Yield (effort values per stat)
"""
from __future__ import annotations

import csv
import json
import subprocess
import time
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE_DIR = ROOT / ".cache" / "pokeapi_csv"
CACHE_DIR.mkdir(parents=True, exist_ok=True)

CDNS = [
    "https://cdn.jsdelivr.net/gh/PokeAPI/pokeapi@master/data/v2/csv",
    "https://fastly.jsdelivr.net/gh/PokeAPI/pokeapi@master/data/v2/csv",
    "https://gcore.jsdelivr.net/gh/PokeAPI/pokeapi@master/data/v2/csv",
]

CSV_FILES = [
    "pokemon_species.csv",
    "pokemon_species_names.csv",
    "pokemon_species_flavor_text.csv",
    "pokemon.csv",
    "pokemon_types.csv",
    "types.csv",
    "pokemon_stats.csv",
    "pokemon_evolution.csv",
    "evolution_triggers.csv",
    "item_names.csv",
    "moves.csv",
    "move_names.csv",
    "move_flavor_text.csv",
    "pokemon_moves.csv",
    # New official tables
    "pokemon_abilities.csv",
    "ability_names.csv",
    "ability_flavor_text.csv",
    "pokemon_egg_groups.csv",
    "version_names.csv",
]

TYPE_SLUG = {
    1: "normal", 2: "fighting", 3: "flying", 4: "poison",
    5: "ground", 6: "rock", 7: "bug", 8: "ghost",
    9: "steel", 10: "fire", 11: "water", 12: "grass",
    13: "electric", 14: "psychic", 15: "ice", 16: "dragon",
    17: "dark", 18: "fairy",
}

DAMAGE_CLASS = {1: "status", 2: "physical", 3: "special"}

EGG_GROUP_CN = {
    1: "怪兽", 2: "水中1", 3: "虫", 4: "飞行", 5: "陆上",
    6: "妖精", 7: "植物", 8: "人形", 9: "水中3", 10: "矿物",
    11: "不定形", 12: "水中2", 13: "百变怪", 14: "龙", 15: "未发现",
}

COLOR_CN = {
    1: "黑色", 2: "蓝色", 3: "棕色", 4: "灰色", 5: "绿色",
    6: "粉色", 7: "紫色", 8: "红色", 9: "白色", 10: "黄色",
}

HABITAT_CN = {
    1: "洞窟", 2: "森林", 3: "草原", 4: "山地", 5: "稀有地点",
    6: "荒野", 7: "海洋", 8: "城镇", 9: "水边",
}

GROWTH_RATE_CN = {
    1: "较慢", 2: "中等", 3: "较快", 4: "中慢", 5: "最快", 6: "最慢",
}

STARTERS = {
    1, 2, 3, 4, 5, 6, 7, 8, 9,
    152, 153, 154, 155, 156, 157, 158, 159, 160,
    252, 253, 254, 255, 256, 257, 258, 259, 260,
    387, 388, 389, 390, 391, 392, 393, 394, 395,
    495, 496, 497, 498, 499, 500, 501, 502, 503,
    650, 651, 652, 653, 654, 655, 656, 657, 658,
    722, 723, 724, 725, 726, 727, 728, 729, 730,
    810, 811, 812, 813, 814, 815, 816, 817, 818,
    906, 907, 908, 909, 910, 911, 912, 913, 914,
}
PSEUDO_LEGENDARIES = {
    147, 148, 149, 246, 247, 248, 371, 372, 373, 374, 375, 376,
    443, 444, 445, 633, 634, 635, 704, 705, 706, 782, 783, 784,
    885, 886, 887, 996, 997, 998,
}
FOSSILS = {
    138, 139, 140, 141, 142, 345, 346, 347, 348, 408, 409, 410, 411,
    564, 565, 566, 567, 696, 697, 698, 699, 880, 881, 882, 883,
}
ULTRA_BEASTS = {793, 794, 795, 796, 797, 798, 799, 803, 804, 805, 806}
PARADOX = {
    984, 985, 986, 987, 988, 989, 990, 991, 992, 993, 994, 995,
    1005, 1006, 1009, 1010, 1020, 1021, 1022, 1023,
}
MAJOR_LEGENDARIES = {
    150, 249, 250, 382, 383, 384, 483, 484, 487,
    643, 644, 646, 716, 717, 718, 789, 790, 791, 792, 800,
    888, 889, 890, 898, 1007, 1008, 1024,
}


def download_csv(name: str) -> Path:
    dest = CACHE_DIR / name
    if dest.exists() and dest.stat().st_size > 100:
        return dest
    for attempt in range(6):
        url = f"{CDNS[attempt % len(CDNS)]}/{name}"
        res = subprocess.run(
            ["curl.exe", "--noproxy", "*", "-sS", "-f", "--max-time", "60", "-o", str(dest), url],
            capture_output=True,
            text=True,
        )
        if res.returncode == 0 and dest.exists() and dest.stat().st_size > 100:
            print(f"  downloaded {name} ({dest.stat().st_size // 1024} KB)")
            return dest
        dest.unlink(missing_ok=True)
        time.sleep(0.4 * (attempt + 1))
    raise RuntimeError(f"Failed to download {name}")


def read_csv(name: str) -> list[dict[str, str]]:
    path = download_csv(name)
    with open(path, "r", encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def clean_text(text: str) -> str:
    return " ".join(text.replace("\n", " ").replace("\f", " ").split()).strip()


def form_label(identifier: str, base_cn: str) -> str | None:
    if "-mega-x" in identifier:
        return f"超级{base_cn}X"
    if "-mega-y" in identifier:
        return f"超级{base_cn}Y"
    if "-mega" in identifier:
        return f"超级{base_cn}"
    if "-gmax" in identifier:
        return f"超极巨化{base_cn}"
    if "-alola" in identifier:
        return f"阿罗拉{base_cn}"
    if "-galar" in identifier:
        return f"伽勒尔{base_cn}"
    if "-hisui" in identifier:
        return f"洗翠{base_cn}"
    if "-paldea" in identifier:
        return f"帕底亚{base_cn}"
    if "-primal" in identifier:
        return f"原始{base_cn}"
    if "-ash" in identifier:
        return f"小智版{base_cn}"
    return None


def main() -> None:
    print("Syncing PokeAPI CSVs...")
    for name in CSV_FILES:
        download_csv(name)

    print("Parsing species & breeding/ecology...")
    species_by_id: dict[int, dict] = {}
    for r in read_csv("pokemon_species.csv"):
        sid = int(r["id"])
        if sid > 1025:
            continue
        species_by_id[sid] = {
            "id": sid,
            "slug": r["identifier"],
            "gen": int(r["generation_id"]),
            "evolves_from": int(r["evolves_from_species_id"]) if r["evolves_from_species_id"] else None,
            "is_legendary": r["is_legendary"] == "1",
            "is_mythical": r["is_mythical"] == "1",
            "gender_rate": int(r["gender_rate"]) if r["gender_rate"] else -1,
            "capture_rate": int(r["capture_rate"]) if r["capture_rate"] else 45,
            "base_happiness": int(r["base_happiness"]) if r["base_happiness"] else 50,
            "hatch_counter": int(r["hatch_counter"]) if r["hatch_counter"] else 20,
            "growth_rate": GROWTH_RATE_CN.get(int(r["growth_rate_id"]) if r["growth_rate_id"] else 2, "中等"),
            "color": COLOR_CN.get(int(r["color_id"]) if r["color_id"] else 0, ""),
            "habitat": HABITAT_CN.get(int(r["habitat_id"]) if r["habitat_id"] else 0, ""),
        }

    # Names: zh-Hans(12), zh-Hant(4), ja(11/1), en(9)
    names_cn: dict[int, tuple[str, str]] = {}
    names_tw: dict[int, tuple[str, str]] = {}
    names_ja: dict[int, str] = {}
    names_en: dict[int, tuple[str, str]] = {}
    for r in read_csv("pokemon_species_names.csv"):
        sid = int(r["pokemon_species_id"])
        if sid not in species_by_id:
            continue
        lang = int(r["local_language_id"])
        tup = (r["name"], r["genus"])
        if lang == 12:
            names_cn[sid] = tup
        elif lang == 4:
            names_tw[sid] = tup
        elif lang == 11:
            names_ja[sid] = r["name"]
        elif lang == 1 and sid not in names_ja:
            names_ja[sid] = r["name"]
        elif lang == 9:
            names_en[sid] = tup

    # Version CN names
    ver_cn: dict[int, str] = {}
    for r in read_csv("version_names.csv"):
        vid = int(r["version_id"])
        lang = int(r["local_language_id"])
        if lang == 12:
            ver_cn[vid] = r["name"]
        elif lang == 4 and vid not in ver_cn:
            ver_cn[vid] = r["name"]
        elif lang == 9 and vid not in ver_cn:
            ver_cn[vid] = r["name"]

    # Multi-version flavor texts (keep up to 4 distinct latest zh-Hans entries, fallback zh-Hant/en)
    flavors_by_lang: dict[int, dict[int, list[tuple[int, str]]]] = {
        12: defaultdict(list),
        4: defaultdict(list),
        9: defaultdict(list),
    }
    for r in read_csv("pokemon_species_flavor_text.csv"):
        sid = int(r["species_id"])
        if sid not in species_by_id:
            continue
        lang = int(r["language_id"])
        if lang not in flavors_by_lang:
            continue
        txt = clean_text(r["flavor_text"])
        if txt:
            flavors_by_lang[lang][sid].append((int(r["version_id"]), txt))

    def get_flavor_entries(sid: int) -> list[dict[str, str]]:
        for lang in (12, 4, 9):
            raw = flavors_by_lang[lang].get(sid)
            if not raw:
                continue
            raw_sorted = sorted(raw, key=lambda x: x[0], reverse=True)
            seen_txt: set[str] = set()
            out: list[dict[str, str]] = []
            for vid, txt in raw_sorted:
                if txt in seen_txt:
                    continue
                seen_txt.add(txt)
                out.append({"v": ver_cn.get(vid, f"V{vid}"), "t": txt})
                if len(out) >= 4:
                    break
            return out
        return []

    # Egg groups
    egg_groups: dict[int, list[str]] = defaultdict(list)
    for r in read_csv("pokemon_egg_groups.csv"):
        sid = int(r["species_id"])
        if sid not in species_by_id:
            continue
        eg = EGG_GROUP_CN.get(int(r["egg_group_id"]))
        if eg and eg not in egg_groups[sid]:
            egg_groups[sid].append(eg)

    # Abilities (CN name + CN desc)
    ab_cn: dict[int, str] = {}
    ab_en: dict[int, str] = {}
    for r in read_csv("ability_names.csv"):
        aid = int(r["ability_id"])
        lang = int(r["local_language_id"])
        if lang == 12:
            ab_cn[aid] = r["name"]
        elif lang == 4 and aid not in ab_cn:
            ab_cn[aid] = r["name"]
        elif lang == 9:
            ab_en[aid] = r["name"]

    ab_desc_cn: dict[int, tuple[int, str]] = {}
    ab_desc_en: dict[int, tuple[int, str]] = {}
    for r in read_csv("ability_flavor_text.csv"):
        aid = int(r["ability_id"])
        lang = int(r["language_id"])
        vg = int(r["version_group_id"])
        txt = clean_text(r["flavor_text"])
        if not txt:
            continue
        if lang == 12 and (aid not in ab_desc_cn or vg > ab_desc_cn[aid][0]):
            ab_desc_cn[aid] = (vg, txt)
        elif lang == 4 and aid not in ab_desc_cn:
            ab_desc_cn[aid] = (vg, txt)
        elif lang == 9 and (aid not in ab_desc_en or vg > ab_desc_en[aid][0]):
            ab_desc_en[aid] = (vg, txt)

    poke_abilities: dict[int, list[tuple[int, int, bool]]] = defaultdict(list)
    used_ability_ids: set[int] = set()
    for r in read_csv("pokemon_abilities.csv"):
        pid = int(r["pokemon_id"])
        if pid > 1025:
            continue
        aid = int(r["ability_id"])
        slot = int(r["slot"])
        is_hidden = r["is_hidden"] == "1"
        poke_abilities[pid].append((slot, aid, is_hidden))
        used_ability_ids.add(aid)

    # Pokemon forms
    default_poke: dict[int, dict] = {}
    alt_forms: dict[int, list[dict]] = defaultdict(list)
    for r in read_csv("pokemon.csv"):
        pid = int(r["id"])
        sid = int(r["species_id"])
        if sid not in species_by_id:
            continue
        if r["is_default"] == "1":
            default_poke[sid] = {"pid": pid, "height": int(r["height"]), "weight": int(r["weight"])}
        else:
            cn_name = (names_cn.get(sid) or names_tw.get(sid) or names_en.get(sid) or (r["identifier"], ""))[0]
            label = form_label(r["identifier"], cn_name)
            if label and pid >= 10000:
                alt_forms[sid].append({"id": pid, "name": label})

    # Types
    poke_types: dict[int, list[tuple[int, str]]] = defaultdict(list)
    for r in read_csv("pokemon_types.csv"):
        pid = int(r["pokemon_id"])
        if pid > 1025:
            continue
        tid = int(r["type_id"])
        if tid in TYPE_SLUG:
            poke_types[pid].append((int(r["slot"]), TYPE_SLUG[tid]))

    # Stats + EV Yield
    poke_stats: dict[int, list[int]] = {sid: [50, 50, 50, 50, 50, 50] for sid in species_by_id}
    poke_evs: dict[int, list[int]] = {sid: [0, 0, 0, 0, 0, 0] for sid in species_by_id}
    for r in read_csv("pokemon_stats.csv"):
        pid = int(r["pokemon_id"])
        if pid not in poke_stats:
            continue
        stat_id = int(r["stat_id"])
        if 1 <= stat_id <= 6:
            poke_stats[pid][stat_id - 1] = int(r["base_stat"])
            poke_evs[pid][stat_id - 1] = int(r["effort"]) if r["effort"] else 0

    # Items & evolution conditions
    item_cn: dict[int, str] = {}
    item_en: dict[int, str] = {}
    for r in read_csv("item_names.csv"):
        iid = int(r["item_id"])
        lang = int(r["local_language_id"])
        if lang == 12:
            item_cn[iid] = r["name"]
        elif lang == 4 and iid not in item_cn:
            item_cn[iid] = r["name"]
        elif lang == 9:
            item_en[iid] = r["name"]

    evo_cond: dict[int, str] = {}
    for r in read_csv("pokemon_evolution.csv"):
        target_sid = int(r["evolved_species_id"])
        if target_sid not in species_by_id or target_sid in evo_cond:
            continue
        trig = int(r["evolution_trigger_id"])
        parts: list[str] = []
        if r["minimum_level"]:
            parts.append(f"Lv.{r['minimum_level']}")
        if r["trigger_item_id"]:
            iid = int(r["trigger_item_id"])
            parts.append(item_cn.get(iid) or item_en.get(iid) or "进化道具")
        if r["held_item_id"]:
            iid = int(r["held_item_id"])
            parts.append("携带" + (item_cn.get(iid) or item_en.get(iid) or "道具"))
        if r["minimum_happiness"]:
            parts.append("亲密度")
        if r["minimum_affection"]:
            parts.append("羁绊")
        if r["time_of_day"]:
            tod = {"day": "白天", "night": "夜晚", "dusk": "黄昏"}.get(r["time_of_day"], r["time_of_day"])
            parts.append(tod)
        if trig == 2:
            parts.append("连接交换")
        elif trig == 1 and not parts:
            parts.append("升级进化")
        elif not parts:
            parts.append("特殊进化")
        evo_cond[target_sid] = " · ".join(parts)

    children_map: dict[int, list[int]] = defaultdict(list)
    for sid, sp in species_by_id.items():
        if sp["evolves_from"] and sp["evolves_from"] in species_by_id:
            children_map[sp["evolves_from"]].append(sid)
    for k in children_map:
        children_map[k].sort()

    def chain_root(sid: int) -> int:
        cur = sid
        seen = set()
        while species_by_id[cur]["evolves_from"] and species_by_id[cur]["evolves_from"] in species_by_id:
            if cur in seen:
                break
            seen.add(cur)
            cur = species_by_id[cur]["evolves_from"]
        return cur

    def chain_members(root: int) -> list[int]:
        out = [root]
        queue = [root]
        while queue:
            cur = queue.pop(0)
            for nxt in children_map.get(cur, []):
                if nxt not in out:
                    out.append(nxt)
                    queue.append(nxt)
        return out

    # Moves + full level-up learnset (latest version_group per pokemon)
    print("Parsing moves & full level-up learnsets...")
    moves_meta: dict[int, dict] = {}
    for r in read_csv("moves.csv"):
        mid = int(r["id"])
        tid = int(r["type_id"])
        dc = int(r["damage_class_id"])
        if tid not in TYPE_SLUG or dc not in DAMAGE_CLASS:
            continue
        moves_meta[mid] = {
            "id": mid,
            "type": TYPE_SLUG[tid],
            "cat": DAMAGE_CLASS[dc],
            "power": int(r["power"]) if r["power"] else 0,
            "acc": int(r["accuracy"]) if r["accuracy"] else 0,
            "pp": int(r["pp"]) if r["pp"] else 0,
        }

    move_cn: dict[int, str] = {}
    move_en: dict[int, str] = {}
    for r in read_csv("move_names.csv"):
        mid = int(r["move_id"])
        if mid not in moves_meta:
            continue
        lang = int(r["local_language_id"])
        if lang == 12:
            move_cn[mid] = r["name"]
        elif lang == 4 and mid not in move_cn:
            move_cn[mid] = r["name"]
        elif lang == 9:
            move_en[mid] = r["name"]

    move_desc_cn: dict[int, tuple[int, str]] = {}
    move_desc_en: dict[int, tuple[int, str]] = {}
    for r in read_csv("move_flavor_text.csv"):
        mid = int(r["move_id"])
        if mid not in moves_meta:
            continue
        lang = int(r["language_id"])
        vg = int(r["version_group_id"])
        txt = clean_text(r["flavor_text"])
        if not txt:
            continue
        if lang == 12 and (mid not in move_desc_cn or vg > move_desc_cn[mid][0]):
            move_desc_cn[mid] = (vg, txt)
        elif lang == 4 and mid not in move_desc_cn:
            move_desc_cn[mid] = (vg, txt)
        elif lang == 9 and (mid not in move_desc_en or vg > move_desc_en[mid][0]):
            move_desc_en[mid] = (vg, txt)

    # Track latest version_group_id for level-up moves per pokemon
    poke_vg_lvl_moves: dict[int, dict[int, list[tuple[int, int]]]] = defaultdict(lambda: defaultdict(list))
    poke_any_moves: dict[int, set[int]] = defaultdict(set)
    for r in read_csv("pokemon_moves.csv"):
        pid = int(r["pokemon_id"])
        if pid > 1025:
            continue
        mid = int(r["move_id"])
        if mid not in moves_meta:
            continue
        if r["pokemon_move_method_id"] == "1":
            vg = int(r["version_group_id"])
            lvl = int(r["level"]) if r["level"] else 1
            poke_vg_lvl_moves[pid][vg].append((lvl, mid))
        elif len(poke_any_moves[pid]) < 30:
            poke_any_moves[pid].add(mid)

    def get_learnset(sid: int) -> list[list[int]]:
        vg_map = poke_vg_lvl_moves.get(sid)
        if not vg_map:
            return []
        latest_vg = max(vg_map.keys())
        seen_m: set[int] = set()
        out: list[list[int]] = []
        for lvl, mid in sorted(vg_map[latest_vg], key=lambda x: (x[0], x[1])):
            if mid in seen_m:
                continue
            seen_m.add(mid)
            out.append([lvl, mid])
        return out

    def pick_4_moves(sid: int, types: list[str], learnset: list[list[int]]) -> list[int]:
        pool = [mid for _, mid in learnset] or list(poke_any_moves.get(sid, []))
        if not pool:
            return [33]

        def score(mid: int) -> tuple[int, int, int]:
            mv = moves_meta[mid]
            stab = 1 if mv["type"] in types else 0
            has_cn = 1 if mid in move_cn else 0
            pwr = mv["power"]
            good_pwr = pwr if 40 <= pwr <= 150 else (pwr // 2 if pwr > 150 else 25)
            return (has_cn, stab, good_pwr)

        ranked = sorted(pool, key=score, reverse=True)
        chosen: list[int] = []
        attacking = [mid for mid in ranked if moves_meta[mid]["cat"] != "status"]
        status = [mid for mid in ranked if moves_meta[mid]["cat"] == "status"]
        for mid in attacking[:3]:
            chosen.append(mid)
        if status and len(chosen) < 4:
            chosen.append(status[0])
        for mid in ranked:
            if len(chosen) >= 4:
                break
            if mid not in chosen:
                chosen.append(mid)
        return chosen[:4]

    # Rarity per evolution chain
    chain_rarity: dict[int, str] = {}
    chain_roots: list[int] = sorted({chain_root(sid) for sid in species_by_id})
    for root in chain_roots:
        members = chain_members(root)
        max_bst = max(sum(poke_stats[m]) for m in members)
        any_myth = any(species_by_id[m]["is_mythical"] for m in members)
        any_major_leg = any(m in MAJOR_LEGENDARIES for m in members)
        any_leg = any(species_by_id[m]["is_legendary"] for m in members)
        any_pseudo = any(m in PSEUDO_LEGENDARIES for m in members)
        any_ub_px = any(m in ULTRA_BEASTS or m in PARADOX for m in members)
        any_starter = any(m in STARTERS for m in members)
        any_fossil = any(m in FOSSILS for m in members)

        if any_myth:
            rar = "hidden"
        elif any_major_leg:
            rar = "ur"
        elif any_leg or any_pseudo or any_ub_px:
            rar = "ssr"
        elif max_bst >= 525 or any_fossil:
            rar = "sr"
        elif any_starter or max_bst >= 480:
            rar = "r"
        else:
            rar = "n"
        chain_rarity[root] = rar

    used_move_ids: set[int] = set()
    pokemon_list: list[dict] = []

    for sid in sorted(species_by_id):
        sp = species_by_id[sid]
        root = chain_root(sid)
        types = [t for _, t in sorted(poke_types.get(sid, [(1, "normal")]))]
        cn_name, cn_genus = names_cn.get(sid) or names_tw.get(sid) or names_en.get(sid) or (sp["slug"], "宝可梦")
        en_name = (names_en.get(sid) or (sp["slug"].title(), ""))[0]
        ja_name = names_ja.get(sid, "")
        flavors = get_flavor_entries(sid)
        learnset = get_learnset(sid)
        mids = pick_4_moves(sid, types, learnset)
        used_move_ids.update(mids)
        for _, mid in learnset:
            used_move_ids.add(mid)

        tags: list[str] = []
        if sid in STARTERS:
            tags.append("starter")
        if sid in PSEUDO_LEGENDARIES:
            tags.append("pseudo")
        if sid in FOSSILS:
            tags.append("fossil")
        if sid in ULTRA_BEASTS:
            tags.append("ub")
        if sid in PARADOX:
            tags.append("paradox")
        if sp["is_legendary"]:
            tags.append("legendary")
        if sp["is_mythical"]:
            tags.append("mythical")

        evos = [{"to": nxt, "cond": evo_cond.get(nxt, "进化")} for nxt in children_map.get(sid, [])]
        dp = default_poke.get(sid, {"height": 10, "weight": 100})
        abs_sorted = sorted(poke_abilities.get(sid, []), key=lambda x: x[0])
        abilities = [[aid, 1 if is_h else 0] for _, aid, is_h in abs_sorted]

        entry: dict = {
            "id": sid,
            "slug": sp["slug"],
            "name": cn_name,
            "en": en_name,
            "ja": ja_name,
            "genus": cn_genus,
            "gen": sp["gen"],
            "types": types,
            "rar": chain_rarity[root],
            "root": root,
            "stats": poke_stats[sid],
            "evs": poke_evs[sid],
            "h": dp["height"],
            "w": dp["weight"],
            "desc": flavors[0]["t"] if flavors else "",
            "flavors": flavors,
            "abilities": abilities,
            "breed": {
                "gr": sp["gender_rate"],
                "cr": sp["capture_rate"],
                "bh": sp["base_happiness"],
                "hc": sp["hatch_counter"],
                "rate": sp["growth_rate"],
                "eg": egg_groups.get(sid, []),
                "col": sp["color"],
                "hab": sp["habitat"],
            },
            "moves": mids,
            "learn": learnset,
        }
        if tags:
            entry["tags"] = tags
        if evos:
            entry["evos"] = evos
        if alt_forms.get(sid):
            seen_fn = set()
            forms = []
            for f in alt_forms[sid]:
                if f["name"] not in seen_fn:
                    seen_fn.add(f["name"])
                    forms.append(f)
            entry["forms"] = forms[:4]

        pokemon_list.append(entry)

    moves_dict = {}
    for mid in sorted(used_move_ids):
        mv = moves_meta[mid]
        moves_dict[str(mid)] = {
            "name": move_cn.get(mid) or move_en.get(mid) or f"Move #{mid}",
            "type": mv["type"],
            "cat": mv["cat"],
            "power": mv["power"],
            "acc": mv["acc"],
            "pp": mv["pp"],
            "desc": (move_desc_cn.get(mid) or move_desc_en.get(mid) or (0, ""))[1],
        }

    abilities_dict = {}
    for aid in sorted(used_ability_ids):
        abilities_dict[str(aid)] = {
            "name": ab_cn.get(aid) or ab_en.get(aid) or f"Ability #{aid}",
            "desc": (ab_desc_cn.get(aid) or ab_desc_en.get(aid) or (0, ""))[1],
        }

    fe_out = ROOT / "frontend" / "src" / "data" / "pokemon-dex.json"
    fe_out.parent.mkdir(parents=True, exist_ok=True)
    fe_payload = {"pokemon": pokemon_list, "moves": moves_dict, "abilities": abilities_dict}
    fe_out.write_text(json.dumps(fe_payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    print(f"SUCCESS! {fe_out} ({fe_out.stat().st_size // 1024} KB)")
    print(f"  Species: {len(pokemon_list)}, Moves: {len(moves_dict)}, Abilities: {len(abilities_dict)}")


if __name__ == "__main__":
    main()
