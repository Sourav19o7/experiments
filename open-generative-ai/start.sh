#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./common.sh
cd "$APP" || exit 1
[ -f .next/BUILD_ID ] || { echo "not built: run Install / rebuild"; exit 1; }
exec node_modules/.bin/next start -H 127.0.0.1 -p 8760
