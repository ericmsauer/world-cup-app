---
name: update-world-cup-data
description: >-
  Refresh world-cup-site match data after games finish: edit the source text file,
  regenerate matches.json, verify, commit, and push to deploy. Use when the user
  asks to update World Cup scores, results, standings, bracket data, pull new
  match data, or sync the site after a matchday.
---

# Update World Cup Data

Repo: **`Maerica-server/world-cup-site`** (local path often `world-cup-site/` in cursor-workspace).

Live site: **https://world-cup.ma3rica.com** — push to `main` triggers CI deploy.

## Data flow

```
data/2026 World Cup Data Collection.txt   ← edit (source of truth)
        ↓  npm run parse-data
data/matches.json                         ← generated; commit with source
        ↓  Vite build (CI)
world-cup-site container on dell1 :8084
```

Do **not** hand-edit `matches.json` only — always regenerate from the text file.

## Workflow

Copy and track progress:

```
- [ ] 1. Identify finished matches (match #, score, scorers if wanted)
- [ ] 2. Edit data/2026 World Cup Data Collection.txt
- [ ] 3. Run npm run parse-data
- [ ] 4. Verify parser output (104 matches, finished count)
- [ ] 5. npm run build (optional local smoke test)
- [ ] 6. Commit source + matches.json; push main
- [ ] 7. Confirm GitHub Actions deploy succeeded
```

### Step 1 — Find match numbers

Use [reference.md](reference.md) for group → match ID mapping, or search the text file by team name.

Official schedule/results: [FIFA 2026](https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026/articles/match-schedule-fixtures-results-teams-stadiums).

### Step 2 — Edit the source file

**Group stage** (matches 1–72): replace `TBD` in the Score column with `home - away` (spaces around hyphen).

```text
	53
	Jun 24, 2026
	19:00 UTC-6
	Czechia
	1 - 2
	Mexico
	Mexico City Stadium8
```

**Knockout** (matches 73–104): scheduled rows have no score line. Insert one between the two teams:

```text
	89
	Jul 4, 2026
	17:00 UTC-4
	Winner 74
	2 - 1
	Winner 77
	Philadelphia Stadium8
```

Rules:

- Score format: `N - M` (digits only; parser rejects `2-1` without spaces).
- Leave `TBD` for unplayed fixtures.
- Do not change match numbers, dates, or venue rows unless correcting an error.
- Trailing citation digits on venue lines (e.g. `Stadium8`) are stripped by the parser — leave as-is.

**Goal scorers (optional):** add or update entries in `SCORERS` inside `scripts/parse-data.py`, then re-run parse. Without this, results still show; scorers only appear when listed in `SCORERS`.

### Step 3 — Regenerate JSON

From repo root:

```bash
npm run parse-data
```

Expect: `Wrote data/matches.json (104 matches, N finished)`.

If the parser errors or match count ≠ 104, fix the text file block structure (see [reference.md](reference.md)) before continuing.

### Step 4 — Verify

```bash
npm run parse-data
npm run build
```

Spot-check in JSON or locally (`npm run dev`):

- Updated matches have `"status": "finished"` and `"score": { "home", "away" }`.
- `"winner"` is set for finished matches.
- Group standings / bracket resolution update automatically from scores.

### Step 5 — Commit and deploy

In **`world-cup-site`** repo (not cursor-workspace root):

```bash
git add "data/2026 World Cup Data Collection.txt" data/matches.json
# include scripts/parse-data.py only if SCORERS changed
git commit -m "Update World Cup results through match N."
git push origin main
```

Watch deploy:

```bash
gh run list --repo Maerica-server/world-cup-site --limit 1
gh run watch --repo Maerica-server/world-cup-site
```

## Ask first

- Bulk rewrites of the entire schedule file.
- Changing group assignments or knockout bracket wiring (`BRACKET_LINKS`, `GROUP_TEAMS` in `parse-data.py`) — tournament structure change, not a score update.

## Additional resources

- Block formats and match ID tables: [reference.md](reference.md)
