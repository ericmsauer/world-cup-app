#!/usr/bin/env python3
"""Debug bracket resolution — compare placeholders to group standings."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
data = json.loads((ROOT / "data/matches.json").read_text(encoding="utf-8"))
groups = data["groups"]
matches = data["matches"]

standings: dict[str, list[tuple[str, int, int, int]]] = {}
for g, teams in groups.items():
    table = {t: [0, 0, 0] for t in teams}  # pts, gd, gf
    for m in matches:
        if m.get("group") != g or m["status"] != "finished" or not m["score"]:
            continue
        h, a = m["home"], m["away"]
        sh, sa = m["score"]["home"], m["score"]["away"]
        table[h][1] += sh - sa
        table[h][2] += sh
        table[a][1] += sa - sh
        table[a][2] += sa
        if sh > sa:
            table[h][0] += 3
        elif sh < sa:
            table[a][0] += 3
        else:
            table[h][0] += 1
            table[a][0] += 1
    standings[g] = sorted(
        ((team, *stats) for team, stats in table.items()),
        key=lambda r: (-r[1], -r[2], -r[3]),
    )

print("Group standings (W / RU / 3rd):")
for g in sorted(standings):
    rows = standings[g]
    labels = ["W", "RU", "3rd"]
    print(f"  {g}: " + ", ".join(f"{labels[i]}={rows[i][0]}({rows[i][1]}pts)" for i in range(3)))

by_id = {m["id"]: m for m in matches}

PENALTY = {74: "away", 75: "away", 88: "away"}


def resolve_label(label: str, match: dict, side: str) -> str:
  # simplified mirror of TS resolver
  import re
  mw = re.fullmatch(r"Winner (\d+)", label)
  if mw:
    src = by_id[int(mw.group(1))]
    if not src.get("winner") or not src.get("score"):
      return label
    rh = resolve_label(src["home"], src, "home")
    ra = resolve_label(src["away"], src, "away")
    w = src["winner"]
    if w == src["home"]:
      return rh
    if w == src["away"]:
      return ra
    return w
  gw = re.fullmatch(r"Group ([A-L]) Winner", label)
  if gw:
    return standings[gw.group(1)][0][0]
  gr = re.fullmatch(r"Group ([A-L]) Runner-up", label)
  if gr:
    return standings[gr.group(1)][1][0]
  return label


print("\nKnockout resolved (current TS logic approximation):")
for mid in range(73, 103):
    m = by_id.get(mid)
    if not m:
        continue
    rh = resolve_label(m["home"], m, "home")
    ra = resolve_label(m["away"], m, "away")
    score = m["score"]
    sc = f"{score['home']}-{score['away']}" if score else "vs"
    print(f"  #{mid:3d} {rh:20s} {sc:>5s} {ra}")
