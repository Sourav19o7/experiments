#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
out=$(INPUT=weather python3 -I scripts/search.py) || { echo "could not search public-apis/README.md"; exit 1; }
echo "catalogue parses: $(echo "$out" | head -1)"
