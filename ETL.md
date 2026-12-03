# The data pipeline

Everything in `work/` runs at build time on a developer machine. None of it is
deployed.

## Run order — this matters

```bash
cd work
./build_all.sh
```

`build_all.sh` is the only correct entry point because the steps depend on each
other in ways that are not obvious:

| # | Script | Reads | Writes | Why the order matters |
|---|---|---|---|---|
| 1 | `etl.py` | Cricsheet zips, `people.csv` | `fixtures.json`, `_player_agg.json`, `_results.json`, `_venues_raw.json`, `teams.json` | Produces the player aggregate and the global team map that steps 2–4 depend on |
| 2 | `build_players.py` | `_player_agg.json`, `teams.json` | `players.json` | Needs the team map from step 1 to attribute each player to a country |
| 3 | `build_names.py` | `players.json`, `teams.json` | (rewrites both in place) | Must run **after** 2 — it renames players and fixes team codes, and step 2 would overwrite the names |
| 4 | `build_derived.py` | `_results.json`, `teams.json` | `rankings.json`, `standings.json` | Elo is computed from the results ledger |
| 5 | `build_venues.py` | `_venues_raw.json` | `venues.json`, `weather-demo.json` | Geocodes the busiest grounds via Open-Meteo |
| 5b | `build_media.py` | `players.json`, `venues.json`, `public/reels/_manifest.json` | `feed.json` | Builds stat cards from the final player data |
| 6 | `vite build` | everything | `.output/` | |

Running them out of order produces silently wrong data — most commonly players
attributed to the wrong team, or names reverting to terse scorecard forms.

---

## Step 1 — `etl.py`

Parses every Cricsheet JSON file and emits a normalised fixture.

### Inputs

```
/tmp/opencode/survey/cricsheet/bpl.zip
/tmp/opencode/survey/cricsheet/t20s_male_json.zip
/tmp/opencode/survey/cricsheet/odis_male_json.zip
/tmp/opencode/survey/cricsheet/tests_male_json.zip
work/people.csv
```

> **Note:** the Cricsheet zips live in a temp directory. If that directory is
> wiped, re-download from https://cricsheet.org/downloads/. This path is the
> pipeline's weakest link and should eventually move into `work/`.

### What it computes

Per innings, from the delivery stream:

- Batter rows: runs, balls faced, fours, sixes, strike rate, dismissal text
- Bowler rows: overs, maidens, runs conceded, wickets, economy, wides, no-balls
- Partnerships: runs and balls per stand, split by batter
- Fall of wickets
- Extras breakdown

### Sub-structures emitted per fixture

```jsonc
{
  "scoreboards": [...],   // one per innings, includes extras
  "batting": [...],       // one row per batter per innings
  "bowling": [...],       // one row per bowler per innings
  "partnerships": {       // keyed by scoreboard ("S1", "S2", ...)
    "S1": [{ "batsman_one": {...}, "batsman_two": {...}, "total": 17, "balls": 11 }]
  },
  "fow": { "S1": [{ "wicket": 1, "score": 17, "batter": "MR Marsh", "over": "1.5" }] },
  "venue": { "name": "...", "city": "..." },
  "localteam": { "code": "AUS", "score": "184/8 (20.0 Ov)" }
}
```

Ball-by-ball is **stripped out** of `fixtures.json` and written to
`app/public/deliveries/{id}.json` instead, because it was 80% of the payload.

---

## Step 2 — `build_players.py`

Aggregates `_player_agg.json` into `players.json`.

- Keeps players with ≥150 runs or ≥8 wickets
- Emits one `career[]` row **per format** (Test/5day, ODI, T20I, T20)
- `matches` counts distinct fixtures; `innings` counts batting appearances

---

## Step 3 — `build_names.py`

Two jobs:

1. **Display names.** Cricsheet stores scorecard short forms (`V Kohli`,
   `KC Sangakkara`). A curated map converts ~105 prominent players to full names
   and regenerates their canonical IDs.
2. **Team codes.** Countries whose initials heuristic yields 1–2 letters get
   correct 3-letter codes (`Nepal` → `NEP`, `Costa Rica` → `CRC`).

Ordering trap: this rewrites `players.json` in place, so running `build_all.sh`
again is safe, but running `build_players.py` alone **undoes the names**.

---

## Step 4 — `build_derived.py`

