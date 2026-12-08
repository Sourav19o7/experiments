#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
[ -f workspace/.claude/skills/napkin/SKILL.md ] || { echo "skill link is broken" >&2; exit 1; }
command -v claude >/dev/null || { echo "claude CLI not on PATH" >&2; exit 1; }
curl -s -m 5 http://127.0.0.1:11434/api/tags | grep -q '"qwen3.5:4b"' || { echo "skill linked, but Ollama with qwen3.5:4b is not answering" >&2; exit 1; }
echo "napkin skill linked, claude on PATH, Ollama has qwen3.5:4b."
