#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
cat workspace/.claude/napkin.md 2>/dev/null || echo "No napkin yet. Run 'Add a lesson' or open Claude with the skill."
