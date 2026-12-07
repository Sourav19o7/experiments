#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
target="${INPUT:-/bin/echo}"
case "$target" in /*) ;; *) target="$PWD/$target" ;; esac
. ./common.sh
[ -e "$target" ] || { echo "no such file: $target"; exit 1; }
mkdir -p out
"$CLI" --deep --format md triage "$target" >out/triage.md || { cat out/triage.md; exit 1; }
cat out/triage.md
