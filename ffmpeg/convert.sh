#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./lib.sh
file=$(expand "${INPUT:-out/waveform.mp4}")
[ -f "$file" ] || { echo "no such file: $file (run the demo action first)"; exit 1; }
mkdir -p out
name=$(basename "$file"); name=${name%.*}
if "$FFPROBE" -v error -select_streams V -show_entries stream=codec_type -of csv=p=0 "$file" | grep -q video; then
  out=out/$name-720p.mp4
  "$FFMPEG" -nostdin -v error -stats -y -i "$file" -vf "scale=-2:'min(720,ih)',format=yuv420p" \
    -c:v h264_videotoolbox -b:v 2500k -c:a aac -b:a 128k -movflags +faststart "$out" || exit 1
else
  out=out/$name-converted.m4a
  "$FFMPEG" -nostdin -v error -stats -y -i "$file" -vn -c:a aac -b:a 160k "$out" || exit 1
fi
ls -lh "$out"
"$FFPROBE" -v error -show_entries format=duration:stream=codec_type,codec_name,width,height -of compact "$out"
