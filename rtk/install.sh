#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
sum=f815ede4d19294150fb4d5cd6be337a2007ac621b8d3f669f5c9dce7996ef134
mkdir -p bin home
d=$(mktemp -d) || exit 1
trap 'rm -rf "$d"' EXIT
curl -fsSL https://github.com/rtk-ai/rtk/releases/download/v1.3.0/rtk-aarch64-apple-darwin.tar.gz -o "$d/rtk.tar.gz" || exit 1
echo "$sum  $d/rtk.tar.gz" | shasum -a 256 -c - || exit 1
tar -xzf "$d/rtk.tar.gz" -C bin rtk || exit 1
./rtk.sh --version
