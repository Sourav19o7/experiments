#!/bin/sh
exp=$(cd "$(dirname "$0")" && pwd)
HOME="$exp/home" GRAPHIFY_NO_TIPS=1 exec "$exp/.venv/bin/graphify" "$@"
