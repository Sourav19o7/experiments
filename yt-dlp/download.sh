#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
url=${INPUT:-https://www.youtube.com/watch?v=aqz-KE-bpKQ}
mkdir -p out
case ${1:-clip} in
  clip)  set -- -S 'res:480,vcodec:h264,acodec:aac' --download-sections '*0-20' -o 'out/%(title).60s [%(id)s] first 20s.%(ext)s' ;;
  full)  set -- -S 'res:480,vcodec:h264,acodec:aac' -o 'out/%(title).60s [%(id)s].%(ext)s' ;;
  audio) set -- -x --audio-format mp3 -o 'out/%(title).60s [%(id)s].%(ext)s' ;;
esac
list=$(mktemp) || exit 1
./ytdlp.sh "$@" --print-to-file after_move:filepath "$list" --print 'license: %(license|not stated)s' --no-simulate -- "$url" || { rm -f "$list"; exit 1; }
while IFS= read -r f; do
  ls -lh "$f"
  ffprobe -v error -show_entries format=duration:stream=codec_type,codec_name,width,height -of compact "$f"
done < "$list"
[ -s "$list" ]; ok=$?
rm -f "$list"
exit $ok
