# Contributing

## Conventions

- **TypeScript everywhere.** No `any` in application code; the data layer uses
  narrow casts with a comment explaining why.
- **Server-only code** lives in `src/routes/api/*.ts` with a `server: { handlers }`
  block. Never import a secret into a component.
- **Route files** are named by URL: `matches.$fixtureId.tsx` → `/matches/:fixtureId`.
- **Components** go in `src/components/<domain>/`. `ui/` is the shadcn base layer
  and is not hand-edited.

## Before you commit

```bash
cd app
npx tsc --noEmit          # must be silent
NITRO_PRESET=node-server npx vite build
```

A clean typecheck is not optional — the build tolerates some type errors that
break at runtime.

---

## Traps in this codebase

These have all caused real bugs. They are not hypothetical.

### 1. `NITRO_PRESET=node-server` is mandatory

Without it the build emits a Cloudflare Worker. It deploys fine and 500s on every
request. See DEPLOYMENT.md.

### 2. `exactOptionalPropertyTypes` is on

```ts
// WRONG — fails to compile
const x: SomeType = { optionalField: maybeUndefined };

// RIGHT
const x: SomeType = { ...(maybeUndefined ? { optionalField: maybeUndefined } : {}) };
```

### 3. Never divide by overs

See `src/lib/overs.ts`. `"19.4"` is 118 balls, not 19.4 overs.

### 4. Data files are inputs to each other

`build_all.sh` encodes the correct order. Running a single script can silently
corrupt downstream files. See ETL.md.

### 5. Static files need `handle: filesystem`

Otherwise every mp4 and jpg returns 500 from the Node function.

### 6. React refs cannot be written during render

The page transition briefly did this and it is unsafe under concurrent
rendering. Derive values during render; commit them in an effect.

### 7. Check the Sportmonks include list before a long harvest

`include=` determines everything. The first harvest omitted `balls` and captured
5,051 fixtures with **zero deliveries** — a fixed cost of hours at the rate limit.
Deliveries also make a fixture ~393 KB instead of 24 KB, so scope by date rather
than fetching everything.

### 8. Don't run several video decoders at once

The reels feed uses an `IntersectionObserver` so exactly one card plays. Adding
a second simultaneously-playing video will tank the frame rate on mid-range
phones.

---

## Adding a data source

1. Record it in [DATA.md](./DATA.md) with its **licence and redistribution rights**
2. Add a builder in `work/` that writes a snapshot to `app/src/data/`
3. Wire the snapshot through `src/lib/` — routes should never parse raw upstream shapes
4. If it is live data, put it behind `src/routes/api/` so no key reaches the client

## Adding a page

1. Create `src/routes/<name>.tsx`
2. Export `Route = createFileRoute("/<name>")` with a `head()` for metadata
3. Add it to `src/routes/README.md` and `ARCHITECTURE.md`'s route inventory
4. Add it to `sitemap[.]xml.ts` if it is public

---

## Design system

Colours are OKLCH custom properties in `src/styles.css`:

```css
--navy       /* primary dark surface */
--crimson    /* results, live indicators, accents */
--strike     /* highlight chips */
--background /* warm off-white */
```

Use the semantic Tailwind classes (`bg-navy`, `text-crimson`), not raw hex.
Every score, over and stat must use `tabular-nums` so digits do not jitter as
values change.

---

## What not to do

- **Do not scrape ESPN, Cricbuzz, or Statsguru.** See DATA.md for why.
- **Do not commit the Sportmonks token.** It belongs in env, not source.
- **Do not raise the fixture count past ~500** without moving to a database.
  It is compiled into the server bundle; see ARCHITECTURE.md § Scaling limits.
- **Do not remove the Lovable comment in `AGENTS.md`** unless you are certain
  the project is fully detached from Lovable — history rewrites can break their
  side.
