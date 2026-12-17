#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
[ -f workspace/.claude/skills/playwright-skill/SKILL.md ] || { echo "broken skill link" >&2; exit 1; }
[ -d playwright-skill/skills/playwright-skill/node_modules/playwright ] || { echo "run tests first: npm packages missing" >&2; exit 1; }
command -v claude >/dev/null || { echo "claude CLI not on PATH" >&2; exit 1; }
echo "Skill linked, playwright package installed, claude on PATH."
