#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
price=${INPUT:-6.50}
case $price in ''|*[!0-9.]*) echo "Price must be a number, for example 5.75" >&2; exit 1;; esac
mkdir -p out
python3 -B founder-skill/skills/founder-cfo/unit_economics.py founder-skill/skills/founder-cfo/example.json --price "$price" --out out/cfo-example.md && cat out/cfo-example.md
