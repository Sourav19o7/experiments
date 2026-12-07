#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
target="${INPUT:-/usr/bin/yes}"
case "$target" in /*) ;; *) target="$PWD/$target" ;; esac
. ./common.sh
[ -e "$target" ] || { echo "no such file: $target"; exit 1; }
curl -sf -m 5 http://127.0.0.1:11434/api/tags >/dev/null || { echo "Ollama is not running on :11434"; exit 1; }
exec "$CLI" --deep --format text chat --backend Ollama --target "$target" \
  "Call the core_target_triage tool on the open target, then answer in two or three sentences: what is this program and which libraries does it link?"
