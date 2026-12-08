#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
v=$(./skills.sh --version) || { echo "skills CLI missing: run npm install --ignore-scripts here" >&2; exit 1; }
[ -f workspace/.claude/skills/find-skills/SKILL.md ] || { echo "find-skills skill link is broken" >&2; exit 1; }
echo "skills CLI $v installed locally and the find-skills skill is linked; telemetry disabled."
