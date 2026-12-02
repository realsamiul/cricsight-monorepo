#!/usr/bin/env python3
"""
Build the media feed for /reels from real sources.

  Dailymotion  — cricket video clips (public search, no key required)
  Unsplash     — cricket photography, credited as the licence requires
  local archive— stat cards computed from the Cricsheet data we already hold

Emits app/src/data/feed.json.
"""
import json
import os
import re
import urllib.parse
import urllib.request
from pathlib import Path

OUT = Path("/root/cricket/app/src/data")
UNSPLASH = os.environ.get("UNSPLASH_ACCESS_KEY", "")


def get(url, headers=None, timeout=30):
    req = urllib.request.Request(url, headers=headers or {})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.load(r)


# ---------------------------------------------------------------- Dailymotion
def fetch_selfhosted_clips():
    """Clips we transcode and serve ourselves (see build_reels.py).

    Dailymotion was abandoned: origin-locked HLS, ~19h URL expiry, and a
    geoblocked embed player. Self-hosting means autoplay always works.
    """
    manifest_path = Path("/root/cricket/app/public/reels/_manifest.json")
    if not manifest_path.exists():
        print("  no reel manifest; run build_reels.py first")
        return []
    clips = json.loads(manifest_path.read_text())
    out = []
    for i, c in enumerate(clips):
        out.append({
            "id": f"reel-{c['id']}",
            "kind": "media",
            "type": "clip",
            "title": c["title"].replace(".webm", "").replace(".mp4", "")[:110],
            "source": c.get("artist") or "Wikimedia Commons",
            "url": c.get("page") or "https://commons.wikimedia.org/",
            "videoUrl": c["file"],
            "duration": None,
            "publishedAt": "Reel",
            "credit": f"{c.get('artist') or 'Wikimedia Commons'} · {c.get('licence','CC')}",
        })
    print(f"  self-hosted clips: {len(out)}")
    return out


def fetch_clips():
    """Public video search. The api_key param is rejected by the API, so we
    simply don't send one — the key is only for authenticated endpoints."""
    queries = [
        "cricket highlights",
        "cricket sixes",
        "cricket bowling",
        "cricket match",
    ]
    seen, out = set(), []
    for q in queries:
        url = "https://api.dailymotion.com/videos?" + urllib.parse.urlencode({
            "search": q,
            "limit": 12,
            "sort": "relevance",
            "fields": "id,title,thumbnail_480_url,duration,url,owner.screenname,created_time",
        })
        try:
            data = get(url)
        except Exception as e:
            print(f"  dailymotion '{q}' failed: {e}")
            continue

        for v in data.get("list", []):
            vid = v.get("id")
            if not vid or vid in seen:
                continue
            seen.add(vid)
            secs = int(v.get("duration") or 0)
            video_url = None
            try:
                meta = get(f"https://www.dailymotion.com/player/metadata/video/{vid}")
                quals = meta.get("qualities") or {}
                for qname in ("auto", "720", "480", "380"):
                    entries = quals.get(qname) or []
                    hls = next((e["url"] for e in entries
                                if e.get("type") == "application/x-mpegURL"), None)
                    if hls:
                        video_url = hls
                        break
            except Exception:
                pass

            out.append({
                "id": f"dm-{vid}",
                "videoUrl": video_url,
                "kind": "media",
                "type": "clip",
                "title": (v.get("title") or "Cricket clip").strip()[:120],
                "source": v.get("owner.screenname") or "Dailymotion",
                "url": v.get("url") or f"https://www.dailymotion.com/video/{vid}",
                "image": v.get("thumbnail_480_url"),
                "duration": f"{secs // 60}:{secs % 60:02d}" if secs else None,
                "publishedAt": "Dailymotion",
                "credit": v.get("owner.screenname") or "Dailymotion",
            })
    print(f"  clips: {len(out)}")
    return out


