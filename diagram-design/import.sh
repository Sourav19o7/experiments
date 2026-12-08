#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
src=${INPUT:-diagram-design/scripts/fixtures/sample-flowchart.mmd}
case $src in
  *.drawio) script=drawio_extract.py ;;
  *.excalidraw) script=excalidraw_extract.py ;;
  *.puml|*.plantuml) script=plantuml_extract.py ;;
  *) script=mermaid_extract.py ;;
esac
exec python3 -B "diagram-design/skills/diagram-design/scripts/$script" "$src"
