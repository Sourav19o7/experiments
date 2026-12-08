#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
echo "Same task with and without the ponytail skill, on local qwen3.5:4b (not Claude)."
echo
exec python3 -B ab.py
