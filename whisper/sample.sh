#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
mkdir -p out
text=${1:-"This is a local speech to text test. The quick brown fox jumps over the lazy dog. Whisper is running on this Mac, and nothing leaves the machine."}
say -v Samantha -o out/sample.aiff "$text" || say -o out/sample.aiff "$text" || exit 1
ffmpeg -nostdin -loglevel error -y -i out/sample.aiff -ar 16000 -ac 1 out/sample.wav || exit 1
rm out/sample.aiff
echo "sample audio: $PWD/out/sample.wav"
