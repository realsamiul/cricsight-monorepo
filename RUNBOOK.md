# Runbook

Operational tasks, in the order they are likely to be needed.

---

## The Sportmonks key expires ~2026-12-16

**Before it lapses:**

```bash
cd work
source ~/.bashrc
SPORTMONKS_TOKEN="$SPORTMONKS_TOKEN" python3 harvest_sportmonks.py 3000
```

This is the only time-limited asset in the project. A 14-day enterprise trial
with 178 leagues is not something to waste. Priority order:

1. **IPL and BPL fixtures** — the leagues a cricket audience actually watches
2. **T20I/ODI recent history** — Sportmonks has better coverage than Cricsheet here for some windows
3. Everything else

The harvester is resumable. Check progress:

```bash
ls work/harvest/fixtures | wc -l        # fetched
ls work/harvest/fixtures_index | wc -l  # discovered
tail -3 work/harvest/harvest.log
```

**After it lapses:** nothing breaks. The live strip disappears, `/live/*` shows
"Live feed unavailable", and every historical route keeps working from local
JSON. Update `/api/live` only if you want to remove the failing calls entirely.

**The archive harvest is already complete.** 5,051 fixtures are on disk. The
only remaining work that needs the token is optional (squads, player careers).
See [HARVEST.md](./HARVEST.md).

---

## Rebuilding the data from scratch

Only needed if Cricsheet publishes changes you want, or if a build step
misbehaves.

```bash
# 1. Get the source archives (not committed — see ETL.md)
mkdir -p /tmp/opencode/survey/cricsheet && cd $_
for f in bpl t20s_male_json odis_male_json tests_male_json; do
  curl -LO "https://cricsheet.org/downloads/$f.zip"
done
curl -LO "https://cricsheet.org/register/people.csv"

# 2. Rebuild
cd /root/cricket/work
source ~/.bashrc
./build_all.sh
```

Takes roughly 2 minutes end to end. Output lands in `app/src/data/`.

---

## Adding video clips

Wikimedia's cricket library is exhausted at ~6 usable clips. If more are needed,
`build_reels.py` accepts a count:

```bash
cd work && python3 build_reels.py 10
```

If it returns 429, Wikimedia is rate-limiting. The script caches sources in
`work/reels_src/`, so a re-run never re-downloads. Wait an hour.

**Licence obligation:** every clip is CC BY-SA. Its author and licence must stay
visible in the reel UI (`FeedCard` renders `item.credit`). Do not strip it.

---

## Changing the fixture count

`fixtures.json` is imported directly, so it lands inside the server bundle. At
240 matches that is ~3 MB and builds fine. **Do not exceed roughly 500** without
first moving to a database (ARCHITECTURE.md § Scaling limits).

To change the count:

```python
# work/etl.py
keep = matches[:240]     # <- this line
```

---

## Deploying

```bash
cd work && python3 deploy_vercel.py
```

Then run the post-deploy checklist in DEPLOYMENT.md. If pages work but images or
video return **500**, the `handle: filesystem` route is missing from
`config.json` — see DEPLOYMENT.md.

---

## If the typecheck fails after a data rebuild

The data builders sometimes emit `null` where the app expects a value (new teams
without a code, players without a birthday). Run:

```bash
cd app && npx tsc --noEmit
```

Common causes:

| Error | Fix |
|---|---|
| `Type 'null' is not assignable` | Add a null guard at the use site, not a `!` |
| `exactOptionalPropertyTypes` | Spread conditionally: `...(x ? { x } : {})` |
| Missing route in `routeTree.gen.ts` | Restart the dev server to regenerate |

---

## Recovering from a bad deploy

Deployments are immutable. Promote an earlier one:

```bash
source ~/.bashrc
curl -X POST "https://api.vercel.com/v9/projects/cricsight/promote/dpl_<id>" \
  -H "Authorization: Bearer $VERCEL_TOKEN"
```

List recent deployments to find the id.

---

## Sunsetting the app

If this project is ever retired, the licence obligations that must be honoured
are listed in DATA.md. In short: Cricsheet attribution, Unsplash photographer
credits, and CC BY-SA share-alike on the video clips.
