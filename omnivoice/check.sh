#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./lib.sh
"$PY" -c '
import torch, omnivoice
from huggingface_hub import snapshot_download
snapshot_download("k2-fsa/OmniVoice")
assert torch.backends.mps.is_available(), "MPS not available"
print("omnivoice imports, torch", torch.__version__, "with MPS, model weights cached")
'
