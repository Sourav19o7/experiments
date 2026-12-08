#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
v=$(./graphify.sh --version) || { echo "graphify not installed: run ./setup.sh" >&2; exit 1; }
[ -f workspace/.claude/skills/graphify/SKILL.md ] || { echo "project skill missing: run ./setup.sh" >&2; exit 1; }
[ -s workspace/graphify-out/graph.json ] || { echo "$v installed, but no graph built yet: run the Map action" >&2; exit 1; }
echo "$v installed, project-local skill present, graph.json built."
