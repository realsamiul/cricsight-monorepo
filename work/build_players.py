#!/usr/bin/env python3
"""Build players.json / teams.json / standings.json from the ETL aggregate."""
import json, collections, re
from pathlib import Path

OUT = Path("/root/cricket/app/src/data")

agg = json.load(open(OUT / "_player_agg.json"))
fixtures = json.load(open(OUT / "fixtures.json"))

FULL_MEMBER = {"Bangladesh", "India", "Pakistan", "England", "Australia", "New Zealand",
               "South Africa", "Sri Lanka", "West Indies", "Zimbabwe", "Afghanistan", "Ireland"}


def slug(s):
    s = (s or "").lower().replace("&", "and")
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "unknown"


# --- who played for which team (from lineups / fixtures) ---------------------
team_of = {}
for f in fixtures:
    for side in ("localteam", "visitorteam"):
        t = f[side]
        for row in f["batting"] + f["bowling"]:
            if row.get("team_id") == t["id"]:
                team_of.setdefault(row["player_id"], t["name"])

# --- rank players by runs + wickets to pick a presentable set ----------------
rows = []
for pid_, a in agg.items():
    bat = a["bat"]; bowl = a["bowl"]
    runs = bat.get("runs", 0); balls = bat.get("balls", 0)
    wkts = bowl.get("wickets", 0)
    if runs < 150 and wkts < 8:
        continue
    rows.append({
        "id": int(pid_),
        "_agg": a,
        "name": a["name"],
        "team": team_of.get(int(pid_), None),
        "runs": runs, "balls": balls, "inns": bat.get("inns", 0),
        "notout": bat.get("notout", 0), "hs": bat.get("hs", 0),
        "fours": bat.get("fours", 0), "sixes": bat.get("sixes", 0),
        "hundreds": bat.get("hundreds", 0), "fifties": bat.get("fifties", 0),
        "wickets": wkts, "bowl_runs": bowl.get("runs", 0), "bowl_balls": bowl.get("balls", 0),
        "best_w": bowl.get("best_w", 0),
    })

rows.sort(key=lambda r: (r["runs"] + r["wickets"] * 22), reverse=True)
print("qualified players:", len(rows))

# team name -> (id, code, is_national)
try:
    _all_teams = json.load(open(OUT / "teams.json"))
except Exception:
    _all_teams = []
team_index = {t["name"]: (t["id"], t["code"], t["national_team"]) for t in _all_teams}

FMT_ORDER = {"Test/5day": 0, "ODI": 1, "T20I": 2, "T20": 3}


def _career_rows(a, team_id, r):
    """One career row per format, derived from the per-format aggregate."""
    out = []
    apps = a.get("apps", {})
    for fmt, v in sorted(a.get("fmt", {}).items(), key=lambda kv: FMT_ORDER.get(kv[0], 9)):
        b = v.get("bat", {}); w = v.get("bowl", {})
        inns = b.get("inns", 0); no = b.get("notout", 0)
        runs = b.get("runs", 0); balls = b.get("balls", 0)
        wk = w.get("wickets", 0); br = w.get("runs", 0); bb = w.get("balls", 0)
        out.append({
            "type": fmt, "season_id": 0, "team_id": team_id,
            "matches": apps.get(fmt, inns),
            "batting": {
                "runs_scored": runs, "innings": inns, "not_out": no,
                "average": round(runs / max(1, inns - no), 1) if inns else 0.0,
                "strike_rate": round(runs / balls * 100, 1) if balls else 0.0,
                "highest_innings": b.get("hs", 0), "hundred": b.get("hundreds", 0),
                "fifty": b.get("fifties", 0), "four_x": b.get("fours", 0), "six_x": b.get("sixes", 0),
            },
            "bowling": {
                "overs": round(bb / 6, 1), "runs": br, "wickets": wk,
                "average": round(br / wk, 1) if wk else 0.0,
                "econ": round(br / (bb / 6), 2) if bb else 0.0,
                "strike_rate": round(bb / wk, 1) if wk else 0.0,
                "best_wickets": w.get("best_w", 0), "best_runs": 0,
                "fourwickets": 0, "fivewickets": 0, "ten_wickets": 0, "fow_balls": 0,
            },
        })
    return out or [{
        "type": "All", "season_id": 0, "team_id": team_id, "matches": r["inns"],
        "batting": {"runs_scored": r["runs"], "innings": r["inns"], "not_out": r["notout"],
                    "average": 0.0, "strike_rate": 0.0, "highest_innings": r["hs"],
                    "hundred": r["hundreds"], "fifty": r["fifties"],
                    "four_x": r["fours"], "six_x": r["sixes"]},
        "bowling": {"overs": 0, "runs": r["bowl_runs"], "wickets": r["wickets"],
                    "average": 0.0, "econ": 0.0, "strike_rate": 0.0, "best_wickets": r["best_w"],
                    "best_runs": 0, "fourwickets": 0, "fivewickets": 0, "ten_wickets": 0, "fow_balls": 0},
    }]


