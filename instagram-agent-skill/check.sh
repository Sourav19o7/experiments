#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
n=0
for l in workspace/.claude/skills/*; do [ -f "$l/SKILL.md" ] || { echo "broken skill link: $l" >&2; exit 1; }; n=$((n+1)); done
[ "$n" -eq 13 ] || { echo "expected 13 skills, found $n" >&2; exit 1; }
command -v claude >/dev/null || { echo "claude CLI not on PATH" >&2; exit 1; }
python3 -I instagram-agent-skill/skills/ig-reel/hookscore.py --hook "I lost \$18,000 because of one missing contract." >/dev/null || exit 1
echo "13 skills linked, claude on PATH, hook scorer runs."
