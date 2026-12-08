#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
src=${INPUT:-sequence}
[ -f "$src" ] || src=diagram-design/skills/diagram-design/assets/example-$src.html
[ -f "$src" ] || { echo "Give an HTML diagram path or an example name such as architecture, flowchart, sankey, timeline." >&2; exit 1; }
[ -x .venv/bin/python ] || { echo "No .venv; see NOTES.md" >&2; exit 1; }
mkdir -p out
png=out/$(basename "$src" .html).png
.venv/bin/python -B diagram-design/skills/diagram-design/scripts/export_png.py "$src" "$png" || exit 1
echo "Wrote $PWD/$png"
