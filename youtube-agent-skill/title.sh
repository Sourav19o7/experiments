#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/youtube-agent-skill/skills"
in=${INPUT:-"I let a script edit 7 videos | IT CUT 40%"}
title=${in%%|*}; thumb=
case $in in *'|'*) thumb=${in#*|};; esac
title=$(printf '%s' "$title" | sed 's/^ *//; s/ *$//')
thumb=$(printf '%s' "$thumb" | sed 's/^ *//; s/ *$//')
python3 "$S/yt-package/title.py" --title "$title" ${thumb:+--thumb "$thumb"}
