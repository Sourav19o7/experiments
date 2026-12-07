#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
exec .venv/bin/python -B mcp_demo.py --tools
