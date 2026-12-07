#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/day-trader-skill"
SYMS=${INPUT:-TSLA,NVDA,AAPL,AMD,AMZN,META,MSFT,GOOGL,NFLX,PLTR}
case $SYMS in *[!A-Za-z.,]*|'') echo "Give comma-separated tickers" >&2; exit 2;; esac
mkdir -p out
python3 "$S/trader-scanner/scan.py" daily --symbols "$SYMS" --out out/watchlist.json; [ $? -le 1 ]
