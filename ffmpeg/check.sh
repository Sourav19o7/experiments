#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
[ -x build/ffmpeg ] || { echo "local build missing: run the build action"; exit 1; }
build/ffmpeg -version | head -1
build/ffmpeg -nostdin -v error -f lavfi -i sine=duration=0.2 -c:a aac -f null - || exit 1
echo "built from the clone; test encode ok"
