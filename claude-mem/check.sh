#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
v=$(node_modules/@oven/bun-darwin-aarch64/bin/bun --version 2>/dev/null) || { echo "bun missing: run ./setup.sh" >&2; exit 1; }
[ -f runtime/plugin/scripts/worker-service.cjs ] && grep -q '"CLAUDE_MEM_PROVIDER": "openai-compatible"' data/settings.json || { echo "runtime or settings missing: run ./setup.sh" >&2; exit 1; }
curl -s -m 5 http://127.0.0.1:11434/api/tags | grep -q 'qwen3.5-4b-64k' || { echo "set up, but Ollama with qwen3.5-4b-64k is not answering" >&2; exit 1; }
echo "bun $v and the runtime copy present, settings point at local Ollama, model available."
