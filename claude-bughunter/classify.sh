#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./offline.sh
offline python3 -B Claude-BugHunter/scripts/cbh.py classify "${INPUT:-http://127.0.0.1:8790/oauth/authorize?redirect_uri=x}"
