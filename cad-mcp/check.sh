#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
[ -x .venv/bin/python ] || { echo ".venv missing" >&2; exit 1; }
out=$(PYTHONPATH="$PWD/winstub:$PWD/CAD-MCP/src" .venv/bin/python -B -c 'from importlib.util import find_spec; import mcp, pydantic, win32com.client, pythoncom; assert find_spec("server")' 2>&1) || { echo "$out" >&2; exit 1; }
echo "venv and pywin32 stand-in import. Drawing is not possible on macOS and is not checked."
