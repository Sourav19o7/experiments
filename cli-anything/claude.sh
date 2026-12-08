#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
PATH="$PWD/.venv/bin:$PATH"
export PATH CLI_HUB_NO_ANALYTICS=1
cd workspace || exit 1
exec claude
