#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
state=$PWD/workspace/state
export BUGHUNTER_MEMORY_DIR="$state/memory" BUGHUNTER_METRICS_DIR="$state/metrics" CBH_CACHE_DIR="$state/cache"
cd workspace || exit 1
echo "Only test systems you own or are authorised in writing to test."
echo "This session is NOT network-sandboxed: Claude can send real requests."
exec claude
