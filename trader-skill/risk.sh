#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/trader-skill"
set -f; set -- ${INPUT:-AAPL 1500}; set +f
SYM=$1; USD=$2
case $SYM in *[!A-Za-z.]*|'') echo "Give: TICKER DOLLARS, e.g. AAPL 1500" >&2; exit 2;; esac
case $USD in *[!0-9]*|'') echo "Give: TICKER DOLLARS, e.g. AAPL 1500" >&2; exit 2;; esac
rm -rf out/risk; mkdir -p out/risk/trader && cd out/risk || exit 1
cp "$S/trader-budget/config.example.json" trader/config.json
printf '{"orders":[{"symbol":"%s","side":"buy","notional":"%s","type":"market","time_in_force":"day"}]}\n' \
  "$(echo "$SYM" | tr a-z A-Z)" "$USD" > trader/orders.json
echo "Limits: \$5,000 paper account, 25% per stock, \$2,000 per order, 10% cash buffer."
python3 "$S/trader-risk/check.py"; [ $? -le 1 ]
