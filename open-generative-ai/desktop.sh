#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./common.sh
export OPEN_GENERATIVE_AI_LOCAL_AI_DIR="$PWD/local-ai/desktop"
data="$PWD/local-ai/electron-data"
cd "$APP" || exit 1
[ -f node_modules/electron/path.txt ] && [ -f dist/index.html ] || { echo "not built: run Install / rebuild"; exit 1; }
exec "node_modules/electron/dist/$(cat node_modules/electron/path.txt)" . --user-data-dir="$data"
