#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./lib.sh
[ -d workspace/.git ] || git init -q workspace
ensure_worker
cd workspace || exit 1
claude
