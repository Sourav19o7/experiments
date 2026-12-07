#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
file=$1
task=${2:-transcribe}
case $file in "~/"*) file=$HOME/${file#??} ;; esac
[ -f "$file" ] || { echo "no such file: $file"; exit 1; }
out=${WHISPER_OUT:-out}
mkdir -p "$out" models
exec .venv/bin/whisper "$file" --model "${WHISPER_MODEL:-base}" --model_dir models --task "$task" \
  --output_dir "$out" --output_format all --fp16 False
