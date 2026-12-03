#!/usr/bin/env python3
"""
Top-up pass: re-fetch fixtures WITH ball-by-ball.

The first harvest omitted `balls` from its include list, so it captured
scorecards (91% coverage) but zero deliveries. Deliveries are the thing we
cannot get anywhere else for recent matches, so this pass matters most.

Scoped to recent fixtures where the data is complete at source: 1,519 fixtures
since 2024 across 12 leagues. Older fixtures are already covered by Cricsheet,
and early Sportmonks seasons are sparse.

Writes harvest/balls/{id}.json. Resumable.
"""
import json, os, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

BASE = "https://cricket.sportmonks.com/api/v2.0"
TOKEN = os.environ.get("SPORTMONKS_TOKEN", "")
OUT = Path("/root/cricket/work/harvest/balls")
CKPT = OUT / "_done.json"
OUT.mkdir(parents=True, exist_ok=True)

INCLUDE = ("balls,batting,bowling,lineup,venue,runs,scoreboards,tosswon,"
           "manofmatch,localteam,visitorteam,firstumpire,secondumpire,tvumpire")
CUTOFF = "2024-01-01"
PER_HOUR = 1900

_calls = []


def throttle():
    now = time.time()
    hist = [t for t in _calls if now - t < 3600]
    if len(hist) >= PER_HOUR:
        wait = 3600 - (now - hist[0]) + 2
        print(f"    rate limit; sleeping {wait:.0f}s")
        time.sleep(wait)
        hist = []
    _calls[:] = hist + [now]
    time.sleep(3600 / PER_HOUR)


def fetch(fid, retries=6):
    url = f"{BASE}/fixtures/{fid}?" + urllib.parse.urlencode(
        {"include": INCLUDE, "api_token": TOKEN})
    for attempt in range(retries):
        throttle()
        try:
            req = urllib.request.Request(url, headers={"Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429:
                print("    429; sleeping 65s"); time.sleep(65); continue
            if e.code in (500, 502, 503, 504):
                time.sleep(5 * (attempt + 1)); continue
            return None
        except Exception:
            time.sleep(3 * (attempt + 1))
    return None


def main():
    if not TOKEN:
        sys.exit("SPORTMONKS_TOKEN not set — source ~/.bashrc first")

    done = set(json.loads(CKPT.read_text())) if CKPT.exists() else set()

    # index tells us which fixtures are recent
    todo = []
    for p in Path("/root/cricket/work/harvest/fixtures_index").glob("*.json"):
        d = json.loads(p.read_text())
        if (d.get("starting_at") or "") < CUTOFF:
            continue
        if str(d["id"]) in done:
            continue
        todo.append(d["id"])

    todo.sort(key=lambda i: i, reverse=True)
    print(f"recent fixtures needing deliveries: {len(todo)}")

    saved = 0
    for i, fid in enumerate(todo, 1):
        d = fetch(fid)
        if d and d.get("data"):
            (OUT / f"{fid}.json").write_text(json.dumps(d["data"]))
            done.add(str(fid))
            saved += 1
        if i % 25 == 0:
            CKPT.write_text(json.dumps(sorted(done)))
            print(f"    {i}/{len(todo)}  saved={saved}")
    CKPT.write_text(json.dumps(sorted(done)))
    print(f"\ndone. written: {len(list(OUT.glob('*.json')))-1}")


if __name__ == "__main__":
    main()
