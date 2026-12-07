#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/youtube-agent-skill/skills"
f=${INPUT:-samples/transcript.srt}
[ -f "$f" ] || { echo "No such transcript: $f" >&2; exit 2; }
echo "== yt-edit: cut list =="
python3 "$S/yt-edit/deadair.py" "$f" || exit 1
echo "== yt-chapters =="
python3 "$S/yt-chapters/chapters.py" "$f" --target 4
