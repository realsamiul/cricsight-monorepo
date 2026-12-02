#!/usr/bin/env python3
"""
Cricsheet -> CricketApp data snapshot.

Reads Cricsheet JSON zips (ball-by-ball) and emits:
  app/src/data/*.json   (fixtures, players, teams, standings, scorecards)

Free, unlimited, no API key. Rebuild with:  python3 etl.py
"""
import json, os, re, zipfile, collections, math, random
from pathlib import Path
from datetime import date, datetime

SRC = Path("/tmp/opencode/survey/cricsheet")
PEOPLE_CSV = Path("/root/cricket/work/people.csv")
OUT = Path("/root/cricket/app/src/data")
OUT.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------- name maps
# Cricsheet uses short scorecard names ("Tamim Iqbal", "Mushfiqur Rahim").
# Full names come from the people register if present, else heuristics.

FULL_MEMBER = {
    "Bangladesh": ("BAN", 18),
    "India": ("IND", 2),
    "Pakistan": ("PAK", 8),
    "England": ("ENG", 1),
    "Australia": ("AUS", 3),
    "New Zealand": ("NZ", 5),
    "South Africa": ("SA", 4),
    "Sri Lanka": ("SL", 6),
    "West Indies": ("WI", 7),
    "Zimbabwe": ("ZIM", 9),
    "Afghanistan": ("AFG", 10),
    "Ireland": ("IRE", 11),
}
# Fallback codes for non-full-members / franchises seen in BPL etc.
EXTRA_TEAMS = {
    "Comilla Victorians": ("COV", 201), "Dhaka Dominators": ("DHD", 202),
    "Fortune Barishal": ("FBA", 203), "Khulna Tigers": ("KHT", 204),
    "Rangpur Riders": ("RPR", 205), "Sylhet Strikers": ("SYL", 206),
    "Chattogram Challengers": ("CGC", 207), "Durdanto Dhaka": ("DRD", 208),
    "Minister Group Dhaka": ("MGD", 209), "Khulna Tigers ": ("KHT", 204),
}
# Correct 3-letter codes for nations whose initials heuristic gives 1–2 letters
CODES = {
    "Nepal": "NEP", "Namibia": "NAM", "Oman": "OMA", "United States of America": "USA",
    "United Arab Emirates": "UAE", "Papua New Guinea": "PNG", "Hong Kong": "HKG",
    "Netherlands": "NED", "Scotland": "SCO", "Canada": "CAN", "Kenya": "KEN",
    "Uganda": "UGA", "Singapore": "SGP", "Malaysia": "MAS", "Bermuda": "BER",
    "Bahamas": "BAH", "Qatar": "QAT", "Kuwait": "KUW", "Saudi Arabia": "SAU",
    "Bahrain": "BHR", "Maldives": "MDV", "Thailand": "THA", "Japan": "JPN",
    "China": "CHN", "Philippines": "PHI", "Indonesia": "INA", "Vanuatu": "VAN",
    "Fiji": "FIJ", "Samoa": "SAM", "Tanzania": "TAN", "Rwanda": "RWA",
    "Nigeria": "NGA", "Ghana": "GHA", "Botswana": "BOT", "Malawi": "MWI",
    "Mozambique": "MOZ", "Argentina": "ARG", "Brazil": "BRA", "Chile": "CHI",
    "Peru": "PER", "Mexico": "MEX", "Suriname": "SUR", "Cayman Islands": "CAY",
    "Panama": "PAN", "Austria": "AUT", "Belgium": "BEL", "France": "FRA",
    "Spain": "ESP", "Portugal": "POR", "Norway": "NOR", "Sweden": "SWE",
    "Finland": "FIN", "Estonia": "EST", "Luxembourg": "LUX", "Malta": "MLT",
    "Cyprus": "CYP", "Greece": "GRE", "Turkey": "TUR", "Israel": "ISR",
    "Bulgaria": "BUL", "Romania": "ROU", "Hungary": "HUN", "Czechia": "CZE",
    "Poland": "POL", "Croatia": "CRO", "Serbia": "SRB", "Slovenia": "SLO",
    "Denmark": "DEN", "Germany": "GER", "Italy": "ITA", "Jersey": "JER",
    "Guernsey": "GUE", "Costa Rica": "CRC", "Falkland Islands": "FLK",
    "Gibraltar": "GIB", "Isle of Man": "IOM", "ICC World XI": "WXI",
    "Asia XI": "ASX", "Africa XI": "AFX",
}

