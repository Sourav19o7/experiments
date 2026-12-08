#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
cd workspace || exit 1
echo "Ask: use the app-store-review skill on <path to your app>."
exec claude
