#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
out=$(AUTOCAD_MCP_BACKEND=ezdxf .venv/bin/python -B -c 'import autocad_mcp.server, ezdxf, matplotlib; assert autocad_mcp.server.mcp; print("ezdxf", ezdxf.__version__)' 2>&1) || { echo "$out" >&2; exit 1; }
echo "autocad_mcp imports in .venv ($(printf '%s' "$out" | tail -1)); headless backend only."
