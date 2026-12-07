#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./common.sh
[ -x "$ENGINE/sd-cli" ] && [ -f "$MODEL" ] || { echo "run 'Download local image engine and model' first"; exit 1; }
mkdir -p out
img="$PWD/out/image-$(date +%Y%m%d-%H%M%S).png"
DYLD_LIBRARY_PATH="$ENGINE" "$ENGINE/sd-cli" -m "$MODEL" -p "${INPUT:-a watercolour painting of a lighthouse at dawn}" -o "$img" \
  --steps 20 -H 512 -W 512 --cfg-scale 7.5 --sampling-method euler_a --seed -1 >out/generate.log 2>&1 ||
  { tail -30 out/generate.log; exit 1; }
[ -s "$img" ] || { tail -30 out/generate.log; exit 1; }
echo "saved $img"
