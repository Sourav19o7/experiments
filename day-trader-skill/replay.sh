#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/day-trader-skill"
MAXLOSS=${INPUT:-50}
case $MAXLOSS in *[!0-9]*|'') echo "Max loss must be a whole number of dollars" >&2; exit 2;; esac
rm -rf out/replay; mkdir -p out/replay/trader && cd out/replay || exit 1
sed "s/\"max_loss_per_trade_usd\": 50/\"max_loss_per_trade_usd\": $MAXLOSS/" "$S/trader-budget/config.example.json" > trader/config.json
TSLA="$S/tests/fixtures/trader-entry/TSLA-2026-10-19-5m.json"
HIST="$S/tests/fixtures/trader-timemachine/TSLA-60d5m.json.gz"
NOW="2026-10-19 10:15"
echo "Recorded TSLA bars from 2026-10-19 (bundled test data), \$$MAXLOSS max loss. Offline."
echo
echo "== trader-entry =="
python3 "$S/trader-entry/entry.py" check TSLA --offline "$TSLA" --now "$NOW" --write || exit 1
echo
echo "== trader-exit =="
python3 "$S/trader-exit/exit.py" plan --stop or-mid --target 1R --offline "$TSLA" --now "$NOW" --write || exit 1
echo
echo "== trader-timemachine: 10,000 replays =="
python3 "$S/trader-timemachine/timemachine.py" run --offline "$HIST" --now "$NOW" --seed 19 --write || exit 1
echo
python3 "$S/trader-timemachine/timemachine.py" chart --offline "$HIST" --now "$NOW" --seed 19 || exit 1
echo
echo "== trader-budget =="
python3 "$S/trader-budget/size.py" --now "$NOW" --write || exit 1
echo
echo "== trader-risk =="
python3 "$S/trader-risk/check.py" --now "$NOW"; [ $? -le 1 ] || exit 1
echo
echo "== trader-broker (renders the ticket only, never talks to a broker) =="
python3 "$S/trader-broker/ticket.py" show --now "$NOW"
echo
echo "Files: $PWD/trader/"
