#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
n=0
for l in workspace/.claude/skills/*; do [ -f "$l/SKILL.md" ] || { echo "broken skill link: $l" >&2; exit 1; }; n=$((n+1)); done
[ "$n" -eq 11 ] || { echo "expected 11 skills, found $n" >&2; exit 1; }
command -v claude >/dev/null || { echo "claude CLI not on PATH" >&2; exit 1; }
python3 -B founder-skill/skills/founder-cfo/unit_economics.py founder-skill/skills/founder-cfo/example.json >/dev/null || { echo "CFO tool failed on the example" >&2; exit 1; }
echo "11 skills linked, claude on PATH, CFO tool runs on the example."