TEAM_CODE = {**{k: v[0] for k, v in FULL_MEMBER.items()},
             **{k: v[0] for k, v in EXTRA_TEAMS.items()},
             **CODES}
TEAM_ID = {**{k: v[1] for k, v in FULL_MEMBER.items()}, **{k: v[1] for k, v in EXTRA_TEAMS.items()}}


def load_people():
    """Global short-name -> Cricsheet person id (8 hex chars)."""
    import csv
    out = {}
    if PEOPLE_CSV.exists():
        for r in csv.DictReader(open(PEOPLE_CSV)):
            nm = (r.get("name") or "").strip()
            hx = (r.get("identifier") or "").strip()
            if nm and hx and nm not in out:
                out[nm] = hx
    return out


def slug(s):
    s = (s or "").lower().replace("&", "and")
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "unknown"


_EXTRA_IDS = {}
def team_meta(name):
    # Full members and known franchises have a fixed id. CODES-only entries
    # (associate nations) do not, so they fall through to the sequential pool.
    if name in TEAM_ID:
        TEAM_NAME[TEAM_ID[name]] = name
        return TEAM_CODE.get(name) or CODES.get(name) or name[:3].upper(), TEAM_ID[name]
    if name not in _EXTRA_IDS:
        _EXTRA_IDS[name] = 500 + len(_EXTRA_IDS)
    tid = _EXTRA_IDS[name]
    TEAM_NAME[tid] = name
    code = CODES.get(name) or "".join(w[0] for w in name.split()[:3]).upper()[:3] or name[:3].upper()
    return code, tid


def overs_str(balls):
    return f"{balls // 6}.{balls % 6}"


def rr(runs, balls):
    if balls == 0:
        return 0.0
    return round(runs / (balls / 6), 2)


