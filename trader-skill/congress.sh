#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/trader-skill"
python3 "$S/trader-pelosi/ptr.py" index --member "${INPUT:-pelosi}" --limit 10; rc=$?
[ $rc -eq 1 ] && echo "No filings found." && exit 0
exit $rc
