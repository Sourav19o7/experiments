#!/bin/sh
cd "$(dirname "$0")/app" || exit 1
. ../../dashboard/env.sh
v=$(node -p 'require("remotion/package.json").version') || exit 1
shell=$(find node_modules/.remotion -type f -name chrome-headless-shell 2>/dev/null | head -1)
[ -n "$shell" ] || { echo "headless browser missing: run setup"; exit 1; }
"$shell" --version >/dev/null || exit 1
echo "remotion $v installed; its headless Chrome runs"
