#!/bin/sh
cd "$(dirname "$0")/out/kavacham-ab" || { echo "No Kavacham run yet."; exit 1; }
cat comparison.md
for v in A B C D; do echo; echo "---- Version $v pitch ----"; cat $v/founder/pitch.md; done
echo; echo "================ EXISTING SUBSCRIBERS (renewal) ================"
cat "$(dirname "$0")/kavacham-subs/comparison.md" 2>/dev/null || cat ../kavacham-subs/comparison.md
