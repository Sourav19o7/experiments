#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
[ -x .node24/node_modules/node/bin/node ] || npm install --prefix .node24 node@24 --no-audit --no-fund || exit 1
. ./common.sh
cd freellmapi || exit 1
npm ci --no-audit --no-fund && npm run build
