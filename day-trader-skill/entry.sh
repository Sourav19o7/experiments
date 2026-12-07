#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/day-trader-skill"
SYM=${INPUT:-TSLA}
case $SYM in *[!A-Za-z.]*|'') echo "Give one ticker, e.g. TSLA" >&2; exit 2;; esac
echo "== Opening-range breakout status, live Yahoo bars (last session if the market is closed) =="
python3 "$S/trader-entry/entry.py" check "$SYM"; [ $? -le 1 ]
