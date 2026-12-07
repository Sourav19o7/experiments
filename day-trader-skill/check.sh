#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/day-trader-skill"
n=0
for l in workspace/.claude/skills/*; do [ -f "$l/SKILL.md" ] || { echo "broken skill link: $l" >&2; exit 1; }; n=$((n+1)); done
[ "$n" -eq 11 ] || { echo "expected 11 skills, found $n" >&2; exit 1; }
command -v claude >/dev/null || { echo "claude CLI not on PATH" >&2; exit 1; }
out=$(python3 "$S/trader-timemachine/timemachine.py" run --symbol TSLA --date 2026-10-19 --entry 364.18 --stop 358.32 --target 370.04 --entry-time "10:15 AM" --replays 200 --seed 1 --offline "$S/tests/fixtures/trader-timemachine/TSLA-60d5m.json.gz" --now "2026-10-19 10:15" 2>&1) || { echo "$out" >&2; exit 1; }
echo "11 skills linked, claude on PATH, Time Machine replays offline."
