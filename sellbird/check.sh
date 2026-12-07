#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export SELLBIRD_HOME="$PWD/demo-home" HOME="$PWD/demo-home/os-home" PYTHONDONTWRITEBYTECODE=1 PYTHON_KEYRING_BACKEND=keyring.backends.null.Keyring PATH="$PWD/shim:$PATH"
v=$(.venv/bin/python -c 'import sellbird.dashboard, sellbird; from sellbird.config import load_config; load_config(); print("ok")' 2>&1) || { echo "$v" | tail -5 >&2; exit 1; }
echo "Sellbird imports and the demo config loads. No mail, model or network calls."
