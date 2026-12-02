#!/usr/bin/env python3
"""
Sportmonks enterprise harvest.

The trial runs ~14 days, so this grabs as much as is useful before it lapses.
Output goes to work/harvest/ (NOT bundled into the app until reviewed).

Design rules learned from the earlier pipeline:
  - 2,000 calls/hour PER ENDPOINT, not globally. Rate-limit per path.
  - 429 -> sleep 65s and retry; never drop a fixture because of throttling.
  - Resumable: a JSON checkpoint records completed work, so a restart continues.
  - Idempotent: skip anything already on disk.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

BASE = "https://cricket.sportmonks.com/api/v2.0"
TOKEN = os.environ.get("SPORTMONKS_TOKEN", "")
OUT = Path("/root/cricket/work/harvest")
CKPT = OUT / "_checkpoint.json"

# Leagues worth having. 1=IPL 3=T20I 4=Test 2=ODI 5=BBL 8=PSL 9=BPL
# 11=Asia Cup 12=Ashes 17=ICC T20 WC 18=ICC World Cup 41=Champions Trophy
LEAGUES = [1, 2, 3, 4, 5, 8, 9, 11, 12, 17, 18, 41]

PER_ENDPOINT_HOUR = 1900   # leave headroom under the documented 2000
MIN_INTERVAL = 3600 / PER_ENDPOINT_HOUR   # ~1.9s

_calls: dict[str, list[float]] = {}


def throttle(bucket: str):
    """Per-endpoint sliding window."""
    now = time.time()
    hist = [t for t in _calls.get(bucket, []) if now - t < 3600]
    if len(hist) >= PER_ENDPOINT_HOUR:
        wait = 3600 - (now - hist[0]) + 2
        print(f"    rate limit on {bucket}; sleeping {wait:.0f}s")
        time.sleep(wait)
        hist = []
    _calls[bucket] = hist + [now]
    time.sleep(MIN_INTERVAL)


def get(path, params=None, bucket=None, retries=6):
    q = {"api_token": TOKEN}
    if params:
        q.update(params)
    url = f"{BASE}/{path}?{urllib.parse.urlencode(q, doseq=True)}"
    b = bucket or path.split("/")[0]

    for attempt in range(retries):
        throttle(b)
        try:
            req = urllib.request.Request(url, headers={"Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429:
                print(f"    429 on {path}; sleeping 65s")
                time.sleep(65)
                continue
            if e.code in (500, 502, 503, 504):
                time.sleep(5 * (attempt + 1))
                continue
            if e.code == 404:
                return None
            # 403 usually means the plan does not cover this league
            return {"error": e.code, "path": path}
        except Exception:
            time.sleep(3 * (attempt + 1))
    return None


def load_ckpt():
    if CKPT.exists():
        return json.loads(CKPT.read_text())
    return {"fixtures_done": [], "leagues_done": [], "phases": {}}


def save_ckpt(c):
    CKPT.parent.mkdir(parents=True, exist_ok=True)
    CKPT.write_text(json.dumps(c, indent=1))


def write(path: Path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data))


def phase_leagues(ck):
    print("== leagues")
    for lid in LEAGUES:
        if lid in ck["leagues_done"]:
            continue
        d = get(f"leagues/{lid}")
        if d and "data" in d and d["data"]:
            write(OUT / "leagues" / f"{lid}.json", d["data"])
            print(f"   league {lid}: {d['data'].get('name')}")
        ck["leagues_done"].append(lid)
        save_ckpt(ck)


def phase_seasons(ck):
    print("== seasons")
    if ck["phases"].get("seasons"):
        return
    d = get("seasons")
    if d and "data" in d:
        for s in d["data"]:
            if s.get("league_id") in LEAGUES:
                write(OUT / "seasons" / f"{s['id']}.json", s)
        print(f"   seasons for target leagues: {len(list((OUT / 'seasons').glob('*.json')))}")
    ck["phases"]["seasons"] = True
    save_ckpt(ck)


def phase_fixtures(ck):
    """Page through fixtures per league, newest first."""
    print("== fixture discovery")
    for lid in LEAGUES:
        key = f"fixtures_list_{lid}"
        if ck["phases"].get(key):
            continue
        page = 1
        seen = 0
        while True:
            d = get(
                "fixtures",
                {"filter[league_id]": lid, "sort": "-starting_at",
                 "per_page": 100, "page": page},
            )
            if not d or not d.get("data"):
                break
            for f in d["data"]:
                write(OUT / "fixtures_index" / f"{f['id']}.json", {
                    "id": f["id"], "league_id": f.get("league_id"),
                    "season_id": f.get("season_id"), "starting_at": f.get("starting_at"),
                    "type": f.get("type"), "status": f.get("status"),
                    "localteam_id": f.get("localteam_id"),
                    "visitorteam_id": f.get("visitorteam_id"),
                })
            seen += len(d["data"])
            page += 1
            if page > 60:   # safety: 6,000 fixtures per league
                break
        print(f"   league {lid}: {seen} fixtures")
        ck["phases"][key] = True
        save_ckpt(ck)


def phase_scorecards(ck, budget=400):
    """Fetch full fixtures with includes, highest-value first."""
    idx = list((OUT / "fixtures_index").glob("*.json"))
    done = set(ck["fixtures_done"])
    todo = []
    for p in idx:
        f = json.loads(p.read_text())
        if f["id"] in done:
            continue
        todo.append(f)

    # newborns first: recent matches are what a live product needs
    todo.sort(key=lambda f: f.get("starting_at") or "", reverse=True)
    todo = todo[:budget]

    print(f"== scorecards: {len(todo)} to fetch (of {len(idx)} indexed)")
    inc = ("batting,bowling,lineup,venue,runs,scoreboards,tosswon,"
           "manofmatch,localteam,visitorteam,firstumpire,secondumpire,tvumpire")
    for i, f in enumerate(todo, 1):
        fid = f["id"]
        d = get(f"fixtures/{fid}", {"include": inc}, bucket="fixtures")
        if d and "data" in d and d["data"]:
            write(OUT / "fixtures" / f"{fid}.json", d["data"])
        ck["fixtures_done"].append(fid)
        if i % 25 == 0:
            save_ckpt(ck)
            print(f"   {i}/{len(todo)}")
    save_ckpt(ck)


def main():
    if not TOKEN:
        sys.exit("SPORTMONKS_TOKEN not set — source ~/.bashrc first")

    budget = int(sys.argv[1]) if len(sys.argv) > 1 else 400
    ck = load_ckpt()
    phase_leagues(ck)
    phase_seasons(ck)
    phase_fixtures(ck)
    phase_scorecards(ck, budget=budget)

    n = len(list((OUT / "fixtures").glob("*.json")))
    print(f"\ndone. fixtures on disk: {n}")
    print(f"output: {OUT}")


if __name__ == "__main__":
    main()
