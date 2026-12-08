#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
n=$(ls superpowers/skills/*/SKILL.md 2>/dev/null | wc -l | tr -d ' ')
[ "$n" -gt 0 ] || { echo "no skills found in the clone" >&2; exit 1; }
CLAUDE_PLUGIN_ROOT="$PWD/superpowers" bash superpowers/hooks/session-start | grep -q additionalContext || { echo "SessionStart hook gave no output" >&2; exit 1; }
[ -d node_modules/ws ] || { echo "test dependency missing: npm install --ignore-scripts here" >&2; exit 1; }
echo "$n skills in the clone, SessionStart hook runs, test dependency present."
