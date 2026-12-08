#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
exp=$PWD
cd "${INPUT:-../dashboard}" 2>/dev/null || { echo "not a folder: $INPUT" >&2; exit 1; }
HOME="$exp/home" exec node "$exp/ponytail/hooks/ponytail-map.js"
