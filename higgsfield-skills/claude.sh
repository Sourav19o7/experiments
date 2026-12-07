#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/skills/higgsfield-faceless-video/scripts"
PATH="$PWD/cli/node_modules/.bin:$PATH"; export PATH
echo "Generating anything needs your own Higgsfield account and credits. To sign in, run: $PWD/cli/node_modules/.bin/higgsfield auth login"
cd workspace || exit 1
exec claude
