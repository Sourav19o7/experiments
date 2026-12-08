#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
cd workspace || exit 1
echo "Ask: review <path to your UI code> with the userinterface-wiki skill."
exec claude
