#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
# not `uv sync`: upstream's uv.lock is stale, so sync rewrites a tracked file in the clone
if [ ! -x OmniVoice/.venv/bin/python ]; then
  uv venv --python 3.11 OmniVoice/.venv || exit 1
  uv pip install --python OmniVoice/.venv/bin/python torch==2.8.0 torchaudio==2.8.0 -e ./OmniVoice || exit 1
fi
OmniVoice/.venv/bin/python -c 'from huggingface_hub import snapshot_download as d; print(d("k2-fsa/OmniVoice"))'