# ---------------------------------------------------------------- per-match
def parse_match(raw, match_id, gender_filter="male"):
    info = raw["info"]
    if info.get("gender") != gender_filter:
        return None
    if info.get("team_type") not in ("international", "club"):
        return None

    reg = (info.get("registry") or {}).get("people") or {}
    if reg:
        NAME2ID.update(reg)
    teams = info.get("teams") or []
    if len(teams) < 2:
        return None
    dates = info.get("dates") or []
    if not dates:
        return None

    # ---- innings accumulation
    batting = []   # per-batter rows
    bowling = []   # per-bowler rows
    scoreboards = []
    runs_summary = []
    balls_out = []
    lineup = []
    for tname, plist in (info.get("players") or {}).items():
        tid_x = team_meta(tname)[1]
        for p in plist:
            ppid = pid(p)
            lineup.append({"player_id": ppid, "team_id": tid_x})
            if ppid:
                PLAYER_TEAM.setdefault(ppid, collections.Counter())[tname] += 1

    total_by_team = {}
    wickets_by_team = {}
    balls_by_team = {}

    fow_by_sb = {}
    partnerships_by_sb = {}
    for idx, inn in enumerate(raw.get("innings", [])):
        if inn.get("super_over"):
            continue  # exhibition innings: never part of career aggregates
        tname = inn.get("team")
        if not tname:
            continue
        tid = team_meta(tname)[1]
        sb = "S%d" % (idx + 1)
        runs = 0
        wkts = 0
        legal = 0
        extras_tot = collections.Counter()
        bat_rows = {}
        bowl_rows = {}
        fow = []
        # partnership accumulator: (batter_a, batter_b) -> runs/balls
        partners = []
        cur = {"a": None, "b": None, "runs": 0, "balls": 0, "wicket": 0,
               "a_runs": 0, "b_runs": 0}

        for ov in inn.get("overs", []):
            for dl in ov.get("deliveries", []):
                r = dl.get("runs", {})
                ex = dl.get("extras", {})
                tot = r.get("total", 0)
                runs += tot
                batter = dl.get("batter")
                bowler = dl.get("bowler")
                nonstriker = dl.get("non_striker")

                # extras
                wides = ex.get("wides", 0)
                noballs = ex.get("noballs", 0)
                byes = ex.get("byes", 0)
                legbyes = ex.get("legbyes", 0)
                extras_tot["wide"] += wides
                extras_tot["noball"] += noballs
                extras_tot["bye"] += byes
                extras_tot["leg_bye"] += legbyes

                legal_ball = 1 if (wides == 0 and noballs == 0) else 0
                if legal_ball:
                    legal += 1

                # ---- partnership bookkeeping
                legal_for_p = 1 if (wides == 0 and noballs == 0) else 0
                striker = batter
                if cur["a"] is None and cur["b"] is None:
                    cur["a"], cur["b"] = striker, nonstriker
                elif striker not in (cur["a"], cur["b"]):
                    # new batter in after a wicket: close the previous pair
                    partners.append(dict(cur))
                    cur = {"a": striker, "b": nonstriker, "runs": 0, "balls": 0,
                           "wicket": cur["wicket"], "a_runs": 0, "b_runs": 0}
                cur["runs"] += tot
                cur["balls"] += legal_for_p
                bat_runs = r.get("batter", 0)
                if striker == cur["a"]:
                    cur["a_runs"] += bat_runs
                elif striker == cur["b"]:
                    cur["b_runs"] += bat_runs

                # batter stats
                b = bat_rows.setdefault(batter, {"player_id": pid(batter), "name": batter, "score": 0, "ball": 0,
                                                 "four_x": 0, "six_x": 0, "out": False, "dismissal": None,
                                                 "team_id": tid, "scoreboard": sb})
                # A no-ball IS a ball faced; a wide is not.
                if wides == 0:
                    b["ball"] += 1
                b["score"] += r.get("batter", 0)
                # runs.non_boundary marks an all-run/overthrow 4 or 6 — it must
                # not be credited to the boundaries column.
                if not r.get("non_boundary"):
                    if r.get("batter", 0) == 4:
                        b["four_x"] += 1
                    elif r.get("batter", 0) == 6:
                        b["six_x"] += 1

                # bowler stats
                w = bowl_rows.setdefault(bowler, {"player_id": pid(bowler), "name": bowler, "overs": 0, "runs": 0,
                                                  "wickets": 0, "medians": 0, "wide": 0, "noball": 0,
                                                  "balls": 0, "_over_runs": collections.Counter()})
                w["runs"] += tot - (byes + legbyes)
                w["wide"] += wides
                w["noball"] += noballs
                w["balls"] += legal_ball
                over_no = int(float(dl.get("actual_delivery", "0.0").split(".")[0]))
                w["_over_runs"][over_no] += tot - (byes + legbyes)

                # wickets
                for wk in dl.get("wickets", []) or []:
                    kind = wk.get("kind")
                    if kind in ("retired hurt", "retired out"):
                        continue
                    scorer_kind = kind
                    wkts += 1
                    po = wk.get("player_out")
                    if po in bat_rows:
                        bat_rows[po]["out"] = True
                        bat_rows[po]["dismissal"] = describe_dismissal(kind, wk, bowler, dl)
                    if kind in ("bowled", "lbw", "caught", "stumped", "caught and bowled",
                                "hit wicket", "obstructing the field"):
                        w["wickets"] += 1
                    fow.append({"wicket": wkts, "score": runs, "batter": po,
                                "over": dl.get("actual_delivery", "")})
                    cur["wicket"] = wkts

                balls_out.append({
                    "ball": float(dl.get("actual_delivery", "0.0")),
                    "bowler": bowler, "batsman": batter,
                    "runs": tot, "out": bool(dl.get("wickets")),
                    "four": r.get("batter", 0) == 4, "six": r.get("batter", 0) == 6,
                    "team_id": tid,
                })

        # maidens
        for w in bowl_rows.values():
            for o, rr_ in w["_over_runs"].items():
                if rr_ == 0:
                    w["medians"] += 1
            del w["_over_runs"]

        # innings total
        total_by_team[tid] = runs
        wickets_by_team[tid] = wkts
        balls_by_team[tid] = legal

        scoreboards.append({
            "id": len(scoreboards) + 1, "fixture_id": int(match_id), "scoreboard": sb,
            "team_id": tid, "score": runs, "wickets": wkts, "overs": overs_str(legal),
            "extras": {"wide": extras_tot["wide"], "bye": extras_tot["bye"],
                       "leg_bye": extras_tot["leg_bye"], "noball": extras_tot["noball"],
                       "total": sum(extras_tot.values())},
        })
        runs_summary.append({"team_id": tid, "score": runs, "wickets": wkts,
                             "overs": overs_str(legal)})

        for i, (name, row) in enumerate(sorted(bat_rows.items(), key=lambda kv: -kv[1]["score"])):
            batting.append({
                "player_id": row["player_id"], "player_name": row.get("name"), "score": row["score"], "ball": row["ball"],
                "four_x": row["four_x"], "six_x": row["six_x"],
                "rate": round(row["score"] / row["ball"] * 100, 2) if row["ball"] else 0.0,
                "scoreboard": sb, "bowling_player_id": None, "catch_stump_player_id": None,
                "runout_by_id": None, "fow_score": None, "fow_balls": None,
                "sort": i + 1, "team_id": tid,
                "dismissal": row["dismissal"] or ("not out" if not row["out"] else "out"),
                "out": row["out"],
            })
        for name, w in bowl_rows.items():
            overs = w["balls"] / 6.0
            bowling.append({
                "player_id": w["player_id"], "player_name": w.get("name"), "overs": round(overs, 1),
                "medians": w["medians"], "runs": w["runs"], "wickets": w["wickets"],
                "rate": round(w["runs"] / overs, 2) if overs else 0.0,
                "wide": w["wide"], "noball": w["noball"], "team_id": tid,
            })

        inn["_fow"] = fow
        fow_by_sb[sb] = fow
        # final unbroken stand
        if cur["a"] and cur["b"]:
            partners.append(dict(cur))
        partnerships_by_sb[sb] = [
            {"batsman_one_id": pid(p_["a"]), "batsman_two_id": pid(p_["b"]),
             "batsman_one": {"name": p_["a"], "runs": p_["a_runs"]},
             "batsman_two": {"name": p_["b"], "runs": p_["b_runs"]},
             "total": p_["runs"], "balls": p_["balls"], "wicket": p_["wicket"]}
            for p_ in partners if p_["a"] and p_["b"]
        ]

    # ---- outcome
    outcome = info.get("outcome", {})
    winner = outcome.get("winner")
    note = None
    if winner:
        by = outcome.get("by", {})
        if "runs" in by:
            note = f"{winner} won by {by['runs']} runs"
        elif "wickets" in by:
            note = f"{winner} won by {by['wickets']} wickets"
        elif "innings" in by:
            note = f"{winner} won by an innings and {by['innings']} runs"
        else:
            note = f"{winner} won"
    elif outcome.get("result") == "tie":
        note = "Match tied"
    elif outcome.get("result") == "no result":
        note = "No result"
    elif outcome.get("method"):
        note = f"Won by {outcome.get('method')}"

    d0 = dates[0]
    fmt = info.get("match_type", "T20")
    fmt_map = {"Test": "Test/5day", "ODI": "ODI", "T20": "T20I" if info.get("team_type") == "international" else "T20"}
    ctype = fmt_map.get(fmt, fmt)

    lname = teams[0]
    vname = teams[1]
    lcode, lid = team_meta(lname)
    vcode, vid = team_meta(vname)

    return {
        "_canonical_id": f"fixture:{d0}-{lcode.lower()}-v-{vcode.lower()}",
        "_source": "cricsheet",
        "_source_id": int(match_id),
        "id": int(match_id),
        "starting_at": f"{d0}T10:00:00Z",
        "status": "COMPLETED",
        "type": ctype,
        "note": note,
        "winner_team_id": team_meta(winner)[1] if winner else None,
        "elected": info.get("toss", {}).get("decision"),
        "toss_won_team_id": team_meta(info.get("toss", {}).get("winner"))[1] if info.get("toss", {}).get("winner") else None,
        "total_overs_played": info.get("overs"),
        "overs_limit": info.get("overs"),
        "venue_id": 500 + (abs(hash(info.get("venue", ""))) % 300),
        "firstumpire_id": None, "secondumpire_id": None, "tvumpire_id": None,
        "referee_id": None,
        "man_of_match_id": pid((info.get("player_of_match") or [None])[0]),
        "man_of_series_id": None,
        "runs": runs_summary,
        "scoreboards": scoreboards,
        "batting": batting,
        "bowling": bowling,
        "balls": balls_out[:120],  # cap; split out at write time
        "lineup": lineup,
        "venue": {"id": 500 + (abs(hash(info.get("venue", ""))) % 300),
                  "name": info.get("venue") or "Venue TBC",
                  "city": info.get("city") or ""},
        "localteam": {"id": lid, "code": lcode, "name": lname, "image_path": None,
                      "score": score_str(total_by_team.get(lid), wickets_by_team.get(lid), balls_by_team.get(lid))},
        "visitorteam": {"id": vid, "code": vcode, "name": vname, "image_path": None,
                        "score": score_str(total_by_team.get(vid), wickets_by_team.get(vid), balls_by_team.get(vid))},
        "manofmatch": {"id": pid((info.get("player_of_match") or [None])[0]),
                       "fullname": (info.get("player_of_match") or ["TBC"])[0],
                       "_canonical_id": "player:" + slug((info.get("player_of_match") or ["tbc"])[0]),
                       "_source": "cricsheet", "_source_id": pid((info.get("player_of_match") or [None])[0])},
        "tosswon": None,
        "firstumpire": None, "secondumpire": None, "tvumpire": None,
        "weather_report": None,
        "draw_noresult": outcome.get("result") == "no result",
        "partnerships": partnerships_by_sb,
        "fow": {sb: [{"wicket": x["wicket"], "score": x["score"],
                      "batter": x["batter"], "over": x["over"]} for x in rows]
                for sb, rows in fow_by_sb.items()},
        "event": (info.get("event") or {}).get("name") if isinstance(info.get("event"), dict) else info.get("event"),
        "season": info.get("season"),
    }


