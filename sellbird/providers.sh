#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./demo-env.sh
exec .venv/bin/sellbird discover --providers
