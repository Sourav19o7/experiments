#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
exec claude --strict-mcp-config --mcp-config mcp.json