def score_str(runs, wkts, balls):
    if runs is None:
        return None
    return f"{runs}/{wkts} ({overs_str(balls or 0)} Ov)"


def describe_dismissal(kind, wk, bowler, dl):
    fielders = ", ".join(f.get("name", "") for f in (wk.get("fielders") or []) if f.get("name"))
    if kind == "caught":
        return f"c {fielders or 'fielder'} b {bowler}"
    if kind == "caught and bowled":
        return f"c & b {bowler}"
    if kind == "bowled":
        return f"b {bowler}"
    if kind == "lbw":
        return f"lbw b {bowler}"
    if kind == "stumped":
        return f"st {fielders} b {bowler}"
    if kind == "run out":
        return f"run out ({fielders or 'fielder'})"
    if kind == "hit wicket":
        return f"hit wicket b {bowler}"
    return kind


TEAM_NAME = {}
NAME2ID = {}   # Cricsheet registry: short name -> 8-hex person id
PLAYER_TEAM = {}  # pid -> Counter(team name)
_PID_CACHE = {}
player_name = {}
def pid(name):
    if not name:
        return None
    if name not in _PID_CACHE:
        hx = NAME2ID.get(name)
        _PID_CACHE[name] = int(hx, 16) if hx else (10000 + (abs(hash(name)) % 60000))
    player_name[_PID_CACHE[name]] = name
    return _PID_CACHE[name]


