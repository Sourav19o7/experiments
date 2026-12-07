#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/youtube-agent-skill/skills"
f=${INPUT:-samples/collected.json}
[ -f "$f" ] || { echo "No such file: $f" >&2; exit 2; }
[ "$f" = samples/collected.json ] && echo "(made-up sample data)"
python3 "$S/yt-viral/swipe.py" "$f" --min 2.0
