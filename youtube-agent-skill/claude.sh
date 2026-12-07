#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/youtube-agent-skill/skills"
echo "The skills look for ~/.claude/youtube/voice.md. To keep it in this folder, tell Claude: use ./youtube/voice.md"
cd workspace || exit 1
exec claude
