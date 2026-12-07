#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./common.sh
mkdir -p bin home out
if [ ! -x "$CLI" ]; then
  tmp=$(mktemp -d)
  curl -fL --no-progress-meter -o "$tmp/cli.zip" https://github.com/storytold/craft-anything/releases/download/v0.6.1/craft-anything-cli-0.6.1-macos-universal.zip &&
    echo "ddbae05f52a5526e149f656b0b44cf73a60ad9ec0a33d718f330bf231b988c2f  $tmp/cli.zip" | shasum -a 256 -c - &&
    ditto -x -k "$tmp/cli.zip" "$tmp/x" &&
    cp "$tmp/x/craft-anything-cli-0.6.1-macos-universal/craft-anything-cli" "$CLI" || exit 1
  rm -rf "$tmp"
fi
"$CLI" ai list | grep -q '"Ollama"' ||
  "$CLI" ai add --kind openai_compatible --base-url http://127.0.0.1:11434/v1 --model qwen3.5-4b-64k Ollama || exit 1
"$CLI" --version
