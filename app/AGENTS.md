<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project was originally generated on [Lovable](https://lovable.dev).
> **It is no longer connected.** Deploys are driven by `work/deploy_vercel.py`,
> not by Lovable, and the repository of record is
> https://github.com/realsamiul/cricsight.
>
> The original warning about not rewriting published history still applies as
> general good practice, but the Lovable-side sync no longer exists.
<!-- LOVABLE:END -->

# Agent instructions

Read these before changing anything.

## Start here

| Doc | Why |
|---|---|
| [ARCHITECTURE.md](../ARCHITECTURE.md) | How the system fits together, and its scaling ceiling |
| [ETL.md](../ETL.md) | Pipeline order plus the stat rules that must not regress |
| [DATA.md](../DATA.md) | Licences — read before copying any data |
| [DEPLOYMENT.md](../DEPLOYMENT.md) | Deploy mechanics and the two traps that break builds |

## Non-negotiables

1. **`NITRO_PRESET=node-server`** on every build. The default emits a Cloudflare
   Worker that silently fails at runtime.

2. **Never divide by an over count.** `"19.4"` is 19 overs + 4 balls. Use
   `src/lib/overs.ts`.

3. **Run `npx tsc --noEmit` before committing.** The build tolerates type errors
   that break at runtime.

4. **Data files are generated.** `src/data/*.json` comes from `work/`. Editing by
   hand is lost on the next build.

5. **Never expose the Sportmonks token client-side.** It is only read in
   `src/routes/api/live.ts`.

6. **Don't exceed ~500 fixtures** in `fixtures.json`. It is compiled into the
   server bundle. See ARCHITECTURE.md § Scaling limits.

7. **Only one video plays at a time** in the reels feed. The
   `IntersectionObserver` in `reels.tsx` enforces this deliberately.

## Known incomplete work

- `/officials` still reads static data from `lib/gcs-data.ts`
- The Sportmonks harvest (`work/harvest/`) is not integrated into the app
- Wagon wheels are not possible — Cricsheet has no shot direction
- Only 6 video clips exist; Wikimedia's cricket library is thin

## Commands

```bash
cd app && npm run dev                              # develop
cd app && npx tsc --noEmit                         # typecheck
cd app && NITRO_PRESET=node-server npx vite build  # build
cd work && ./build_all.sh                          # rebuild all data
cd work && python3 deploy_vercel.py                # deploy
```
