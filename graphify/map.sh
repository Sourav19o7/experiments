#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
dir=$(cd "${INPUT:-../dashboard}" 2>/dev/null && pwd) || { echo "not a folder: $INPUT" >&2; exit 1; }
n=$(find "$dir" \( -name .git -o -name node_modules -o -name .venv -o -name target \) -prune -o -type f -print | head -3001 | wc -l | tr -d ' ')
[ "$n" -le 3000 ] || { echo "more than 3000 files in $dir; pick a smaller folder" >&2; exit 1; }
out=$PWD/workspace
rm -rf "$out/graphify-out"
./graphify.sh extract "$dir" --code-only --out "$out" || exit 1
./graphify.sh cluster-only "$out" --no-label || exit 1
echo
sed -n '/^## Summary/,/^## Graph Freshness/p;/^## God Nodes/,/^## Import Cycles/p' "$out/graphify-out/GRAPH_REPORT.md" | grep -v '^## Graph Freshness\|^## Import Cycles'
echo "Report: $out/graphify-out/GRAPH_REPORT.md"
echo "Interactive graph: $out/graphify-out/graph.html (or start the viewer)"
