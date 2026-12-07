#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/trader-skill"
ADD=${INPUT:-2000}
case $ADD in *[!0-9]*|'') echo "Give a whole number of dollars of new cash" >&2; exit 2;; esac
F="$S/tests/fixtures/trader-rebalance"
mkdir -p out
jq --argjson add "$ADD" '.cash += $add' "$F/portfolio.json" > out/portfolio.json || exit 1
echo "== trader-rebalance: sample portfolio plus \$$ADD new cash, 5-point band =="
python3 "$S/trader-rebalance/rebalance.py" --portfolio out/portfolio.json --prices "$F/prices.json" \
  --targets "$F/targets.json" --config "$F/config.json"; [ $? -le 1 ] || exit 1
echo
echo "== trader-screener: bundled SEC metrics for the same five =="
python3 "$S/trader-screener/screen.py" "$S/trader-analyst/metrics.example.json" \
  --rules "$S/trader-screener/rules.example.json" --prices "$F/prices.json"; [ $? -le 1 ]
