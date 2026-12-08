#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
[ -f workspace/.claude/skills/app-store-review/SKILL.md ] || { echo "skill link is broken" >&2; exit 1; }
n=$(ls app-store-review-skill/rules/*.md | wc -l | tr -d ' ')
[ "$n" -eq 5 ] || { echo "expected 5 rule files, found $n" >&2; exit 1; }
command -v claude >/dev/null || { echo "claude CLI not on PATH" >&2; exit 1; }
echo "Skill linked with 5 rule files, claude on PATH."
