#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
mkdir -p out
INPUT=${INPUT:-"Made with Remotion on this Mac"} node -e 'require("fs").writeFileSync("out/props.json", JSON.stringify({title: process.env.INPUT}))' || exit 1
cd app || exit 1
node_modules/.bin/remotion render src/index.ts Title ../out/title.mp4 --props=../out/props.json --codec=h264 || exit 1
ffprobe -v error -show_entries format=duration,size:stream=codec_type,codec_name,width,height,nb_frames -of compact ../out/title.mp4
