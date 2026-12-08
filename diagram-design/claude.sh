#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
cd workspace || exit 1
echo "Ask for a diagram in plain words. The HTML file lands in workspace/."
exec claude
