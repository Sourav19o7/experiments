#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./lib.sh
file=$(expand "${INPUT:-out/waveform.mp4}")
[ -f "$file" ] || { echo "no such file: $file (run the demo action first)"; exit 1; }
"$FFPROBE" -hide_banner -i "$file" 2>&1
