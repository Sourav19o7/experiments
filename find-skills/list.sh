#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
repo=${INPUT:-vercel-labs/agent-skills}
case $repo in -*) echo "type owner/repo, not a flag" >&2; exit 1 ;; esac
mkdir -p out
./skills.sh add "$repo" --list </dev/null > out/list.raw 2>&1
code=$?
LC_ALL=C sed "s/$(printf '\033')\[[0-9;?]*[a-zA-Z]//g" out/list.raw | sed -n '/Available Skills/,$p' > out/list.txt
if [ -s out/list.txt ]; then cat out/list.txt; echo; echo "Listing only, nothing was installed."; else cat out/list.raw; fi
exit $code
