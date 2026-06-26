#!/usr/bin/env python3
"""Compare local matches.json with openfootball 2026 feed."""

from __future__ import annotations

import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

ALIASES = {
    "Czech Republic": "Czechia",
    "Turkey": "Türkiye",
    "Cote d'Ivoire": "Côte d'Ivoire",
    "Ivory Coast": "Côte d'Ivoire",
    "Cape Verde": "Cabo Verde",
    "Korea Republic": "South Korea",
    "Korea, Republic of": "South Korea",
}


def norm(team: str) -> str:
    return ALIASES.get(team, team)


def main() -> None:
    local = json.loads((ROOT / "data" / "matches.json").read_text(encoding="utf-8"))
    url = "https://raw.githubusercontent.com/openfootball/worldcup.json/master/2026/worldcup.json"
    remote = json.loads(urllib.request.urlopen(url, timeout=30).read().decode())

    updates: list[tuple] = []
    unmatched_remote: list[dict] = []

    for rm in remote["matches"]:
        if not rm.get("score"):
            continue
        t1, t2 = norm(rm["team1"]), norm(rm["team2"])
        ft = rm["score"]["ft"]
        date = rm["date"]

        matched = False
        for lm in local["matches"]:
            if lm["date"] != date:
                continue
            home, away = lm["home"], lm["away"]
            if (home == t1 and away == t2) or (home == t2 and away == t1):
                matched = True
                if home == t1:
                    score = {"home": ft[0], "away": ft[1]}
                else:
                    score = {"home": ft[1], "away": ft[0]}
                if lm["status"] != "finished" or lm["score"] != score:
                    updates.append(
                        (lm["id"], home, away, f"{score['home']} - {score['away']}", lm.get("score"))
                    )
                break
        if not matched:
            unmatched_remote.append(rm)

    local_finished = sum(1 for m in local["matches"] if m["status"] == "finished")
    remote_scored = sum(1 for m in remote["matches"] if m.get("score"))

    print(f"Local finished: {local_finished}")
    print(f"Remote with scores: {remote_scored}")
    print(f"Updates needed: {len(updates)}")
    for item in updates:
        print(item)
    if unmatched_remote:
        print(f"\nUnmatched remote scored matches: {len(unmatched_remote)}")
        for rm in unmatched_remote[:5]:
            print(rm.get("date"), rm.get("team1"), "vs", rm.get("team2"), rm["score"]["ft"])


if __name__ == "__main__":
    main()
