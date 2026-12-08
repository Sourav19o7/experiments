#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
mkdir -p out
echo "claude-mem viewer on http://127.0.0.1:8782"
exec ./mem.sh --daemon
