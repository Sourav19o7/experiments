#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
echo "superpowers $(node -p 'require("./superpowers/package.json").version') at $(git -C superpowers rev-parse --short HEAD)"
echo
for f in superpowers/skills/*/SKILL.md; do
  name=$(basename "$(dirname "$f")")
  desc=$(sed -n 's/^description: *//p' "$f" | head -1 | tr -d '"' | cut -c1-100)
  printf '%-32s %5s lines  %s\n' "$name" "$(wc -l < "$f" | tr -d ' ')" "$desc"
done
echo
echo "SessionStart hook injects this much text into every session:"
CLAUDE_PLUGIN_ROOT="$PWD/superpowers" bash superpowers/hooks/session-start | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).hookSpecificOutput.additionalContext.length+" characters (the using-superpowers skill)"))'
echo
python3 -I - <<'PY'
import json, os
try:
    plugins = json.load(open(os.path.expanduser("~/.claude/plugins/installed_plugins.json")))["plugins"]
    for key, entries in plugins.items():
        if key.startswith("superpowers@"):
            print("Already installed for you:", key, ", ".join(e.get("version", "?") for e in entries), "(this experiment does not touch it)")
except (OSError, ValueError, KeyError):
    pass
PY
