#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/trader-skill"
n=0
for l in workspace/.claude/skills/*; do [ -f "$l/SKILL.md" ] || { echo "broken skill link: $l" >&2; exit 1; }; n=$((n+1)); done
[ "$n" -eq 11 ] || { echo "expected 11 skills, found $n" >&2; exit 1; }
command -v claude >/dev/null || { echo "claude CLI not on PATH" >&2; exit 1; }
out=$(python3 "$S/trader-budget/size.py" --weights AAPL=60,KO=40 --config "$S/trader-budget/config.example.json" 2>&1) || { echo "$out" >&2; exit 1; }
echo "11 skills linked, claude on PATH, budget sizer runs."
