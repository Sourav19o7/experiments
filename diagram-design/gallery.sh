#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
exec python3 -B -m http.server 8793 --bind 127.0.0.1 --directory diagram-design/skills/diagram-design/assets
