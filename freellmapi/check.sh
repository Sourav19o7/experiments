#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./common.sh
[ -f freellmapi/server/dist/index.js ] && [ -f freellmapi/client/dist/index.html ] || { echo "not built: run Install / rebuild"; exit 1; }
(cd freellmapi/server && node -e "const D=require('better-sqlite3'); new D(':memory:').close()") || { echo "local Node 24 or better-sqlite3 is broken: run Install / rebuild"; exit 1; }
echo "server and UI are built, Node $(node -v) loads the database driver"
if curl -sf -m 5 http://127.0.0.1:11434/api/tags | grep -q 'qwen3.5:4b'; then
  echo "Ollama has qwen3.5:4b for the local chat demo"
else
  echo "Ollama with qwen3.5:4b is not reachable on :11434"
  exit 1
fi
