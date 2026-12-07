#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
out=$(.venv/bin/python -B -c 'import launch, web.api; from mcp_tools.tools import register_session_tools' 2>&1) || { echo "$out" | tail -5 >&2; exit 1; }
echo "multiCAD modules import with the pywin32 stand-ins. Drawing is not possible on macOS and is not checked."
