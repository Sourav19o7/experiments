#!/bin/sh
dir=$(cd "$(dirname "$0")" && pwd)
cd "$dir" || exit 1
. ../dashboard/env.sh
exec env HOME="$dir/home" \
  TRADINGAGENTS_HOME="$dir/home" \
  TRADINGAGENTS_NO_UPDATE_CHECK=1 \
  TRADINGAGENTS_SYNC=off \
  TRADINGAGENTS_BASE_URL=http://localhost:11434/v1 \
  TRADINGAGENTS_MODEL=qwen3.5-4b-64k \
  node "$dir/TradingAgents/dist/cli/main.js" "$@"
