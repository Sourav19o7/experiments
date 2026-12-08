#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
q=${INPUT:-react performance}
case $q in -*) echo "type search words, not a flag" >&2; exit 1 ;; esac
echo "skills.sh results for: $q (search only, nothing is installed)"
exec ./skills.sh find "$q" </dev/null
