#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
here=$PWD
concept=${INPUT:-a fox made of two triangles}
mkdir -p out
cd out || exit 1
# curl is replaced and the network is denied, so nothing can reach the paid API.
sandbox-exec -p '(version 1)(allow default)(deny network*)' \
  env PATH="$here/shim:$PATH" MUAPI_KEY=dry-run DRYRUN_LOG="$here/out/last-request.txt" \
  bash "$here/Generative-Media-Skills/library/visual/logo-creator/scripts/create-logo.sh" --concept "$concept" --brand "Example" >/dev/null || exit 1
echo "Dry run of the upstream logo-creator script. Nothing was sent and no image was made."
echo "This is the request it would send to the paid MuAPI service:"
echo
cat last-request.txt
