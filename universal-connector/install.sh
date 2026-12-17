#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
set -e
tag=v2026.12.09-1401
file=uc-whatsapp-aarch64-apple-darwin.tar.gz
sha=9f565483b41e30c9945418d6dc9843e93d22c4ff9ee01b8477fe1c442f75c731
mkdir -p out bin
curl -fsSL -o "out/$file" "https://github.com/abdus/universal-connector/releases/download/$tag/$file"
echo "$sha  out/$file" | shasum -a 256 -c -
tar xzf "out/$file" -C bin uc-whatsapp
bin/uc-whatsapp --version
