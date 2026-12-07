#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export npm_config_cache="${npm_config_cache:-$HOME/.npm}"
mkdir -p .home
. ./lib.sh
(cd app && npm ci --ignore-scripts --no-audit --no-fund) || exit 1
cp app/node_modules/gsap/dist/gsap.min.js video/gsap.min.js || exit 1
"$HF" browser ensure
