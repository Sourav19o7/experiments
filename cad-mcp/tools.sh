#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
mkdir -p out
echo "Started with a stand-in for pywin32: the tools list, but nothing can draw on macOS."
exec .venv/bin/python -B probe.py --call
