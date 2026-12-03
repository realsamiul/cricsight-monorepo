# Architecture

## Shape of the system

```
┌──────────────────────────────────────────────────────────────────┐
│ BUILD TIME (work/, not deployed)                                 │
│                                                                  │
│  Cricsheet zips ──► etl.py ──► fixtures.json                     │
│                              _player_agg.json                    │
│                              _results.json                       │
│                              _venues_raw.json                    │
│                         │                                        │
│         build_players.py ──► players.json                        │
│         build_names.py   ──► (rewrites names in place)           │
│         build_derived.py ──► rankings.json, standings.json       │
│         build_venues.py  ──► venues.json                       │
│         build_media.py   ──► feed.json                           │
│         build_reels.py   ──► public/reels/*.mp4                  │
└──────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│ RUNTIME                                                          │
│                                                                  │
│  Browser ──► Vercel (Nitro node-server)                          │
│                 │                                                │
│                 ├─ SSR pages import src/data/*.json directly      │
│                 │  (no database, no query layer)                 │
│                 │                                                │
│                 ├─ /api/live ──► Sportmonks ──► 20s cache        │
│                 │                                                │
│                 └─ /deliveries/{id}.json ──► static, on demand   │
└──────────────────────────────────────────────────────────────────┘
```

## Two independent data paths

The single most important design decision: **historical and live data never mix.**

| | Historical | Live |
|---|---|---|
| Source | Cricsheet | Sportmonks |
| Access | Imported JSON, compiled into the bundle | Fetched at request time via `/api/live` |
| ID space | Fixture IDs are Cricsheet match IDs | Fixture IDs are Sportmonks integers |
| Freshness | Days behind real time | ~20 s |
| Routes | `/matches`, `/scorecard`, `/players` | `/live/$fixtureId` |
| Fails without network | No — works fully offline | Yes — strip disappears silently |

**Why not merge them?** They disagree. For the same fixture class, Cricsheet and
Sportmonks report different scores because they cover different matches with
different IDs, and Sportmonks derives IDs internally. Reconciling them would need
a fuzzy match on date + teams + venue, which is a project of its own and would
introduce silent data corruption. Keeping them separate makes the boundary
explicit and each path independently correct.

## The `src/data/` contract

Every page reads from compiled JSON. Nothing queries at runtime.

| File | Size | Consumed by |
|---|---|---|
| `fixtures.json` | ~3 MB (240 matches) | matches, scorecard, sitemap |
| `players.json` | ~540 KB (260 players) | players, search |
| `teams.json` | ~12 KB (146 teams) | teams, flags |
| `venues.json` | ~55 KB (296 grounds) | venues, search |
| `rankings.json` | ~3 KB | rankings |
| `standings.json` | ~1 KB | standings |
| `search-index.json` | ~68 KB | search drawer |
| `feed.json` | ~14 KB | reels |
| `weather-demo.json` | ~1 KB | venue detail |

Files prefixed with `_` (`_player_agg.json`, `_results.json`, `_venues_raw.json`)
are **intermediate ETL artifacts**. They are inputs to later build steps and are
never imported by application code.

## Route inventory

| Route | Data source | Notes |
|---|---|---|
| `/` | — | redirects to `/reels` |
| `/reels` | `feed.json`, `public/reels/*.mp4` | IntersectionObserver drives autoplay |
| `/matches` | `fixtures.json` + `/api/live` | live strip is additive, fails silent |
| `/matches/$fixtureId` | `fixtures.json` + `/deliveries/{id}.json` | ball-by-ball lazy-loaded |
| `/live/$fixtureId` | `/api/live?fixture=` | polls every 20 s |
| `/scorecard` | `fixtures.json` | `?match=<id>` selects; defaults to newest |
| `/players`, `/players/$id` | `players.json` | per-format career splits |
| `/teams` | `teams.json`, `players.json` | |
| `/rankings` | `rankings.json` | Elo, computed from results |
| `/standings` | `standings.json` | derived from a tournament's results |
| `/venues`, `/venues/$id` | `venues.json`, `weather-demo.json` | |
| `/officials` | `gcs-data.ts` (static) | **not yet wired to real data** |
| `/search` | `search-index.json` | prefix-ranked, entity-balanced |
| `/api/live` | Sportmonks | server-only token |

## Overs arithmetic

`src/lib/overs.ts` exists because `"19.4"` is **not** nineteen point four overs.
It is 19 completed overs plus 4 balls. Dividing runs by 19.4 overstates the rate
by about 2% per innings.

Every division by overs must go through `ballsFromOvers` / `runRate` /
`economy`. See [ETL.md](./ETL.md#stat-rules-that-must-not-regress) for the full
list of rules.

## Performance characteristics

- **Server bundle:** ~4.3 MB, dominated by `fixtures.json` inside the SSR chunk
- **First byte:** cold start re-parses the whole bundle; warm requests are fast
- **Static assets:** served by Vercel's CDN ahead of the function
  (`handle: filesystem` in the build output config)
- **Live polling:** 20 s cache, so N clients cost 1 upstream call per 20 s

## Scaling limits

**This architecture does not scale past a few hundred matches.** `fixtures.json`
is a static import, so it is compiled into the server bundle. At 240 matches that
is ~3 MB and the SSR chunk 4.3 MB.

We already hold more than we can load. See [HARVEST.md](./HARVEST.md):

| Dataset | Size | Loadable today? |
|---|---|---|
| 5,051 Sportmonks scorecards | ~255 MB | ❌ |
| 1,519 fixtures with 390,338 deliveries | ~666 MB | ❌ |
| Current `fixtures.json` | 3 MB (240 matches) | ✅ |

That is roughly **900 MB of harvested data the application cannot read.**

To go past that, the data layer must become a real database:

```
ETL ──► Postgres ──► query API (paginated) ──► SSR
```

Concretely:
1. Move snapshots into Postgres (Vultr, Neon, or SQLite for a single box)
2. Replace `src/lib/cricket-data.ts` imports with a query module
3. Keep `fixtures.json` for the ~50 most recent matches as a fast path

That change also removes the cold-start cost and makes the harvest usable.
Until it happens, do not raise the fixture count above ~500.

## Why Vercel

Vercel is well suited to the SSR half and badly suited to being a database.
The current split is intentional: Vercel serves pages and proxies one API; all
data lives in the repo. When the data layer moves out, the frontend deploy does
not need to change.

If video grows past a few hundred MB, the 100 GB/month bandwidth allowance
becomes the binding constraint and media should move to object storage.