# ---------------------------------------------------------------- Unsplash
def fetch_photos():
    if not UNSPLASH:
        print("  unsplash: no key, skipping")
        return []
    url = "https://api.unsplash.com/search/photos?" + urllib.parse.urlencode({
        "query": "cricket stadium",
        "per_page": 8,
        "orientation": "landscape",
    })
    try:
        data = get(url, headers={"Authorization": f"Client-ID {UNSPLASH}"})
    except Exception as e:
        print(f"  unsplash failed: {e}")
        return []

    out = []
    for p in data.get("results", []):
        out.append({
            "id": p["id"],
            "thumb": p["urls"]["small"],
            "full": p["urls"]["regular"],
            "alt": p.get("alt_description") or "Cricket",
            "author": p.get("user", {}).get("name") or "Unsplash",
            "authorUrl": p.get("user", {}).get("links", {}).get("html"),
            "link": p.get("links", {}).get("html"),
        })
    print(f"  photos: {len(out)}")
    return out


# ---------------------------------------------------------------- stat cards
def fetch_stats():
    players = json.load(open(OUT / "players.json"))
    fixtures = json.load(open(OUT / "fixtures.json"))

    cards = []

    by_runs = sorted(players, key=lambda p: -p["career"][0]["batting"]["runs_scored"])[:3]
    for p in by_runs:
        b = p["career"][0]["batting"]
        cards.append({
            "id": f"stat-runs-{p['id']}",
            "kind": "media",
            "type": "stat",
            "title": f"{p['fullname']}: {b['runs_scored']:,} runs",
            "body": (
                f"{b['innings']} innings at {b['average']}, strike rate {b['strike_rate']}. "
                f"{b['hundred']} hundreds, {b['fifty']} fifties in the archive."
            ),
            "source": "Cricsheet archive",
            "url": f"/players/{p['id']}",
            "stat": {"value": f"{b['runs_scored']:,}", "label": "career runs (archive)"},
            "publishedAt": "All formats",
        })

    by_wkts = sorted(players, key=lambda p: -p["career"][0]["bowling"]["wickets"])[:2]
    for p in by_wkts:
        w = p["career"][0]["bowling"]
        if w["wickets"] < 50:
            continue
        cards.append({
            "id": f"stat-wkts-{p['id']}",
            "kind": "media",
            "type": "stat",
            "title": f"{p['fullname']}: {w['wickets']} wickets",
            "body": f"Economy {w['econ']} across {w['overs']} overs in the archive.",
            "source": "Cricsheet archive",
            "url": f"/players/{p['id']}",
            "stat": {"value": str(w["wickets"]), "label": "career wickets (archive)"},
            "publishedAt": "All formats",
        })

    # a venue card from the busiest ground
    venues = json.load(open(OUT / "venues.json"))
    if venues:
        v = venues[0]
        cards.append({
            "id": f"stat-venue-{v['id']}",
            "kind": "media",
            "type": "stat",
            "title": v["name"],
            "body": f"{v['matches']} matches in the archive. {v['city']}.",
            "source": "Cricsheet archive",
            "url": f"/venues/{v['id']}",
            "stat": {"value": str(v["matches"]), "label": "matches at this ground"},
            "publishedAt": "Venue",
        })

    print(f"  stat cards: {len(cards)}")
    return cards


def main():
    print("building media feed")
    clips = fetch_selfhosted_clips()
    photos = fetch_photos()
    stats = fetch_stats()

    # photos are used for card backgrounds rather than as standalone posts
    pool = [p["full"] for p in photos] or []
    items = []

    # interleave clips and stat cards so the feed alternates rhythm
    for i in range(max(len(clips), len(stats))):
        if i < len(clips):
            c = dict(clips[i])
            if pool:
                c["image"] = pool[i % len(pool)]
            items.append(c)
        if i < len(stats):
            s = dict(stats[i])
            if pool:
                s.setdefault("image", pool[(i + 3) % len(pool)])
            items.append(s)

    payload = {
        "generatedAt": "2026-12-02",
        "items": items,
        "photos": photos,
    }
    (OUT / "feed.json").write_text(json.dumps(payload, separators=(",", ":")))
    print(f"wrote feed.json: {len(items)} items")


if __name__ == "__main__":
    main()