players = []
for r in rows[:260]:
    sr = round(r["runs"] / r["balls"] * 100, 1) if r["balls"] else 0.0
    avg = round(r["runs"] / max(1, r["inns"] - r["notout"]), 1) if r["inns"] else 0.0
    bavg = round(r["bowl_runs"] / r["wickets"], 1) if r["wickets"] else 0.0
    becon = round(r["bowl_runs"] / (r["bowl_balls"] / 6), 2) if r["bowl_balls"] else 0.0
    # most frequent team in the aggregate wins
    _a = r["_agg"]
    tname = max(_a["teams"].items(), key=lambda kv: kv[1])[0] if _a["teams"] else None
    tinfo = team_index.get(tname) or (0, None, False)
    players.append({
        "_canonical_id": f"player:{slug(r['name'])}",
        "_source": "cricsheet",
        "_source_id": r["id"],
        "id": r["id"],
        "fullname": r["name"],
        "shortname": r["name"],
        "firstname": (r["name"].split() or [""])[0],
        "lastname": " ".join((r["name"].split() or [""])[1:]),
        "team": tname,
        "dateofbirth": None,
        "gender": "Male",
        "battingstyle": None,
        "bowlingstyle": None,
        "position": {"name": "Allrounder" if (r["runs"] > 400 and r["wickets"] > 15)
                     else ("Bowler" if r["wickets"] > r["runs"] / 30 else "Batter")},
        "image_path": None,
        "country_id": tinfo[0] or None,
        "updated_at": "2026-12-01T00:00:00Z",
        "career": _career_rows(_a, tinfo[0], r),
        "_legacy": {
            "type": "All",
            "season_id": 0,
            "team_id": tinfo[0],
            "matches": r["inns"],
            "batting": {
                "runs_scored": r["runs"], "innings": r["inns"], "not_out": r["notout"],
                "average": avg, "strike_rate": sr, "highest_innings": r["hs"],
                "hundred": r["hundreds"], "fifty": r["fifties"],
                "four_x": r["fours"], "six_x": r["sixes"],
            },
            "bowling": {
                "overs": round(r["bowl_balls"] / 6, 1), "runs": r["bowl_runs"],
                "wickets": r["wickets"], "average": bavg, "econ": becon,
                "strike_rate": round(r["bowl_balls"] / r["wickets"], 1) if r["wickets"] else 0,
                "best_wickets": r["best_w"], "best_runs": 0,
                "fourwickets": 0, "fivewickets": 0, "ten_wickets": 0, "fow_balls": 0,
            },
        },
    })

(OUT / "players.json").write_text(json.dumps(players, separators=(",", ":")))
print("wrote players.json", (OUT / "players.json").stat().st_size // 1024, "KB")

