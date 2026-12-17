#!/bin/sh
cd "$(dirname "$0")/playwright-skill/skills/playwright-skill" || exit 1
. ../../../../dashboard/env.sh
[ -d node_modules ] || npm ci --ignore-scripts || exit 1
exec npm test
