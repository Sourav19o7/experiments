#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./lib.sh
asr=
# without the cached ASR model the UI still works if you type the reference transcript yourself
"$PY" -c 'from huggingface_hub import snapshot_download as d; d("openai/whisper-large-v3-turbo")' >/dev/null 2>&1 || asr=--no-asr
exec "$PY" -m omnivoice.cli.demo --ip 127.0.0.1 --port 8730 $asr
