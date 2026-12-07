#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./demo-env.sh
export PYTHONUNBUFFERED=1
exec .venv/bin/sellbird dashboard --host 127.0.0.1 --port 5555
