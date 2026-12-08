#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
cd workspace || exit 1
echo "Start with /founder-board <your idea>. Files are written to workspace/founder/."
exec claude
