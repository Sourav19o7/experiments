#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
v=$(.venv/bin/yt-dlp --ignore-config --version) || exit 1
for t in ffmpeg ffprobe node; do command -v "$t" >/dev/null || { echo "$t not on PATH"; exit 1; }; done
.venv/bin/python -c 'import yt_dlp_ejs' || exit 1
echo "yt-dlp $v runs from the venv; ffmpeg, ffprobe, node and yt-dlp-ejs present"
