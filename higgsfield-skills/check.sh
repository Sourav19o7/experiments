#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/skills/higgsfield-faceless-video/scripts"
n=0
for l in workspace/.claude/skills/*; do [ -f "$l/SKILL.md" ] || { echo "broken skill link: $l" >&2; exit 1; }; n=$((n+1)); done
[ "$n" -eq 9 ] || { echo "expected 9 skills, found $n" >&2; exit 1; }
for t in claude ffmpeg ffprobe say; do command -v "$t" >/dev/null || { echo "$t not on PATH" >&2; exit 1; }; done
[ -x cli/node_modules/@higgsfield/cli/vendor/hf ] || { echo "higgsfield CLI missing: cd cli && npm install" >&2; exit 1; }
echo "9 skills linked; claude, ffmpeg and the higgsfield CLI present. Account sign-in is not checked."
