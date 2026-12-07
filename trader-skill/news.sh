#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/trader-skill"
set -f; set -- ${INPUT:-AAPL KO}; set +f
mkdir -p out
echo "== Delayed quotes (Yahoo, unofficial) =="
python3 "$S/trader-alerts/alerts.py" quote "$@" || exit 1
echo
echo "== Headlines, last 24 hours (SEC filings skipped) =="
python3 "$S/trader-news/news.py" --tickers "$@" --hours 24 --no-sec --dry-run --state out/news-state.json; [ $? -le 1 ]
