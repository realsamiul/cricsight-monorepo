#!/usr/bin/env python3
"""
Build self-hosted cricket reels.

Dailymotion turned out to be unusable: its HLS URLs are origin-locked (403 to
any other referer) *and* expire in ~19 hours, and its embed player is
geoblocked from datacenter IPs. Linking to it would give us a feed of dead
players.

So we self-host. Footage comes from Wikimedia Commons (freely licensed, direct
downloads, no key), is transcoded to a vertical-friendly MP4 with ffmpeg, and
served from our own origin. That makes autoplay reliable and keeps the cards
playing forever rather than until a token expires.

Emits:  public/reels/<id>.mp4   and   public/reels/_manifest.json
"""
import json
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path

OUT = Path("/root/cricket/app/public/reels")
WORK = Path("/root/cricket/work/reels_src")
OUT.mkdir(parents=True, exist_ok=True)
WORK.mkdir(parents=True, exist_ok=True)

API = "https://commons.wikimedia.org/w/api.php"

# Searches tuned toward actionable cricket: batting, bowling, catching.
QUERIES = [
    "cricket batsman",
    "cricket bowler",
    "cricket match england",
    "cricket club match",
    "cricket fielding",
    "cricket village",
    "cricket six",
    "cricket wicket",
    "cricket innings",
    "cricket county",
]


def api(params):
    url = API + "?" + urllib.parse.urlencode({**params, "format": "json"})
    req = urllib.request.Request(url, headers={"User-Agent": "CricSight/1.0 (cricket demo)"})
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.load(r)


def find_videos(limit=6):
    """Search Commons for video files, newest/most relevant first."""
    seen, found = set(), []
    for q in QUERIES:
        try:
            d = api({
                "action": "query",
                "generator": "search",
                "gsrsearch": q,
                "gsrnamespace": 6,      # File:
                "gsrlimit": 20,
                "prop": "imageinfo",
                "iiprop": "url|size|mime|extmetadata",
            })
        except Exception as e:
            print(f"  search '{q}' failed: {e}")
            continue

        for p in (d.get("query") or {}).get("pages", {}).values():
            ii = (p.get("imageinfo") or [{}])[0]
            mime = ii.get("mime", "")
            if not mime.startswith("video"):
                continue
            url = ii.get("url", "")
            size = ii.get("size", 0)
            if not url or size < 400_000 or size > 120_000_000:
                continue
            title_l = p["title"].lower()
            # "field cricket" is an insect; "cricket bat" is a bat
            if any(bad in title_l for bad in
                   ("gryllus", "feldgrille", "insect", "field cricket",
                    "cricket bat", "audio", "cricket frog")):
                continue
            if url in seen:
                continue
            seen.add(url)

            meta = ii.get("extmetadata") or {}
            lic = (meta.get("LicenseShortName") or {}).get("value", "unknown")
            artist = (meta.get("Artist") or {}).get("value", "")
            # strip any html from the artist field
            import re
            artist = re.sub(r"<[^>]+>", "", artist).strip()

            found.append({
                "title": p["title"].replace("File:", ""),
                "url": url,
                "size": size,
                "licence": lic,
                "artist": artist,
                "page": f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(p['title'])}",
            })
        if len(found) >= limit * 3:
            break
    return found


def download(url, dest):
    if dest.exists() and dest.stat().st_size > 400_000:
        return  # already have it
    import time
    req = urllib.request.Request(url, headers={
        "User-Agent": "CricSightDemo/1.0 (https://github.com/realsamiul/cricsight; contact realsamiul) python-urllib",
    })
    with urllib.request.urlopen(req, timeout=180) as r, open(dest, "wb") as f:
        while True:
            chunk = r.read(1 << 20)
            if not chunk:
                break
            f.write(chunk)


def transcode(src, dest, seconds=8):
    """Portrait-ish MP4, muted-ready, sized for a phone card."""
    cmd = [
        "ffmpeg", "-y", "-loglevel", "error",
        "-i", str(src),
        "-t", str(seconds),
        # crop to 4:5 then scale down; keeps file small and framing tight
        "-vf", "crop=ih*4/5:ih,scale=720:900:flags=lanczos",
        "-an",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "28",
        "-movflags", "+faststart",
        "-pix_fmt", "yuv420p",
        str(dest),
    ]
    subprocess.run(cmd, check=True)


def main():
    want = int(sys.argv[1]) if len(sys.argv) > 1 else 8
    print("searching Wikimedia Commons")
    candidates = find_videos()
    print(f"  candidates: {len(candidates)}")

    manifest = []
    for c in candidates:
        if len(manifest) >= want:
            break
        import hashlib
        base_slug = "".join(ch if ch.isalnum() else "-" for ch in c["title"])[:42].strip("-").lower()
        slug = f"{base_slug}-{hashlib.sha1(c['url'].encode()).hexdigest()[:6]}"
        raw = WORK / f"{slug}.webm"
        mp4 = OUT / f"{slug}.mp4"

        if mp4.exists() and mp4.stat().st_size > 50_000:
            ok = True
        else:
            ok = False
            try:
                print(f"  fetching {c['title'][:56]} ({c['size']/1e6:.0f}MB)")
                download(c["url"], raw)
                transcode(raw, mp4)
                import time; time.sleep(3)
                ok = mp4.exists() and mp4.stat().st_size > 50_000
                # keep the source in WORK so a rerun never re-downloads it
            except Exception as e:
                print(f"    failed: {str(e)[:110]}")

        if not ok:
            continue

        manifest.append({
            "id": slug,
            "file": f"/reels/{slug}.mp4",
            "title": c["title"][:90],
            "licence": c["licence"],
            "artist": c["artist"] or "Wikimedia Commons",
            "page": c["page"],
            "kb": round(mp4.stat().st_size / 1024),
        })
        print(f"    ok {slug}.mp4 {mp4.stat().st_size//1024}KB  [{c['licence']}]")

    (OUT / "_manifest.json").write_text(json.dumps(manifest, indent=1))
    print(f"\nwrote {len(manifest)} clips -> {OUT}")


if __name__ == "__main__":
    main()
