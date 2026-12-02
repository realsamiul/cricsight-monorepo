#!/usr/bin/env bash
# Rebuild the whole data layer + production bundle, in the one correct order.
set -euo pipefail
cd "$(dirname "$0")"

echo "▶ 1/6  Cricsheet → fixtures / players aggregate"
python3 etl.py

echo "▶ 2/6  players.json"
python3 build_players.py

echo "▶ 3/6  display names + team codes"
python3 build_names.py

echo "▶ 4/6  ratings + standings"
python3 build_derived.py

echo "▶ 5/6  venues + weather"
python3 build_venues.py

echo "▶ 5b/6  media feed (Dailymotion + Unsplash)"
python3 build_media.py

echo "▶ 6/6  production bundle"
cd /root/cricket/app
NITRO_PRESET=node-server npx vite build
du -sh .output
