#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
uv venv -q --allow-existing --python 3.12 .venv || exit 1
# Building in the clone would leave build/ and egg-info in it.
d=$(mktemp -d) || exit 1
trap 'rm -rf "$d"' EXIT
cp -R CLI-Anything/drawio/agent-harness "$d/drawio"
cp -R CLI-Anything/ollama/agent-harness "$d/ollama"
cp -R CLI-Anything/cli-hub "$d/cli-hub"
uv pip install -q --python .venv/bin/python "$d/drawio" "$d/ollama" "$d/cli-hub" || exit 1
mkdir -p home out
echo "Installed the drawio and ollama CLIs and cli-hub into .venv"
