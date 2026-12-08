#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
exec python3 -B catalogue.py recipes
