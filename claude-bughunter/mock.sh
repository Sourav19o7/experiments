#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./offline.sh
here=$PWD
rm -rf out/mock
mkdir -p out/mock
cd Claude-BugHunter || exit 1
offline env BUGHUNTER_MEMORY_DIR="$here/out/mock/memory" BUGHUNTER_METRICS_DIR="$here/out/mock/metrics" \
  python3 engine/engine.py --scope engine/engagement.example.json --base "$here/out/mock" --mock --hunt || exit 1
report=$here/out/mock/.mock/demo-local/report.md
[ -s "$report" ] && { echo; echo "----- $report"; head -n 40 "$report"; }
