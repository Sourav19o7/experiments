#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./demo-env.sh
sb="$PWD/.venv/bin/sellbird"
"$sb" sending pause
"$sb" import samples/contacts.csv --no-check || exit 1
"$sb" status || exit 1
"$sb" export --all --out "$PWD/out/prospects.csv" || exit 1
echo
cat out/prospects.csv
