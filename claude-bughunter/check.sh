#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./offline.sh
n=0
for l in workspace/.claude/skills/*; do [ -f "$l/SKILL.md" ] || { echo "broken skill link: $l" >&2; exit 1; }; n=$((n+1)); done
[ "$n" -ge 80 ] || { echo "only $n skills linked" >&2; exit 1; }
command -v claude >/dev/null || { echo "claude CLI not on PATH" >&2; exit 1; }
offline python3 -B Claude-BugHunter/scripts/cbh.py --help >/dev/null || { echo "cbh does not run in the offline sandbox" >&2; exit 1; }
echo "$n skills linked, claude on PATH, cbh runs offline."
