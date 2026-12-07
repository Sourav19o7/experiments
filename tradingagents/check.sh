#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
./run.sh --version || exit 1
curl -sf -m 5 http://localhost:11434/api/tags | grep -q 'qwen3.5-4b-64k' || { echo "Ollama is not running or the qwen3.5-4b-64k model is missing"; exit 1; }
echo "Build present, Ollama up with qwen3.5-4b-64k"
