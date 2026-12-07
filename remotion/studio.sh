#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export NODE_OPTIONS="--require \"$PWD/loopback.cjs\""
cd app || exit 1
exec node_modules/.bin/remotion studio src/index.ts --port=8710 --ipv4 --no-open
