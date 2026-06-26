# World Cup data reference

## Source file blocks

Each match is a fixed-width tab-separated block. The parser finds blocks by:

1. Line is a match number (`1`–`104`)
2. Next line is a date (`Jun 11, 2026`)
3. Third line contains `UTC` time offset

### Group stage (7 lines)

| Line | Field |
|------|--------|
| 1 | Match number |
| 2 | Date |
| 3 | Time (`HH:MM UTC±N`) |
| 4 | Home team |
| 5 | Score (`TBD` or `2 - 0`) |
| 6 | Away team |
| 7 | Venue |

### Knockout scheduled (6 lines)

| Line | Field |
|------|--------|
| 1 | Match number |
| 2 | Date |
| 3 | Time |
| 4 | Team 1 (may be `Group A Winner`, `Winner 74`, etc.) |
| 5 | Team 2 |
| 6 | Venue |

### Knockout finished (7 lines)

Same as group stage: insert score as **line 5**, shift away team to line 6, venue to line 7.

## Group stage match IDs

| Group | Match IDs |
|-------|-----------|
| A | 1, 2, 25, 28, 53, 54 |
| B | 3, 8, 26, 27, 49, 50 |
| C | 5, 7, 29, 30, 51, 52 |
| D | 4, 6, 31, 32, 59, 60 |
| E | 9, 10, 33, 34, 55, 56 |
| F | 11, 12, 35, 36, 57, 58 |
| G | 15, 16, 37, 38, 65, 66 |
| H | 13, 14, 39, 40, 63, 64 |
| I | 17, 18, 41, 42, 61, 62 |
| J | 19, 20, 43, 44, 71, 72 |
| K | 21, 24, 45, 46, 69, 70 |
| L | 22, 23, 47, 48, 67, 68 |

## Knockout match IDs

| Round | Match IDs |
|-------|-----------|
| Round of 32 | 73–88 |
| Round of 16 | 89–96 |
| Quarter-finals | 97–100 |
| Semi-finals | 101–102 |
| Third place | 103 |
| Final | 104 |

## Bracket propagation

Knockout placeholders resolve automatically in the app:

- `Group X Winner` / `Group X Runner-up` — from group standings
- `Winner N` — winner of match N
- `Loser N` — loser of semi-final N (third-place match only)

Recording a result for match N updates downstream `Winner N` slots after parse and rebuild.

## Optional external feeds

Not wired into the parser today; use for manual lookup only:

- [openfootball/worldcup.json — 2026](https://github.com/openfootball/worldcup.json/blob/master/2026/worldcup.json)
- [FIFA match schedule](https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026/articles/match-schedule-fixtures-results-teams-stadiums)

## Scorers in parse-data.py

`SCORERS` is a dict keyed by match ID. Example entry:

```python
1: [
    {"team": "home", "player": "Julián Quiñones", "minute": 9},
    {"team": "home", "player": "Raúl Jiménez", "minute": 67},
],
```

`team` is `"home"` or `"away"` relative to the match row. Optional `type`: `penalty`, `own_goal`, etc.
