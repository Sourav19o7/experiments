#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./env.sh
mkdir -p out
f=$exp/out/flow.drawio
rm -f "$f"
cli-anything-drawio project new -o "$f" || exit 1
steps=${INPUT:-Idea, Draft, Review, Ship}
n=0 prev=
IFS=,
set -f
for step in $steps; do
  label=$(printf '%s' "$step" | sed 's/^ *//;s/ *$//')
  [ -n "$label" ] || continue
  cli-anything-drawio --project "$f" shape add rounded --label="$label" --x 340 --y $((40 + n * 110)) --id "s$n" >/dev/null || exit 1
  [ -z "$prev" ] || cli-anything-drawio --project "$f" connect add "$prev" "s$n" >/dev/null || exit 1
  prev=s$n
  n=$((n + 1))
done
echo
cli-anything-drawio --project "$f" shape list | grep -E 'Shapes|value:'
cli-anything-drawio --project "$f" connect list | grep Connectors
echo
echo "Saved $f ($(wc -c < "$f" | tr -d ' ') bytes). Open it at app.diagrams.net or in the draw.io app."
