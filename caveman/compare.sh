#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
echo "Same question three ways on local qwen3.5:4b (not Claude)."
echo
exec python3 -B ab.py
