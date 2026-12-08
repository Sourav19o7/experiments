#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./env.sh
q=${INPUT:-diagram}
case $q in -*) echo "type search words, not a flag" >&2; exit 1 ;; esac
exec cli-hub search "$q"
