#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./env.sh
PYTHONDONTWRITEBYTECODE=1
export PYTHONDONTWRITEBYTECODE
cli-anything-drawio --help >/dev/null && cli-anything-ollama --help >/dev/null || { echo "harness CLIs missing: run ./setup.sh" >&2; exit 1; }
[ -f workspace/.claude/commands/cli-anything.md ] || { echo "workspace command links are broken" >&2; exit 1; }
echo "drawio and ollama harness CLIs run; /cli-anything command linked in workspace/."
