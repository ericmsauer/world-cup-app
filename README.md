# 2026 FIFA World Cup Tracker

Multi-page web app for the 2026 FIFA World Cup (48 teams, 12 groups, 104 matches).

## Pages

- **Group Stage** — standings and collapsible match history per group
- **Bracket** — ESPN-style knockout tree (Round of 32 through 3rd Place & Final)
- **Upcoming** — scheduled fixtures with local kickoff times

## Data

Match data is parsed from `data/2026 World Cup Data Collection.txt` into `data/matches.json`.

Regenerate JSON after updating the source file:

```bash
npm run parse-data
```

### Updating results

**After matchdays:** see [`.cursor/skills/update-world-cup-data/SKILL.md`](.cursor/skills/update-world-cup-data/SKILL.md) for the full update workflow (includes match ID tables in `reference.md`).

Quick version:

1. Edit scores in `data/2026 World Cup Data Collection.txt` (use `N - M` with spaces around the hyphen).
2. Run `npm run parse-data` — expect `Wrote data/matches.json (104 matches, N finished)`.
3. Optionally add goal scorers in `scripts/parse-data.py` (`SCORERS` dict), then re-run the parser.
4. Commit both the source text file and `data/matches.json`.

See `scripts/compare-openfootball.py` to diff your data against the [openfootball/worldcup.json](https://github.com/openfootball/worldcup.json) public feed.

Round of 32 **Best 3rd** slots are resolved from live group standings using FIFA's Annex C lookup table (`src/lib/third-place.ts`). Run `python scripts/verify-third-place.py` to print projected assignments.

## Cursor skill

This repo includes a [Cursor Agent Skill](https://cursor.com/docs/context/skills) at `.cursor/skills/update-world-cup-data/`. Open the project in Cursor and ask the agent to update World Cup scores — it will follow the skill's step-by-step workflow for editing the source file, running the parser, and verifying the build.

## Development

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (typically http://localhost:5173).

## Build

```bash
npm run build
npm run preview
```

Static output lands in `dist/`. Serve with any static host, or use the included Docker image:

```bash
docker build -t world-cup-app .
docker run --rm -p 8080:80 world-cup-app
```

Then open http://localhost:8080.

## Stack

React 19 + Vite + TypeScript. Python parser for match data. nginx serves the production build inside Docker.