# ---------------------------------------------------------------- driver
def main():
    NAME2ID.update(load_people())
    print("people register:", len(NAME2ID))
    matches = []
    for zname in ["bpl.zip", "t20s_male_json.zip", "odis_male_json.zip", "tests_male_json.zip"]:
        zp = SRC / zname
        if not zp.exists():
            continue
        z = zipfile.ZipFile(zp)
        files = [n for n in z.namelist() if n.endswith(".json")]
        print(f"{zname}: {len(files)} files")
        for f in files:
            try:
                raw = json.loads(z.read(f))
            except Exception:
                continue
            mid = f.replace(".json", "")
            try:
                m = parse_match(raw, mid)
            except Exception as e:
                continue
            if m:
                matches.append(m)

    # sort newest first, keep a rich but bounded working set
    matches.sort(key=lambda m: m["starting_at"], reverse=True)
    print("parsed:", len(matches))
    keep = matches[:240]
    # ball-by-ball goes to separate files, loaded on demand by the match page
    deliv_dir = Path("/root/cricket/app/public/deliveries")
    deliv_dir.mkdir(parents=True, exist_ok=True)
    for m in keep:
        balls = m.pop("balls", [])
        (deliv_dir / f"{m['id']}.json").write_text(json.dumps(balls, separators=(",", ":")))
    (OUT / "fixtures.json").write_text(json.dumps(keep, separators=(",", ":")))
    # compact results ledger for ratings
    results = [{"d": m["starting_at"][:10], "t": m["type"],
                "h": m["localteam"]["name"], "a": m["visitorteam"]["name"],
                "w": (m["note"] or "")} for m in matches]
    (OUT / "_results.json").write_text(json.dumps(results, separators=(",", ":")))
    print("results:", len(results))

    # venue tally across the whole archive
    vcount = collections.Counter()
    vcity = {}
    for m in matches:
        v = m.get("venue") or {}
        nm = v.get("name") or ""
        if not nm or nm == "Venue TBC":
            continue
        vcount[nm] += 1
        vcity.setdefault(nm, v.get("city") or "")
    vrows = [{"id": abs(hash(nm)) % 100000, "name": nm, "city": vcity.get(nm, ""),
              "matches": n, "capacity": None, "floodlight": None, "image_path": None,
              "latitude": None, "longitude": None, "country": None}
             for nm, n in vcount.most_common()]
    (OUT / "_venues_raw.json").write_text(json.dumps(vrows, separators=(",", ":")))
    print("venues (all):", len(vrows))
    print("wrote fixtures.json", (OUT / "fixtures.json").stat().st_size // 1024, "KB")

    # ---- player aggregate career from every parsed match
    agg = {}
    for m in matches:
        for row in m["batting"]:
            if not row.get("player_id"): continue
            p = agg.setdefault(row["player_id"], {"name": row.get("player_name") or player_name.get(row["player_id"]) or "Unknown",
                                                  "bat": collections.Counter(), "bowl": collections.Counter(),
                                                  "teams": collections.Counter(), "fmt": {},
                                                  "apps": collections.defaultdict(set)})
            p["apps"][m["type"]].add(m["id"])
            fb = p["fmt"].setdefault(m["type"], {"bat": collections.Counter(), "bowl": collections.Counter()})
            fb["bat"]["runs"] += row["score"]; fb["bat"]["balls"] += row["ball"]
            fb["bat"]["inns"] += 1; fb["bat"]["fours"] += row["four_x"]; fb["bat"]["sixes"] += row["six_x"]
            fb["bat"]["hs"] = max(fb["bat"]["hs"], row["score"])
            if not row["out"]: fb["bat"]["notout"] += 1
            if row["score"] >= 100: fb["bat"]["hundreds"] += 1
            elif row["score"] >= 50: fb["bat"]["fifties"] += 1
            p["bat"]["runs"] += row["score"]; p["bat"]["balls"] += row["ball"]
            p["bat"]["inns"] += 1; p["bat"]["fours"] += row["four_x"]; p["bat"]["sixes"] += row["six_x"]
            p["bat"]["hs"] = max(p["bat"]["hs"], row["score"])
            if not row["out"]: p["bat"]["notout"] += 1
            if row["score"] >= 100: p["bat"]["hundreds"] += 1
            elif row["score"] >= 50: p["bat"]["fifties"] += 1
        for row in m["bowling"]:
            if not row.get("player_id"): continue
            p = agg.setdefault(row["player_id"], {"name": row.get("player_name") or "Unknown",
                                                  "bat": collections.Counter(), "bowl": collections.Counter(),
                                                  "teams": collections.Counter(), "fmt": {},
                                                  "apps": collections.defaultdict(set)})
            p["apps"][m["type"]].add(m["id"])
            fbw = p["fmt"].setdefault(m["type"], {"bat": collections.Counter(), "bowl": collections.Counter()})
            fbw["bowl"]["runs"] += row["runs"]; fbw["bowl"]["wickets"] += row["wickets"]
            fbw["bowl"]["balls"] += int(row["overs"] * 6)
            p["bowl"]["runs"] += row["runs"]; p["bowl"]["wickets"] += row["wickets"]
            p["bowl"]["balls"] += int(row["overs"] * 6)
            p["bowl"]["best_w"] = max(p["bowl"]["best_w"], row["wickets"])

    all_teams = [{"id": tid, "name": nm,
                  "code": (FULL_MEMBER.get(nm, (None,))[0] or TEAM_CODE.get(nm)
                           or "".join(w[0] for w in nm.split()[:3]).upper()[:3] or nm[:3].upper()),
                  "national_team": nm in FULL_MEMBER, "image_path": None}
                 for tid, nm in TEAM_NAME.items() if nm]
    all_teams.sort(key=lambda x: (not x["national_team"], x["name"]))
    (OUT / "teams.json").write_text(json.dumps(all_teams, separators=(",", ":")))
    for pid_, a in agg.items():
        tc = PLAYER_TEAM.get(int(pid_)) or collections.Counter()
        a["teams"] = dict(tc)
    print("teams:", len(all_teams))
    print("players aggregated:", len(agg))
    for a in agg.values():
        a["fmt"] = {k: {"bat": dict(v["bat"]), "bowl": dict(v["bowl"])} for k, v in a["fmt"].items()}
        a["apps"] = {k: len(v) for k, v in a["apps"].items()}
    (OUT / "_player_agg.json").write_text(json.dumps(agg, separators=(",", ":")))


if __name__ == "__main__":
    main()
