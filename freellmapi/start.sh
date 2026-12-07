#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./common.sh
mkdir -p data && chmod 700 data
first=""
[ -f "$FREEAPI_DB_PATH" ] || first=first-boot
json="$(node config.mjs $first)" || exit 1
[ -n "$json" ] && export FREEAPI_CONFIG_JSON="$json"
exec node freellmapi/server/dist/index.js
