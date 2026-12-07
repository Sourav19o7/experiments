#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./lib.sh
mkdir -p out
INPUT=${INPUT:-"Made with HyperFrames on this Mac"} node -e 'require("fs").writeFileSync("out/variables.json", JSON.stringify({title: process.env.INPUT}))' || exit 1
"$HF" render video --output "$PWD/out/title.mp4" --variables-file "$PWD/out/variables.json" --strict-variables || exit 1
ffprobe -v error -show_entries format=duration,size:stream=codec_type,codec_name,width,height,nb_frames -of compact out/title.mp4
