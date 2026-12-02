# Data sources and licensing

This project uses four external sources. **They carry different licences and
different redistribution rights.** Read this before copying data anywhere.

---

## 1. Cricsheet — historical match data

- **URL:** https://cricsheet.org/downloads/
- **Licence:** ODC-By 1.0 (Open Data Commons Attribution)
- **Cost:** Free, no key
- **Format:** One JSON (or YAML) file per match, delivered in zip archives
- **Coverage:** Men's and women's Tests, ODIs, T20Is, ICC events and major T20
  leagues since 2001. 23,000+ matches.
- **Freshness:** Batch publishes, typically days after a match

### Archives we use

| File | Matches | Contents |
|---|---|---|
| `bpl.zip` | 469 | Bangladesh Premier League |
| `t20s_male_json.zip` | 3,657 | Men's T20 internationals |
| `odis_male_json.zip` | 2,626 | Men's ODIs |
| `tests_male_json.zip` | 905 | Men's Tests |

### Registers (also ODC-By)

| File | Rows | Use |
|---|---|---|
| `people.csv` | 18,997 | Short name → stable 8-hex person ID |
| `names.csv` | 8,826 | Name variants |
| `venues.csv` | 597 | Venue register |
| `venue_names.csv` | 302 | Venue name variants |

**Attribution is required.** The UI should carry a Cricsheet credit wherever
derived data is shown prominently.

### What Cricsheet does *not* contain

- **Shot direction / wagon wheels** — the data records runs, not where the ball went
- **Squads** — only the XI that played, not the full squad
- **Live data** — publishing lags days behind
- **Venue coordinates or capacity**

### Known gaps

- 388 Afghanistan matches are withheld by Cricsheet (a protest since Nov 2024).
  Do not fill this gap from a scraped mirror; it undermines the licence chain.

---

## 2. Sportmonks — live scores

- **URL:** https://cricket.sportmonks.com/api/v2.0
- **Licence:** Proprietary. Display permitted under contract; **no redistribution.**
- **Cost:** Enterprise trial key, currently active. **Expires ~2026-12-16.**
- **Rate limit:** 2,000 calls/hour **per endpoint**, not globally

### What we use

| Endpoint | Purpose |
|---|---|
| `/livescores?include=localteam,visitorteam,venue,runs` | Live strip on `/matches` |
| `/fixtures/{id}?include=batting,bowling,lineup,...` | `/live/$fixtureId` |

### What we may NOT do

- Mirror the data into our own database and redistribute it
- Serve it publicly after the trial ends
- Expose the API token client-side

### What happens when the key expires

`/api/live` returns a 500 with `SPORTMONKS_TOKEN not configured`. The live strip
in `LiveStrip.tsx` catches this and renders nothing. **Every historical route
continues to work** because it reads from local JSON.

---

## 3. Unsplash — photography

- **URL:** https://api.unsplash.com
- **Licence:** Unsplash Licence (free to use, **attribution required**)
- **Cost:** Free, 50 requests/hour on the demo tier
- **Auth:** `Authorization: Client-ID <access key>`

### Attribution requirement

The Unsplash licence requires crediting the photographer and linking back. This
project stores credits in two places:

- `src/data/intro-credits.json` — preloader frames
- `src/data/feed.json` → each item's `credit` field — reel backgrounds

**If you add Unsplash images, add the credit.** Rendering them without
attribution breaches the licence.

### Not used

The Unsplash *secret* key is only for OAuth user flows and is not needed here.

---

## 4. Wikimedia Commons — video

- **URL:** https://commons.wikimedia.org
- **Licence:** Mostly **CC BY-SA 4.0** — this is a **share-alike** licence
- **Cost:** Free, no key

### The share-alike obligation

CC BY-SA requires that derivative works be released under the same licence.
The clips in `public/reels/` are cropped and re-encoded, making them derivatives.
**They must remain attributed and share-alike.**

Each clip's original page, author, and licence is recorded in
`public/reels/_manifest.json` and surfaced in the reel UI as `credit`.

### Operational notes

- Wikimedia's CDN rate-limits aggressively. `build_reels.py` caches source files
  in `work/reels_src/` and sleeps between downloads.
- Their search returns non-cricket results for words like "cricket" (the insect,
  the bat). The builder filters: `gryllus`, `feldgrille`, `insect`,
  `field cricket`, `cricket bat`.
- Only ~10 usable cricket clips exist. This is the binding constraint on the
  reels feed.

---

## Rejected sources, and why

Recorded so nobody re-investigates them.

| Source | Why rejected |
|---|---|
| **Dailymotion** | HLS URLs are origin-locked (403 to other referers), expire in ~19 h, and the embed player is geoblocked from datacenter IPs |
| **ESPN / ESPNcricinfo** | ToU (Oct 2026) explicitly bans compiling "any collection of data"; the JSON endpoints work but the licence does not |
| **Cricbuzz scrapers** | `pycricbuzz` dead since 2019; no official API; ToS prohibition |
| **CricketArchive** | £49.99/yr; ToS forbids copying or redistribution |
| **BigBallsData** | Free tier is current-season only; T20I scorecards 42% complete; no redistribution |
| **Kaggle CC BY-NC-SA sets** | Non-commercial + share-alike contaminates the database |
| **Statsguru / Howstat** | HTML-only, no licence, scraping prohibited |

## Redistribution summary

| Source | Store locally? | Redistribute? |
|---|---|---|
| Cricsheet | ✅ | ✅ with attribution (ODC-By) |
| Cricsheet-derived stats (Elo, standings, career totals) | ✅ | ✅ with attribution |
| Sportmonks | ⚠️ per contract | ❌ |
| Unsplash | ✅ | ✅ with attribution |
| Wikimedia video | ✅ | ✅ CC BY-SA (share-alike) |

## A note on derived statistics

Career totals, Elo ratings, standings and league tables in this app are
**computed from Cricsheet deliveries**, not imported.

This means:
- They are our own work, redistributable under ODC-By with Cricsheet credited
- They cover only the Cricsheet era (roughly 2001 onward for Tests/ODIs)
- **They will not match official figures** for players whose careers predate
  that window. Always label them as archive-derived rather than official.
