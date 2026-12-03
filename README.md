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
  harvest_sportmonks.py  Sportmonks archive harvester
  deploy_*.py         deployment scripts
```

## Known limitations

- **No live data without a Sportmonks key.** Historical data is fully offline.
- **The harvest is complete but unused.** 5,051 Sportmonks scorecards (255 MB) plus
  390,338 deliveries across 1,519 fixtures (666 MB) sit in `work/harvest/`. The app
  cannot load them until the data layer becomes a database — see
  [HARVEST.md](./HARVEST.md).
- **Wagon wheels are impossible.** Cricsheet records runs, not shot direction.
- **Only 6 video clips.** Wikimedia Commons' cricket footage is thin.
- **All fixture data ships in the JS bundle.** This caps the archive at roughly
  a few hundred matches. See ARCHITECTURE.md § Scaling limits.

## Licence

Application code is unlicensed/private. Data sources carry their own terms —
see [DATA.md](./DATA.md). Attribution for media is required and is rendered
in the UI.
