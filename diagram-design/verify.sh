#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
exec python3 -B diagram-design/scripts/check-diagrams.py "${INPUT:-diagram-design/skills/diagram-design/assets/example-architecture*.html}"
