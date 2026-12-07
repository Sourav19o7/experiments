#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./lib.sh
mkdir -p out
rm -f out/speech.srt
text=${INPUT:-"This video was assembled on this Mac. macOS spoke the words, Whisper wrote the subtitles, and F F mpeg drew the waveform."}
say -v Samantha -o out/speech.aiff "$text" || say -o out/speech.aiff "$text" || exit 1
echo "1. speech to wav"
"$FFMPEG" -nostdin -v error -y -i out/speech.aiff -af loudnorm -ar 48000 -ac 1 out/speech.wav || exit 1
rm out/speech.aiff

set --
if [ -x ../whisper/.venv/bin/whisper ]; then
  echo "2. subtitles with ../whisper"
  WHISPER_OUT="$PWD/out" ../whisper/run-whisper.sh "$PWD/out/speech.wav" >out/whisper.log 2>&1 \
    || { tail -20 out/whisper.log; exit 1; }
  cat out/speech.txt
  set -- -i out/speech.srt
else
  echo "2. ../whisper is not set up, skipping subtitles"
fi

echo "3. waveform video, picture and m4a"
"$FFMPEG" -nostdin -v error -y -i out/speech.wav "$@" \
  -filter_complex "color=c=0x101828:s=1280x720:r=30[bg];[0:a]showwaves=s=1280x480:mode=cline:rate=30:colors=0x7dd3fc:scale=sqrt:draw=full[w];[bg][w]overlay=0:120:shortest=1,format=yuv420p[v]" \
  -map "[v]" -map 0:a ${1:+-map 1:0 -c:s mov_text -disposition:s:0 default} \
  -c:v h264_videotoolbox -b:v 2M -c:a aac -b:a 128k -shortest out/waveform.mp4 || exit 1
"$FFMPEG" -nostdin -v error -y -i out/speech.wav -filter_complex "showwavespic=s=1280x360:colors=0x2563eb" -frames:v 1 -update 1 out/waveform.png || exit 1
"$FFMPEG" -nostdin -v error -y -i out/speech.wav -c:a aac -b:a 128k out/speech.m4a || exit 1

"$FFPROBE" -v error -show_entries format=duration,size:stream=codec_type,codec_name,width,height -of compact out/waveform.mp4
echo "outputs in $PWD/out: waveform.mp4, waveform.png, speech.wav, speech.m4a, speech.srt"
