#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
n=$(ls awesome-design-md/design-md/*/DESIGN.md 2>/dev/null | wc -l | tr -d ' ')
[ "$n" -ge 100 ] || { echo "only $n DESIGN.md files found" >&2; exit 1; }
INPUT=stripe python3 -B designs.py search | grep -q '^stripe$' || { echo "search did not find stripe" >&2; exit 1; }
echo "$n DESIGN.md files present, search works."
