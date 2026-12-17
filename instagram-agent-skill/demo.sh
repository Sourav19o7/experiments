#!/bin/sh
cd "$(dirname "$0")" || exit 1
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/instagram-agent-skill/skills"
x="samples"
echo "### Hook ranking"; python3 -I "$S/ig-reel/hookscore.py" "$x/hooks.txt" || exit 1
echo; echo "### Beat sheet"; python3 -I "$S/ig-reel/beats.py" "$x/script.txt" --target 30 || exit 1
echo; echo "### Caption lint"; python3 -I "$S/ig-caption/caption.py" "$x/caption.txt" --keywords "client contracts,freelance pricing"
echo; echo "### Humanizer"; python3 -I "$S/ig-human/humanize.py" "$x/draft.txt" --report -o out/draft.clean.txt
python3 -I "$S/ig-human/detect.py" "$x/draft.txt" out/draft.clean.txt
echo; echo "### Swipe file"; python3 -I "$S/ig-viral/swipe.py" "$x/reels.tsv" --out out/swipe.md
