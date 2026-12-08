#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
cd workspace || exit 1
PATH="$PWD/bin:$PATH"
export PATH
exec claude
