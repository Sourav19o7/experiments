#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
echo "viral-hooks skill on the local qwen3.5:4b model (not Claude). Draft quality; the sponsor section is left out."
echo
exec python3 -B local_hooks.py
