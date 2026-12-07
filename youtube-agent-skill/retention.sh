#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/youtube-agent-skill/skills"
f=${INPUT:-samples/retention.csv}
[ -f "$f" ] || { echo "No such CSV: $f" >&2; exit 2; }
if [ "$f" = samples/retention.csv ]; then
  python3 "$S/yt-retention/retention.py" "$f" --transcript samples/transcript.srt
else
  python3 "$S/yt-retention/retention.py" "$f"
fi
