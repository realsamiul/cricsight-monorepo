# Harvest status

The Sportmonks enterprise trial (~2026-12-16) is the only time-boxed asset in
this project. This file records exactly what was captured, what is still missing,
and what it would take to use it.

**The harvest is complete. The application cannot load any of it.**

---

## What was captured

| | |
|---|---|
| Fixtures indexed | **5,051** |
| Fixtures fetched with scorecards | **5,051** |
| Date range | **2003-02-09 → 2027-11-21** |
| On disk | **255 MB** scorecards + **666 MB** deliveries |
| Location | `work/harvest/` (gitignored) |

### Coverage by league

| League | Fixtures | Since 2024 |
|---|---|---|
| T20I | 1,087 | 457 |
| IPL | 926 | 222 |
| BBL | 662 | 156 |
| ODI | 567 | 211 |
| BPL | 390 | 126 |
| T20 World Cup | 378 | 110 |
| PSL | 364 | 112 |
| ODI World Cup | 356 | 57 |
| Asia Cup | 100 | 19 |
| Test | 98 | 24 |
| Ashes | 65 | 10 |
| Champions Trophy | 58 | 15 |
| **Total** | **5,051** | **1,519** |

91% of fetched fixtures include a batting card and a lineup.

### What each fixture contains

`harvest/fixtures/{id}.json` — scorecard only, ~24 KB average:

```
resource, id, league_id, season_id, stage_id, round
starting_at, type, live, status, note
localteam_id, visitorteam_id, venue_id, toss_won_team_id, winner_team_id
total_overs_played, man_of_match_id
batting[]    — per-batter rows
bowling[]    — per-bowler rows
lineup[]     — full XI with photos for both sides
scoreboards[]— one "extra" row + one "total" row per innings
runs[]       — innings totals
venue, localteam, visitorteam, tosswon, manofmatch, umpires
```

---

## The gap in the first pass

The initial harvest omitted `balls` from its include list. Result: scorecards but
**zero deliveries**.

Ball-by-ball is the one thing Cricsheet cannot give us for recent matches, so a
second pass (`harvest_balls.py`) was run, scoped to fixtures since 2024 where the
source is complete.

### Ball-by-ball top-up (complete)

| | |
|---|---|
| Scope | 1,519 fixtures since 2024-01-01 |
| Fetched | **1,519 / 1,519** |
| Deliveries | **390,338** |
| On disk | **666 MB** |
| Resumable | Yes — `harvest/balls/_done.json` |

Coverage: T20I 457 · IPL 222 · ODI 211 · BBL 156 · BPL 126 · PSL 112 ·
T20 WC 110 · ODI WC 57 · Test 24 · Asia Cup 19 · Champions Trophy 15 · Ashes 10

Verified before starting: the seven most recent fixtures all returned full
deliveries (242, 246, 156, 206, 242, 588, 580). Coverage is not a worry.

### Why only since 2024

A fixture *with* deliveries is ~393 KB versus ~24 KB without. The full 5,051
would be **1.9 GB** and is largely redundant:

- Cricsheet already holds complete ball-by-ball for internationals and BPL
- Early Sportmonks seasons are sparse at source
- The valuable, non-duplicated window is recent franchise and international
  cricket

1,519 × 393 KB ≈ **0.57 GB** is the right trade.

---

## Why none of it is in the app

`app/src/data/fixtures.json` is a **static import**. It compiles into the server
bundle, so the archive is capped at roughly 500 matches. At 240 matches the
bundle is already ~3 MB and the SSR chunk 4.3 MB.

Loading 5,051 scorecards would be ~120 MB. Adding the 1,519 fixtures that now carry
deliveries takes the total past **900 MB**. Neither is possible in the current
architecture.

**This is the blocking issue.** See ARCHITECTURE.md § Scaling limits and the
migration path described there. Until the data layer becomes a database, this
harvest is a folder on a disk.

---

## Reproducing

```bash
source ~/.bashrc                 # SPORTMONKS_TOKEN
cd work

# scorecards for all leagues (complete)
python3 harvest_sportmonks.py 3000

# ball-by-ball for recent fixtures (resumable)
python3 harvest_balls.py
```

Both are resumable via checkpoint files and rate-limit per endpoint
(1,900/hour, under the documented 2,000).

---

## What to do before the key expires

Nothing further needs Sportmonks. The archive is as complete as the trial allows.

Optional extras if time permits:

1. **Squads** — `/teams/{id}/squad/{season_id}`. We have lineups (the XI that
   played) but not full squads.
2. **Player career stats** — `/players/{id}?include=career`. 24,000 players
   would need ~13 hours at the rate limit. Only worth it for players who appear
   in our fixtures.
3. **Venue and team images** — already on Sportmonks' CDN, no harvest needed.

After the key lapses, all of the above is gone. Scorecards and deliveries are the
priority, and those are done.
