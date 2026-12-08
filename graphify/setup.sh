#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
uv venv -q --allow-existing --python 3.12 .venv || exit 1
uv pip install -q --python .venv/bin/python ./graphify || exit 1
mkdir -p home out workspace
( cd workspace && ../graphify.sh install --project >/dev/null ) || exit 1
./graphify.sh --version
