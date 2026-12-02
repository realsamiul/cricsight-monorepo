#!/usr/bin/env python3
"""Derive team ratings + series standings from Cricsheet results."""
import json, collections
from pathlib import Path

OUT = Path("/root/cricket/app/src/data")
res = json.load(open(OUT / "_results.json"))
teams = json.load(open(OUT / "teams.json"))
tmeta = {t["name"]: t for t in teams}

FMT = {"Test/5day": "test", "ODI": "odi", "T20I": "t20i", "T20": "t20i"}
BASE = 1000.0
K = 24.0

ratings = collections.defaultdict(lambda: collections.defaultdict(lambda: 1000.0))
played = collections.defaultdict(lambda: collections.defaultdict(int))
won = collections.defaultdict(lambda: collections.defaultdict(int))

# chronological
res.sort(key=lambda r: r["d"])
for r in res:
    f = FMT.get(r["t"])
    if not f:
        continue
    h, a, note = r["h"], r["a"], r["w"]
    if not note:
        continue
    if " tied" in note or note.startswith("No result"):
        continue
    if note.startswith(h):
        w, l = h, a
    elif note.startswith(a):
        w, l = a, h
    else:
        continue
    rh, ra = ratings[f][h], ratings[f][a]
    exp_h = 1 / (1 + 10 ** ((ra - rh) / 400))
    sh = 1.0 if w == h else 0.0
    ratings[f][h] = rh + K * (sh - exp_h)
    ratings[f][a] = ra + K * ((1 - sh) - (1 - exp_h))
    played[f][h] += 1; played[f][a] += 1
    won[f][w] += 1

rankings = {}
for f in ("test", "odi", "t20i"):
    rows = []
    for name, rating in ratings[f].items():
        if played[f][name] < 12:
            continue
        t = tmeta.get(name)
        if not t or not t.get("national_team"):
            continue
        rows.append({"position": 0, "rating": int(round(rating)), "matches": played[f][name],
                     "points": int(round(rating * played[f][name] / 100)),
                     "id": t["id"], "code": t["code"], "name": t["name"]})
    rows.sort(key=lambda x: -x["rating"])
    for i, r in enumerate(rows):
        r["position"] = i + 1
    rankings[f] = {"data": [{"team": rows[:12]}]}
    print(f, "->", len(rows), "teams;", rows[0]["code"], rows[0]["rating"])

(OUT / "rankings.json").write_text(json.dumps(rankings, separators=(",", ":")))

# --- standings: use most recent T20I series with >=5 decided matches ---------
# group by event name when available; fall back to month bucket
ev = collections.defaultdict(lambda: collections.defaultdict(lambda: {"p": 0, "w": 0, "l": 0, "pts": 0}))
for m in json.load(open(OUT / "fixtures.json")):
    e = m.get("event") or "Recent internationals"
    f = FMT.get(m.get("type"))
    if f != "t20i":
        continue
    note = m.get("note") or ""
    if not note or "No result" in note or " tied" in note:
        continue
    h, a = m["localteam"]["name"], m["visitorteam"]["name"]
    ev[e][h]["p"] += 1; ev[e][a]["p"] += 1
    if note.startswith(h):
        ev[e][h]["w"] += 1; ev[e][h]["pts"] += 2; ev[e][a]["l"] += 1
    elif note.startswith(a):
        ev[e][a]["w"] += 1; ev[e][a]["pts"] += 2; ev[e][h]["l"] += 1

FULL = {"Bangladesh","India","Pakistan","England","Australia","New Zealand",
        "South Africa","Sri Lanka","West Indies","Zimbabwe","Afghanistan","Ireland"}
best = None
for e, tbl in ev.items():
    decided = sum(v["p"] for v in tbl.values()) // 2
    fm = len([n for n in tbl if n in FULL])
    if fm < 2 or decided < 4:
        continue
    # prefer bigger events with more full members
    score = fm * 10 + decided + (25 if "World Cup" in e else 0) + (15 if "Ashes" in e else 0)
    if best is None or score > best[1]:
        best = (e, score, tbl, decided)

if best:
    e, score, tbl, decided = best
    rows = []
    for i, (name, v) in enumerate(sorted(tbl.items(), key=lambda kv: (-kv[1]["pts"], -kv[1]["w"]))):
        t = tmeta.get(name) or {}
        rows.append({"team_id": t.get("id", 0), "team_code": t.get("code", "TBC"),
                     "team_name": name, "position": i + 1, "matches": v["p"],
                     "won": v["w"], "lost": v["l"], "drawn": 0, "tied": 0,
                     "no_result": 0, "points": v["pts"], "net_run_rate": 0.0})
    (OUT / "standings.json").write_text(json.dumps({"event": e, "rows": rows}, separators=(",", ":")))
    print("standings from:", e, "->", len(rows), "teams")
