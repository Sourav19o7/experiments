#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./common.sh
cd "$APP" || exit 1
git submodule update --init --recursive --depth 1 || exit 1
npm install --no-audit --no-fund && npm run build:packages && npm run build && npx vite build || exit 1

# electron's own unzip step silently stops partway on Node 26, leaving no path.txt
E=node_modules/electron
if [ ! -f $E/path.txt ]; then
  node $E/install.js
  if [ ! -f $E/path.txt ]; then
    ver=$(node -p "require('./$E/package.json').version")
    zip=$(find "$HOME/Library/Caches/electron" -name "electron-v$ver-darwin-arm64.zip" | head -1)
    sum=$(node -p "require('./$E/checksums.json')['electron-v$ver-darwin-arm64.zip']")
    [ -n "$zip" ] && echo "$sum  $zip" | shasum -a 256 -c - || exit 1
    rm -rf $E/dist && ditto -x -k "$zip" $E/dist && printf 'Electron.app/Contents/MacOS/Electron' >$E/path.txt
  fi
fi
