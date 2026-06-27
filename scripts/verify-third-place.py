#!/usr/bin/env python3
"""Print projected Best 3rd R32 assignments from matches.json."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
annex_text = (ROOT / "src" / "lib" / "annex-c.ts").read_text(encoding="utf-8")
winners = re.search(r'ANNEX_C_WINNERS = \[(.*?)\]', annex_text, re.S).group(1)
winners = re.findall(r'"([A-L])"', winners)
rows = re.findall(r'"([A-L]{8})"', annex_text)

data = json.loads((ROOT / "data" / "matches.json").read_text(encoding="utf-8"))
standings = {}
for group, teams in data["groups"].items():
    table = {t: {"pts": 0, "gd": 0, "gf": 0, "team": t} for t in teams}
    for m in data["matches"]:
        if m.get("group") != group or m["status"] != "finished" or not m.get("score"):
            continue
        sh, sa = m["score"]["home"], m["score"]["away"]
        for team, gf, ga in ((m["home"], sh, sa), (m["away"], sa, sh)):
            s = table[team]
            s["gf"] += gf
            s["gd"] += gf - ga
            s["pts"] += 3 if gf > ga else (1 if gf == ga else 0)
    rows_sorted = sorted(table.values(), key=lambda r: (-r["pts"], -r["gd"], -r["gf"]))
    standings[group] = rows_sorted

third = [(g, standings[g][2]) for g in sorted(standings)]
third.sort(key=lambda x: (-x[1]["pts"], -x[1]["gd"], -x[1]["gf"], x[0]))
qualified = [g for g, _ in third[:8]]
key = "".join(sorted(qualified))
row = next(r for r in rows if "".join(sorted(r)) == key)
annex = dict(zip(winners, row))

print("Qualified 3rd-place groups:", " ".join(qualified))
for m in data["matches"]:
    if "Best 3rd" not in m.get("away", "") and "Best 3rd" not in m.get("home", ""):
        continue
    if "Best 3rd" in m["away"]:
        wg = re.match(r"Group ([A-L]) Winner", m["home"])
        tg = annex.get(wg.group(1)) if wg else None
        team = standings[tg][2]["team"] if tg else "?"
        print(f"#{m['id']} {m['home']} vs {team} (3rd {tg})")
