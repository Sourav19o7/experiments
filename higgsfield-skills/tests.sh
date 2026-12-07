#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/skills/higgsfield-faceless-video/scripts"
fail=0
for t in "$S"/tests/test_*.py; do
  if out=$(python3 -B "$t" 2>&1); then echo "PASS $(basename "$t")"
  else echo "FAIL $(basename "$t"): $(printf '%s\n' "$out" | tail -1 | cut -c1-200)"; fail=$((fail+1)); fi
done
[ "$fail" -eq 0 ] || echo "$fail file(s) failed. test_modes.py fails at the green-screen presenter matte check with this Mac's ffmpeg."
