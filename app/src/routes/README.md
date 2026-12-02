# Routes

File-based routing via TanStack Router. Each file exports a `Route` object.

## Layout

```
__root.tsx    shell: preloader gate, page transition, bottom nav, error/404
index.tsx     redirects to /reels
```

## Public routes

| File | URL | Data | Purpose |
|---|---|---|---|
| `reels.tsx` | `/reels` | `feed.json` + `public/reels/*.mp4` | Vertical autoplay feed |
| `matches.index.tsx` | `/matches` | `fixtures.json` + `/api/live` | Match list with live strip |
| `matches.$fixtureId.tsx` | `/matches/:id` | `fixtures.json` + `/deliveries/:id.json` | Match centre: ball-by-ball, partnerships, officials |
| `live.$fixtureId.tsx` | `/live/:id` | `/api/live?fixture=` | Live scorecard, polls 20 s |
| `scorecard.tsx` | `/scorecard?match=<id>` | `fixtures.json` | Full scorecard view |
| `players.index.tsx` | `/players` | `players.json` | Player grid grouped by role |
| `players.$playerId.tsx` | `/players/:id` | `players.json` | Career dashboard, per-format |
| `teams.tsx` | `/teams` | `teams.json`, `players.json` | Team branding + featured players |
| `rankings.tsx` | `/rankings` | `rankings.json` | Elo by format |
| `standings.tsx` | `/standings` | `standings.json` | Tournament table |
| `venues.index.tsx` | `/venues` | `venues.json` | Ground grid |
| `venues.$venueId.tsx` | `/venues/:id` | `venues.json`, `weather-demo.json` | Ground detail + conditions |
| `officials.tsx` | `/officials` | `gcs-data.ts` (static) | **Not yet wired to real data** |
| `search.tsx` | `/search` | `search-index.json` | Entity search drawer |
| `profile.tsx` | `/profile` | local | Bookmarks |

## Server routes

| File | URL | Notes |
|---|---|---|
| `api/live.ts` | `/api/live` | Sportmonks proxy. `?fixture=<id>` for one match. 20 s in-memory cache. Token stays server-side. |
| `sitemap[.]xml.ts` | `/sitemap.xml` | Generated from fixtures, players, venues |

## Conventions

- **`head()`** — every route supplies title, description, OG tags. Dynamic routes
  build metadata from loaded data and set `robots: noindex` when the entity is
  missing.
- **`loader()`** — reaches into `src/data/*.json` and returns shaped data.
  Live routes skip loaders and fetch in the component instead, because the cache
  lives in the browser tab.
- **`validateSearch()`** — required for query params. Without it TanStack treats
  `?match=` as untyped.

## Adding a route

1. Create `src/routes/<name>.tsx`
2. `export const Route = createFileRoute("/<name>")({ ... })`
3. Add `head()` metadata
4. Update this file, `ARCHITECTURE.md`, and `sitemap[.]xml.ts` if public