**Elo ratings.** Chronological over `_results.json`, K=24, base 1000, per format.
Only teams with ≥12 matches and full-member status are published.

**Standings.** Picks the most recent event with ≥4 decided matches and ≥2 full
members, preferring events named "World Cup". Points are 2 per win.

---

## Step 5 — `build_venues.py`

- Tallies venues across all 7,657 parsed matches
- Geocodes the 90 busiest via Open-Meteo's geocoding API (free, no key)
- Fetches a 5-day forecast for the busiest ground into `weather-demo.json`

Matching is on **city name**, so unusual venue names without a city can miss.

---

## Step 5b — `build_media.py`

Builds `feed.json` from three sources:

- **Self-hosted clips** — reads `public/reels/_manifest.json`
- **Stat cards** — top run-scorers, wicket-takers, busiest venue
- **Unsplash photos** — cricket photography for card backgrounds

Clips and stat cards are interleaved so the feed alternates rhythm.

---

## The reels pipeline — `build_reels.py`

Separate from the main flow because it is slow and rate-limited.

```
Wikimedia Commons API ──► download .webm ──► ffmpeg ──► 720x900 .mp4
                                                          + _manifest.json
```

- Searches 10 cricket queries, filters insects/bats out of results
- Caches source files in `work/reels_src/` so re-runs never re-download
- Transcodes: crop to 4:5, scale to 720×900, H.264, no audio, `+faststart`
- Sleeps 3 s between downloads to stay under Wikimedia's limiter

Run it directly: `python3 build_reels.py 6`

---

## Stat rules that must not regress

These are real bugs that were found and fixed. Each one is easy to reintroduce.
`src/lib/overs.ts` and the comments in `etl.py` encode them.

### 1. Overs are base-6, not decimal

`"19.4"` = 19 overs + 4 balls = 118 balls. It is **not** 19.4 overs.

```ts
// WRONG — overstates run rate by ~2%
const rr = runs / overs;

// RIGHT
import { runRate } from "@/lib/overs";
const rr = runRate(runs, overs);
```

Affects: run rate, economy, required rate, NRR.

### 2. A no-ball counts as a ball faced; a wide does not

```python
if wides == 0:          # correct
    batter["ball"] += 1

if legal_ball:          # WRONG — drops no-balls
    batter["ball"] += 1
```

### 3. `runs.non_boundary` is not a boundary

Cricsheet marks all-run fours and overthrows with `runs.non_boundary: true`.
They must **not** increment the fours/sixes column.

```python
if not runs.get("non_boundary"):
    if runs["batter"] == 4: batter["four_x"] += 1
```

### 4. Super overs are not career data

`innings[].super_over == true` must be skipped entirely. Folding them into
aggregates corrupts averages for anyone in a tied match.

### 5. Bowler's runs exclude byes and leg-byes

Runs conceded = batter runs + wides + no-balls. Byes and leg-byes are the
keeper's/fielding side's problem, not the bowler's.

### 6. A maiden is a *complete* over with zero runs charged to the bowler

Byes and leg-byes do not spoil a maiden. Wides and no-balls do.

### 7. Sportmonks emits two scoreboard rows per innings

One has `type: "extra"`, one has `type: "total"`. Keeping both duplicates every
innings. The score lives in `total`, not `score` (which is `null`).

### 8. Sportmonks `live` is true on finished matches

`fixture.live === true` with `status: "Finished"` is normal. Derive liveness from
the status string, not the boolean.

---

## Sportmonks harvester

`harvest_sportmonks.py` — time-boxed to the trial window.

```bash
source ~/.bashrc
SPORTMONKS_TOKEN="$SPORTMONKS_TOKEN" python3 harvest_sportmonks.py 3000
```

- Indexes fixtures for 12 leagues, then fetches full scorecards newest-first
- Resumable via `harvest/_checkpoint.json`
- Per-endpoint rate limiting (1,900/hour, under the documented 2,000)
- Retries 429 with a 65 s sleep; retries 5xx with backoff
- Output goes to `work/harvest/` — **not** into the app, because it is too large
  for the current bundle-based architecture

Current state: **complete** — 5,051 fixtures, 2027-11-21 back to 2003-02-09.
A second pass (`harvest_balls.py`) adds deliveries for the 1,519 fixtures since
2024. See [HARVEST.md](./HARVEST.md), including the include-list mistake that
made the first pass ball-free.
