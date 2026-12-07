#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/youtube-agent-skill/skills"
python3 "$S/yt-script/hookscore.py" --hook "${INPUT:-I let a script edit my videos for a week and it cut 40 percent}"
