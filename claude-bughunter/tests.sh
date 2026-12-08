#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./offline.sh
cd Claude-BugHunter || exit 1
fail=0
for d in engine tests; do
  echo "== $d"
  offline env PYTHONPATH=.:engine python3 -m unittest discover -s "$d" 2>&1 | tail -n 25 > ../out/tests-$d.log
  cat ../out/tests-$d.log
  grep -q '^OK' ../out/tests-$d.log || fail=1
done
echo "== scope engine self-test"
offline python3 engine/scope.py --selftest | tail -n 3 || fail=1
exit $fail
