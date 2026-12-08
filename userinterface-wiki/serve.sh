#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
[ -x .venv/bin/python ] || { echo "No .venv; see NOTES.md" >&2; exit 1; }
exec .venv/bin/python -B wiki.py serve
