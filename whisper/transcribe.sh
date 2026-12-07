#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
file=${INPUT:-out/sample.wav}
[ "$file" = out/sample.wav ] && [ ! -f "$file" ] && ./sample.sh
./run-whisper.sh "$file" "${1:-transcribe}" || exit 1
echo "txt, srt, vtt, tsv and json written to $PWD/out/"
