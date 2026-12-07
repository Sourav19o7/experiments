#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./common.sh
[ -x "$CLI" ] || { echo "CLI missing: run Install"; exit 1; }
v=$("$CLI" --version) || exit 1
"$CLI" ai list | grep -q '"Ollama"' || { echo "$v runs, but the Ollama backend is not configured: run Install"; exit 1; }
echo "$v runs and the local Ollama backend is configured"
