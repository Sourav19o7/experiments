#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
exec python3 -I scripts/try_apis.py
