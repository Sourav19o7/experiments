#!/bin/sh
cd "$(dirname "$0")/app" || exit 1
. ../../dashboard/env.sh
npm ci --ignore-scripts --no-audit --no-fund || exit 1
node_modules/.bin/remotion browser ensure
