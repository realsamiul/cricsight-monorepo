# CricSight

A cricket match centre built on open data: scorecards, ball-by-ball, career
aggregates, team ratings, venue conditions, and live scores.

**Live:** https://cricsight-aaagkkzu1-sams-projects-c5f1c444.vercel.app

---

## What this is

Two data sources, deliberately kept separate:

| Source | Used for | Why |
|---|---|---|
| **Cricsheet** (ODC-By 1.0) | All historical matches, ball-by-ball, career stats | Free, complete, redistributable |
| **Sportmonks** (enterprise trial) | Live scores and in-play scorecards | Cricsheet publishes days after a match |

Cricsheet is compiled into JSON snapshots at build time. Sportmonks is proxied
server-side at request time. They do not share an ID system and are not merged.

## Current state

| | |
|---|---|
| Cricsheet matches parsed | **7,657** |
| Fixtures shipped in the app | 240 (with full scorecards) |
| Players / teams / venues shipped | 260 / 146 / 296 |
| Sportmonks scorecards harvested | **5,051** (255 MB) |
| Fixtures with ball-by-ball | **1,519** — 390,338 deliveries (666 MB) |
| Harvest date range | 2003-02-09 → 2027-11-21 |
| **Harvested but unreadable** | **~900 MB** |

The last row is the most important thing in this file. See
[The 900 MB problem](#the-900-mb-problem).

## Quick start

```bash
# 1. frontend
cd app
npm install
npm run dev            # http://localhost:3000

# 2. rebuild the data snapshots (optional — they are committed)
cd ../work
./build_all.sh
```

The app runs without any environment variables except live scores:

```bash
export SPORTMONKS_TOKEN=...   # only needed for /live/* and /api/live
```

Without it, every historical route works; the live strip simply does not appear.

## Stack

- **TanStack Start** (React 19 + file-based routing + SSR)
- **Nitro** node-server preset for the build
- **Motion** for page transitions
- **Tailwind 4** with an OKLCH token set
- **Vercel** for hosting

## Documentation map

| Doc | Covers |
|---|---|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | How the pieces fit, request flow, known limits |
| [DATA.md](./DATA.md) | Every data source, licence, and what we may redistribute |
| [ETL.md](./ETL.md) | The pipeline, script order, and the stat rules that must not regress |
| [DEPLOYMENT.md](./DEPLOYMENT.md) | How deploys work, env vars, rollback |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Conventions, and the traps in this codebase |
| [RUNBOOK.md](./RUNBOOK.md) | Operational tasks: the key expiry, rebuilds, recovery |
| [HARVEST.md](./HARVEST.md) | What the Sportmonks trial captured, and why the app can't load it |

## Repository layout

```
app/                  the TanStack Start application
  src/routes/         file-based routes (see src/routes/README.md)
  src/lib/            data access + domain logic
  src/data/           compiled Cricsheet snapshots (committed)
  public/reels/       self-hosted video clips
  public/intro/       preloader frames
  public/deliveries/  per-match ball-by-ball JSON, loaded on demand

work/                 the data pipeline (not deployed)
  etl.py              Cricsheet -> fixtures.json + player aggregate
  build_*.py          downstream snapshots
  build_all.sh        runs everything in the correct order
  harvest_sportmonks.py    Sportmonks scorecard harvester (complete)
  harvest_balls.py         ball-by-ball top-up pass (complete)
  deploy_*.py              deployment scripts
```

## The 900 MB problem

The Sportmonks enterprise trial was harvested to completion before it expired.
All of it is on disk. **None of it can be served.**

| Dataset | Size | Loadable today? |
|---|---|---|
| 5,051 Sportmonks scorecards | 255 MB | ❌ |
| 1,519 fixtures with 390,338 deliveries | 666 MB | ❌ |
| `app/src/data/fixtures.json` (240 matches) | 3 MB | ✅ |

By league:

```
T20I   1,087 scorecards /  457 with deliveries
IPL      926 / 222      BBL  662 / 156      ODI  567 / 211
BPL      390 / 126      PSL  364 / 112      T20 WC 378 / 110
ODI WC   356 /  57      Test  98 /  24      Ashes   65 /  10
```

The cause is architectural, not a missing feature. `fixtures.json` is a static
import, so it compiles into the server bundle; at 240 matches that is already
3 MB and the SSR chunk 4.3 MB. Loading 900 MB that way is not possible.

Fixing it means moving the data layer to a database — see
[ARCHITECTURE.md § Scaling limits](./ARCHITECTURE.md#scaling-limits) for the
migration path, and [HARVEST.md](./HARVEST.md) for what is in the archive.

## Known limitations

- **No live data without a Sportmonks key.** Historical data is fully offline.
  The key expires ~2026-12-16; after that the archive is frozen at what we have.
- **Wagon wheels are impossible.** Cricsheet records runs, not shot direction.
- **Only 6 video clips.** Wikimedia Commons' cricket footage is thin.
- **`/officials` is still static.** It does not read from the archive yet.
- **Career totals are archive-derived**, not official. They cover the Cricsheet
  era only; see [DATA.md](./DATA.md#a-note-on-derived-statistics).

## Licence

Application code is unlicensed/private. Data sources carry their own terms —
see [DATA.md](./DATA.md). Attribution for media is required and is rendered
in the UI.
