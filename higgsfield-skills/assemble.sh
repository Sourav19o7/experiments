#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/skills/higgsfield-faceless-video/scripts"
LINE1=${INPUT:-"This video was put together entirely on your Mac, with the assembly script that ships in the skill pack."}
LINE2="The pictures are test patterns, and the voice is built into macOS."
rm -rf out/demo; mkdir -p out/demo && cd out/demo || exit 1
echo "Local demo of higgsfield-faceless-video assembly. No Higgsfield account, no credits."
fit() {
  say -o "$1.aiff" -- "$2" && ffmpeg -v error -y -i "$1.aiff" -ar 24000 -ac 1 "$1.wav" && rm "$1.aiff" || return 1
  end=$(bash "$S/check_voice.sh" "$1.wav" 10 | sed -n 's/^Speech ends at \([0-9.]*\)s.*/\1/p')
  awk -v e="$end" 'BEGIN{t=int(e+0.25); if(t<e+0.25)t++; if(t<4)t=4; if(e<=0||t>10)exit 1; print t}'
}
T1=$(fit voice01 "$LINE1") && T2=$(fit voice02 "$LINE2") || { echo "The narration must be one line that takes about 3 to 9 seconds to say." >&2; exit 1; }
first=01; second=02
if [ "$T2" -gt "$T1" ]; then first=02; second=01; t=$T1; T1=$T2; T2=$t; fi
ffmpeg -v error -y -f lavfi -i "testsrc2=size=640x360:rate=24:duration=$T1" -c:v libx264 -pix_fmt yuv420p clip$first.mp4 || exit 1
ffmpeg -v error -y -f lavfi -i "smptebars=size=640x360:rate=24:duration=$T1" -c:v libx264 -pix_fmt yuv420p clip$second.mp4 || exit 1
bash "$S/assemble_blocks.sh" --out final.mp4 --clip-seconds "$T1" --last-seconds "$T2" clip$first.mp4 voice$first.wav clip$second.mp4 voice$second.wav || exit 1
echo
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,width,height -of compact final.mp4
echo "Video: $PWD/final.mp4"
