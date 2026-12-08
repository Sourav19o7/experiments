#!/bin/sh
exp=$(cd "$(dirname "$0")" && pwd)
unset GITHUB_TOKEN GH_TOKEN
cd "$exp/workspace" || exit 1
HOME="$exp/home" DISABLE_TELEMETRY=1 DO_NOT_TRACK=1 NO_COLOR=1 exec "$exp/node_modules/.bin/skills" "$@"
