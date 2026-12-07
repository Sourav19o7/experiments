#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./common.sh
fetch() {
  [ -f "$2" ] && echo "$3  $2" | shasum -a 256 -c - >/dev/null 2>&1 && return 0
  curl -fL -C - --no-progress-meter -o "$2.part" "$1" && echo "$3  $2.part" | shasum -a 256 -c - && mv "$2.part" "$2"
}
mkdir -p local-ai/models "$ENGINE"
fetch https://github.com/leejet/stable-diffusion.cpp/releases/download/master-1204-682da3a/sd-master-682da3a-bin-Darwin-macOS-26.7.2-arm64.zip \
  local-ai/engine.zip a027e005cf2991ebe67d9f801cc07b30c078a5340b572b88ad7c19d1fae586da || exit 1
unzip -oq local-ai/engine.zip -d "$ENGINE" || exit 1
fetch https://huggingface.co/second-state/stable-diffusion-v1-5-GGUF/resolve/main/stable-diffusion-v1-5-pruned-emaonly-Q8_0.gguf \
  "$MODEL" d0555243938c62faeefb4ac93f6c7a053ad373a4290c5256bce229aeb193bf94 || exit 1
echo "local image engine and model are ready"
