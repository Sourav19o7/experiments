#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
cd workspace || exit 1
export DISABLE_TELEMETRY=1 DO_NOT_TRACK=1
exec claude
