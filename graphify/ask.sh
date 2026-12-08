#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
g=$PWD/workspace/graphify-out/graph.json
[ -f "$g" ] || { echo "no graph yet: run the Map action first" >&2; exit 1; }
q=${INPUT:-route -> kill_group}
case $q in
  *"->"*)
    a=$(printf '%s' "${q%%->*}" | sed 's/^ *//;s/ *$//') b=$(printf '%s' "${q#*->}" | sed 's/^ *//;s/ *$//')
    exec ./graphify.sh path "$a" "$b" --graph "$g" ;;
  *) exec ./graphify.sh explain "$q" --graph "$g" ;;
esac
