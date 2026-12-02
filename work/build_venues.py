#!/usr/bin/env python3
"""Build venues.json from the archive + Open-Meteo geocoding (free, no key)."""
import json, time, urllib.parse, urllib.request, collections
from pathlib import Path

OUT = Path("/root/cricket/app/src/data")
raw = json.load(open(OUT / "_venues_raw.json"))
venues = {v["name"]: v for v in raw}

print("venues found:", len(venues))


def geocode(q):
    url = "https://geocoding-api.open-meteo.com/v1/search?" + urllib.parse.urlencode(
        {"name": q, "count": 1, "language": "en", "format": "json"}
    )
    try:
        with urllib.request.urlopen(url, timeout=15) as r:
            d = json.load(r)
        res = (d.get("results") or [])
        if not res:
            return None
        x = res[0]
        return x.get("latitude"), x.get("longitude"), x.get("country")
    except Exception:
        return None


# only geocode the busiest venues — keeps runtime low and the page useful
top = sorted(venues.values(), key=lambda v: -v["matches"])[:90]
for i, v in enumerate(top):
    q = v["city"] or v["name"]
    got = geocode(q)
    if not got and v["city"]:
        got = geocode(v["name"])
    if got:
        v["latitude"], v["longitude"], v["country"] = got
    if i % 10 == 0:
        print(f"  geocoded {i}/{len(top)}…")
    time.sleep(0.12)  # be polite

ok = sum(1 for v in venues.values() if v["latitude"])
print("with coordinates:", ok, "/", len(venues))

rows = sorted(venues.values(), key=lambda v: (-v["matches"], v["name"]))
(OUT / "venues.json").write_text(json.dumps(rows, separators=(",", ":")))
print("wrote venues.json", len(rows))

# weather for the busiest venue (used as the "conditions" demo)
if rows and rows[0]["latitude"]:
    v = rows[0]
    url = ("https://api.open-meteo.com/v1/forecast?"
           + urllib.parse.urlencode({
               "latitude": v["latitude"], "longitude": v["longitude"],
               "current": "temperature_2m,weather_code,precipitation,wind_speed_10m",
               "daily": "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
               "forecast_days": 5, "timezone": "auto",
           }))
    with urllib.request.urlopen(url, timeout=20) as r:
        w = json.load(r)
    (OUT / "weather-demo.json").write_text(json.dumps(
        {"venue": v["name"], "city": v["city"], "data": w}, separators=(",", ":")))
    print("weather demo for", v["name"], "->", w["current"])
