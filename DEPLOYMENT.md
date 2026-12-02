# Deployment

## How a deploy works

We do **not** deploy from git on Vercel. Deploys are pushed by script, which
uploads the built output directly. This exists because the app needs the Nitro
`node-server` preset, and Vercel's automatic detection builds a different target.

```bash
cd work
python3 deploy_vercel.py        # deploy the built app
```

That script does three things:

1. **Stages** `app/.output` into Vercel's Build Output API v3 layout:
   ```
   .vercel/output/config.json
   .vercel/output/static/**          <- assets, deliveries, reels, intro
   .vercel/output/functions/index.func/
       .vc-config.json               <- { runtime: nodejs22.x, handler: index.mjs }
       ...the whole server bundle
   ```
2. **Uploads** every file by SHA to `/v2/files` (409 means Vercel already has it)
3. **Creates** a production deployment at `/v13/deployments`

### Build first — always

```bash
cd app
NITRO_PRESET=node-server npx vite build
```

**Without `NITRO_PRESET=node-server` you get a Cloudflare Worker bundle**, which
silently exports a fetch handler and never binds a port. The deploy then succeeds
and every request 500s.

---

## Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `SPORTMONKS_TOKEN` | Vercel (all envs) + local shell | Live scores |

Set on Vercel:

```bash
curl -X POST "https://api.vercel.com/v10/projects/cricsight/env" \
  -H "Authorization: Bearer $VERCEL_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"key":"SPORTMONKS_TOKEN","value":"...","type":"encrypted","target":["production"]}'
```

The token is read **only** in `src/routes/api/live.ts`, which runs on the server.
It never reaches the browser.

---

## The static routing trap

The build output config **must** include `handle: filesystem`:

```json
{
  "version": 3,
  "routes": [
    { "handle": "filesystem" },
    { "src": "/(.*)", "dest": "/index" }
  ]
}
```

Without it, the catch-all matches every request including `/reels/*.mp4` and
`/intro/*.jpg`, pushing them into the Node function, which returns
`500 {"error":true,"unhandled":true}` instead of serving the file.

This is already handled in `deploy_vercel.py`. Do not remove it.

---

## Rollback

Every deployment is immutable. To roll back, redeploy an earlier local build, or
point the production alias at an older deployment:

```bash
curl -X POST "https://api.vercel.com/v9/projects/cricsight/promote/dpl_XXXX" \
  -H "Authorization: Bearer $VERCEL_TOKEN"
```

---

## Alternative: Modal

`work/modal_deploy.py` deploys the same `.output` to Modal:

```bash
MODAL_PROFILE=samiulkarim modal deploy work/modal_deploy.py
```

It uses `node:22-slim` because Debian's packaged Node (v18) is too old for the
Nitro bundle. Useful as a fallback if Vercel is unavailable.

---

## Post-deploy checklist

```bash
B=https://your-deployment.vercel.app
for p in /reels /matches /scorecard /players /venues /search; do
  printf "%-12s -> " "$p"; curl -s -o /dev/null -w '%{http_code}\n' "$B$p"
done

# static assets (these are the ones that break first)
curl -s -o /dev/null -w 'video  %{http_code} %{content_type}\n' "$B/reels/<file>.mp4"
curl -s -o /dev/null -w 'frame  %{http_code} %{content_type}\n' "$B/intro/frame-0.jpg"

# live feed (requires the Sportmonks key)
curl -s "$B/api/live" | head -c 200
```

---

## If the Sportmonks key expires

Expected around **2026-12-16**. Symptoms and behaviour:

- `/api/live` returns `500 {"error":"SPORTMONKS_TOKEN not configured"}` or a 502
  from upstream
- The live strip on `/matches` disappears silently (`LiveStrip.tsx` catches)
- `/live/$fixtureId` shows "Live feed unavailable"

**Nothing else breaks.** All historical routes read local JSON and have no
network dependency.

To restore: set a new `SPORTMONKS_TOKEN` on Vercel and redeploy, or run locally
with the variable exported.

---

## Token rotation

Credentials live in `~/.bashrc` on the build machine:

```bash
GITHUB_TOKEN        # pushes to github.com/realsamiul/cricsight
VERCEL_TOKEN        # deploys
SPORTMONKS_TOKEN    # live data (expires)
UNSPLASH_ACCESS_KEY # media build (50 req/hour)
```

**Always `source ~/.bashrc` before scripting against them.** Non-interactive
shells inherit a *stale* environment — this has caused tokens to appear dead when
they were valid.
