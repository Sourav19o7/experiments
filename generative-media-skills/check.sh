#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
n=$(jq length Generative-Media-Skills/schema_data.json) || { echo "model catalogue unreadable or jq missing" >&2; exit 1; }
command -v sandbox-exec >/dev/null && [ -x shim/curl ] || { echo "dry-run guard is missing" >&2; exit 1; }
echo "$n models in the catalogue, dry-run guard in place. Real generation needs a paid MuAPI key and is not set up."
