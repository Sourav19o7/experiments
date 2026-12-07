#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
command -v ffmpeg >/dev/null || { echo "ffmpeg not on PATH"; exit 1; }
# -P: otherwise the clone folder ./whisper shadows the installed package
.venv/bin/python -P -c 'import torch, whisper; print("whisper", whisper.__version__, "torch", torch.__version__, "import ok")' || exit 1
[ -s models/base.pt ] || { echo "base model missing: run the demo action once"; exit 1; }
echo "models/base.pt present, ffmpeg found"
