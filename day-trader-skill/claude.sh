#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/day-trader-skill"
cd workspace || exit 1
exec claude
