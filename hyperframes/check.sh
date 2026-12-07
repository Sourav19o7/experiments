#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./lib.sh
[ -x "$HF" ] || { echo "not installed: run setup"; exit 1; }
shell=$(find .home/.cache -type f -name chrome-headless-shell 2>/dev/null | head -1)
[ -n "$shell" ] || { echo "headless browser missing: run setup"; exit 1; }
"$shell" --version >/dev/null || exit 1
command -v ffmpeg >/dev/null || { echo "ffmpeg not on PATH"; exit 1; }
v=$(node -p "require('./app/node_modules/hyperframes/package.json').version") || exit 1
echo "hyperframes $v installed; headless Chrome runs; ffmpeg found"
