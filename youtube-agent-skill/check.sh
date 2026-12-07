#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/youtube-agent-skill/skills"
n=0
for l in workspace/.claude/skills/*; do [ -f "$l/SKILL.md" ] || { echo "broken skill link: $l" >&2; exit 1; }; n=$((n+1)); done
[ "$n" -eq 11 ] || { echo "expected 11 skills, found $n" >&2; exit 1; }
command -v claude >/dev/null || { echo "claude CLI not on PATH" >&2; exit 1; }
out=$(python3 "$S/yt-script/hookscore.py" --hook "I tested it for 7 days" 2>&1) || { echo "$out" >&2; exit 1; }
echo "11 skills linked, claude on PATH, hook scorer runs."
