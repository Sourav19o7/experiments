#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
n=0
for l in workspace/.claude/skills/*; do [ -f "$l/SKILL.md" ] || { echo "broken skill link: $l" >&2; exit 1; }; n=$((n+1)); done
[ "$n" -eq 7 ] || { echo "expected 7 skills, found $n" >&2; exit 1; }
command -v claude >/dev/null || { echo "claude CLI not on PATH" >&2; exit 1; }
curl -s -m 5 http://127.0.0.1:11434/api/tags | grep -q '"qwen3.5:4b"' || { echo "7 skills linked, but Ollama with qwen3.5:4b is not answering" >&2; exit 1; }
echo "7 skills linked, claude on PATH, Ollama has qwen3.5:4b."
