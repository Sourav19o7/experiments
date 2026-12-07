#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
[ -f workspace/.claude/skills/skill-distill/SKILL.md ] || { echo "skill link broken" >&2; exit 1; }
for c in python3 tmux git; do command -v "$c" >/dev/null || { echo "$c missing" >&2; exit 1; }; done
[ -f student/node_modules/@earendil-works/pi-coding-agent/dist/bundle/cli.js ] || { echo "student harness not installed" >&2; exit 1; }
curl -sf -m 5 http://127.0.0.1:11434/api/tags | grep -q 'qwen3.5-4b-64k' || { echo "Ollama model qwen3.5-4b-64k not reachable" >&2; exit 1; }
echo "Skill linked, pi student installed, Ollama has qwen3.5-4b-64k."
