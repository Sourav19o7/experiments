#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./lib.sh
[ -f data/claude-mem.db ] || { echo "no memories yet: run the Record action first" >&2; exit 1; }
ensure_worker
curl -s -m 30 -G "$url/api/search" --data-urlencode "query=${INPUT:-paise}" \
  | python3 -I -c 'import json,sys; print(json.load(sys.stdin)["content"][0]["text"])'
