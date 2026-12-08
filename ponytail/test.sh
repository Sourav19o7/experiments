#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
exp=$PWD
mkdir -p out home
cd ponytail || exit 1
PATH="$exp/.venv/bin:$PATH" HOME="$exp/home" node --test tests/*.test.js > "$exp/out/tests.log" 2>&1
code=$?
grep -E '^(ℹ (tests|pass|fail)|✖)' "$exp/out/tests.log" | sort -u
grep -m1 'ModuleNotFoundError' "$exp/out/tests.log"
echo "Full log: $exp/out/tests.log"
exit $code
