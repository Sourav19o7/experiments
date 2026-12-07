#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/trader-skill"
BUDGET=${INPUT:-5000}
case $BUDGET in *[!0-9]*|'') echo "Budget must be a whole number of dollars, got: $BUDGET" >&2; exit 2;; esac
rm -rf out/demo; mkdir -p out/demo/trader && cd out/demo || exit 1
sed "s/\"budget\": 5000/\"budget\": $BUDGET/" "$S/trader-budget/config.example.json" > trader/config.json
cp "$S/trader-budget/targets.example.json" trader/targets.json
echo "== trader-budget: Berkshire top 5 (bundled Q2 2026 13F example), \$$BUDGET =="
python3 "$S/trader-budget/size.py" --write || exit 1
echo
echo "== trader-risk: every proposed order against the limits =="
python3 "$S/trader-risk/check.py"; [ $? -le 1 ] || exit 1
echo
echo "== trader-broker: tickets (renders only, never talks to a broker) =="
python3 "$S/trader-broker/ticket.py" show
echo
echo "Files: $PWD/trader/"
