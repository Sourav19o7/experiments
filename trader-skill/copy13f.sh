#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export PYTHONDONTWRITEBYTECODE=1
S="$PWD/trader-skill"
if [ -z "$SEC_USER_AGENT" ]; then
  echo "SEC requires every program to identify itself."
  echo "Set SEC_USER_AGENT to your own name and email in $PWD/.env, then run this again:"
  echo '  SEC_USER_AGENT="Your Name you@example.com"'
  exit 2
fi
mkdir -p out
python3 "$S/trader-copycat/edgar13f.py" copy "${INPUT:-1067983}" --top 5 --out out/targets.json && echo "Wrote $PWD/out/targets.json"
