#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./common.sh
curl -sf -m 5 http://127.0.0.1:11434/api/tags >/dev/null || { echo "Ollama is not running on :11434"; exit 1; }
mkdir -p out
if ! curl -sf -m 2 "http://127.0.0.1:$PORT/api/ping" >/dev/null; then
  export FREELLMAPI_PORT=8741 PORT=8741
  ./start.sh >out/demo-server.log 2>&1 &
  server=$!
  trap 'kill $server 2>/dev/null; wait $server 2>/dev/null' EXIT INT TERM
  i=0
  until curl -sf -m 2 "http://127.0.0.1:$PORT/api/ping" >/dev/null; do
    i=$((i + 1))
    [ $i -gt 60 ] && { cat out/demo-server.log; exit 1; }
    sleep 1
  done
fi
node demo.mjs
