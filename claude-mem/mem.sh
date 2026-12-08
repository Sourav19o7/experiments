#!/bin/sh
# Runs claude-mem with a private HOME, data and config dirs, and a scrubbed environment so it cannot see real sessions or logins.
exp=$(cd "$(dirname "$0")" && pwd)
cd "$exp" || exit 1
exec env -i \
  HOME="$exp/home" \
  CLAUDE_CONFIG_DIR="$exp/home/.claude" \
  CLAUDE_MEM_DATA_DIR="$exp/data" \
  CLAUDE_PLUGIN_ROOT="$exp/runtime/plugin" \
  CLAUDE_MEM_TELEMETRY=0 DO_NOT_TRACK=1 CLAUDE_MEM_SKIP_SHELL_RC=1 \
  PATH="$exp/shims:$exp/node_modules/@oven/bun-darwin-aarch64/bin:/usr/bin:/bin:/usr/sbin:/sbin" \
  LANG=en_US.UTF-8 \
  bun "$exp/runtime/plugin/scripts/${MEM_SCRIPT:-worker-service.cjs}" "$@"
