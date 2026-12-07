#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
log="${INPUT:-samples/reference-session.jsonl}"
[ -f "$log" ] || { echo "No such file: $log"; exit 1; }
PYTHONDONTWRITEBYTECODE=1 exec python3 skill-distill/skills/skill-distill/scripts/extract_session.py "$log"
