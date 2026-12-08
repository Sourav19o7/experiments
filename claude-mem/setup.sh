#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
npm install --ignore-scripts --no-audit --no-fund || exit 1
rm -rf ./runtime/plugin
mkdir -p runtime home/.claude data out
cp -R claude-mem/plugin runtime/plugin || exit 1
cat > data/settings.json <<'JSON'
{
  "CLAUDE_MEM_PROVIDER": "openai-compatible",
  "CLAUDE_MEM_OPENAI_COMPAT_PRESET": "ollama",
  "CLAUDE_MEM_OPENAI_COMPAT_MODEL": "qwen3.5-4b-64k",
  "CLAUDE_MEM_WORKER_PORT": "8782",
  "CLAUDE_MEM_WORKER_HOST": "127.0.0.1",
  "CLAUDE_MEM_CHROMA_ENABLED": "false",
  "CLAUDE_MEM_AUTO_UPDATE": "false",
  "CLAUDE_MEM_TRANSCRIPTS_ENABLED": "false",
  "CLAUDE_MEM_WORK_VIEW_AGENT": "off",
  "CLAUDE_MEM_WORK_VIEW_AUTO_REFRESH": "false",
  "CLAUDE_MEM_WELCOME_HINT_ENABLED": "false",
  "CLAUDE_MEM_CONTEXT_SHOW_TERMINAL_OUTPUT": "false"
}
JSON
echo "claude-mem runtime copied; settings written to data/settings.json"
