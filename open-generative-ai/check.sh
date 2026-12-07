#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./common.sh
[ -f "$APP/.next/BUILD_ID" ] && [ -x "$APP/node_modules/.bin/next" ] || { echo "web UI not built: run Install / rebuild"; exit 1; }
echo "web UI is built"
[ -x "$ENGINE/sd-cli" ] && [ -f "$MODEL" ] && DYLD_LIBRARY_PATH="$ENGINE" "$ENGINE/sd-cli" --help >/dev/null 2>&1 ||
  { echo "local image engine or model missing"; exit 1; }
echo "local image engine runs and the SD 1.5 model is present"
