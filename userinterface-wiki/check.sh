#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
n=$(ls userinterface-wiki/skills/rules/*.md 2>/dev/null | grep -vc '/_')
[ "$n" -ge 100 ] || { echo "only $n rules found" >&2; exit 1; }
[ -f workspace/.claude/skills/userinterface-wiki/SKILL.md ] || { echo "skill link is broken" >&2; exit 1; }
.venv/bin/python -B -c 'import markdown' || { echo "preview environment missing" >&2; exit 1; }
echo "$n rules present, skill linked, preview environment ready."
