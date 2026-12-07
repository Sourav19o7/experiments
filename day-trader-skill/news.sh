#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/day-trader-skill"
set -f; set -- ${INPUT:-TSLA}; set +f
mkdir -p out
python3 "$S/trader-news/news.py" --tickers "$@" --hours 24 --no-sec --dry-run --state out/news-state.json; [ $? -le 1 ]
