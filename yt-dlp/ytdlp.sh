#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
# --js-runtimes node: YouTube needs a JS runtime and yt-dlp only enables deno by default
exec .venv/bin/yt-dlp --ignore-config --no-playlist --cache-dir .cache --js-runtimes node --no-progress "$@"
