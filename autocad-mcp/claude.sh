#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
cfg="$PWD/mcp.json"
cd workspace || exit 1
exec claude --mcp-config "$cfg"
