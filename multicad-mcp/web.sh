#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
exec .venv/bin/python -B launch.py --web
