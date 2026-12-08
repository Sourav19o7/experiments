#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./offline.sh
offline python3 -B Claude-BugHunter/eval/fp_app.py 8790
