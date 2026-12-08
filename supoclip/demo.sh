#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./common.sh
. ./sample.sh
mkdir -p out
curl -sf -m 5 http://127.0.0.1:11434/api/tags >/dev/null || { echo "Ollama is not running on :11434"; exit 1; }
video="$INPUT"
if [ -z "$video" ]; then
  [ -f out/sample.mp4 ] || make_sample || exit 1
  video=out/sample.mp4
fi
[ -f "$video" ] || { echo "no such video: $video"; exit 1; }
cp "$video" out/input.mp4 || exit 1
was_running=$(dc ps -q --status running backend 2>/dev/null)
cleanup() {
  rm -f out/input.mp4
  [ -n "$was_running" ] || dc stop postgres redis >/dev/null 2>&1
}
trap cleanup EXIT
trap 'exit 130' INT TERM
dc up -d --no-build --wait postgres redis >/dev/null 2>&1 || { echo "could not start postgres and redis"; exit 1; }
dc run --rm --no-deps -T -v "$PWD/out:/demo" -v "$PWD/clip_demo.py:/app/clip_demo.py:ro" worker .venv/bin/python clip_demo.py
