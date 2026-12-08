#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
[ -f workspace/graphify-out/graph.html ] || { echo "no graph yet: run the Map action first" >&2; exit 1; }
echo "Serving http://127.0.0.1:8780/graph.html"
exec .venv/bin/python -I -m http.server 8780 --bind 127.0.0.1 --directory "$PWD/workspace/graphify-out"
