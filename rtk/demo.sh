#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
exp=$PWD
dir=${INPUT:-$exp/../superpowers/superpowers}
[ -d "$dir" ] || [ -n "$INPUT" ] || dir=$exp/rtk
dir=$(cd "$dir" 2>/dev/null && pwd) || { echo "not a folder: $INPUT" >&2; exit 1; }
mkdir -p out
rows=out/sizes.txt
printf '%-34s %9s %9s %7s\n' "command" "raw bytes" "rtk bytes" "saved" > "$rows"

row() {
  label=$1 raw=$2 small=$3
  a=$(wc -c < "$raw" | tr -d ' ') b=$(wc -c < "$small" | tr -d ' ')
  pct=0; [ "$a" -gt 0 ] && pct=$(( (a - b) * 100 / a ))
  printf '%-34s %9s %9s %6s%%\n' "$label" "$a" "$b" "$pct" >> "$rows"
}

( cd "$dir" || exit 1
  find . -type f -not -path './.git/*' > "$exp/out/find.raw" 2>&1
  "$exp/rtk.sh" find . -type f > "$exp/out/find.rtk" 2>&1
  ls -la . > "$exp/out/ls.raw" 2>&1
  "$exp/rtk.sh" ls -la . > "$exp/out/ls.rtk" 2>&1
  git log -1 > "$exp/out/log.raw" 2>&1
  "$exp/rtk.sh" git log -1 > "$exp/out/log.rtk" 2>&1 )
row "find . -type f" out/find.raw out/find.rtk
row "ls -la" out/ls.raw out/ls.rtk
row "git log -1" out/log.raw out/log.rtk

: > out/test.rtk
if [ -d ../ponytail/ponytail ]; then
# A private HOME keeps these third-party tests away from the real ~/.claude.
( cd ../ponytail/ponytail || exit 1
  HOME="$exp/home" node --test tests/map.test.js tests/loc.test.js tests/commands.test.js tests/package.test.js > "$exp/out/test.raw" 2>&1
  "$exp/rtk.sh" test node --test tests/map.test.js tests/loc.test.js tests/commands.test.js tests/package.test.js > "$exp/out/test.rtk" 2>&1 )
row "node --test (4 ponytail files)" out/test.raw out/test.rtk
fi

echo "Folder: $dir"
echo
cat "$rows"
echo
echo "--- what an agent would read for the test run ---"
cat out/test.rtk
echo
echo "--- Claude Code hook, given: git status && ls -la ---"
echo '{"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"git status && ls -la"}}' | ./rtk.sh hook claude
echo
echo
./rtk.sh gain | head -8
echo "Full raw and shortened outputs are in $exp/out/"
