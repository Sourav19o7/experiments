#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./common.sh
trap 'dc stop -t 15 >/dev/null 2>&1' EXIT
trap 'exit 130' INT TERM
dc up --no-build $SERVICES &
wait $!
