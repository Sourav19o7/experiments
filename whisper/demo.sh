#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
if [ -n "$INPUT" ]; then ./sample.sh "$INPUT"; else ./sample.sh; fi || exit 1
./run-whisper.sh out/sample.wav || exit 1
echo "--- out/sample.srt"
cat out/sample.srt
