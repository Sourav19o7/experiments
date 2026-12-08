#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
exp=$PWD
rm -rf out/tree out/home
mkdir -p out/home
# Tests write fixtures and git state, so they run on a throwaway copy with a throwaway HOME.
cp -R superpowers out/tree
export HOME="$exp/out/home" GIT_AUTHOR_NAME=test GIT_AUTHOR_EMAIL=test@example.invalid GIT_COMMITTER_NAME=test GIT_COMMITTER_EMAIL=test@example.invalid
unset BRAINSTORM_OPEN
# The zip timestamp test only passes in UTC (upstream packaging uses local time).
export TZ=UTC
log=$exp/out/tests.log
: > "$log"
pass=0 fail=0 failed=
run() {
  label=$1; shift
  echo "=== $label" >> "$log"
  if perl -e 'alarm 120; exec @ARGV' "$@" >> "$log" 2>&1 </dev/null; then pass=$((pass+1)); echo "pass  $label"
  else fail=$((fail+1)); failed="$failed $label"; echo "FAIL  $label"; fi
}
cd out/tree || exit 1
# Left out: codex-plugin-sync (its script pushes and opens pull requests) and everything that calls a model.
for t in tests/antigravity/test-*.sh tests/codex/test-*.sh tests/devin/*.sh tests/kimi/test-*.sh \
         tests/skill-size/*.sh tests/skill-layout/*.sh tests/diagnosing-superpowers/*.sh tests/writing-skills/*.sh \
         tests/version-bump/*.sh tests/sdd-helper-paths/*.sh tests/shell-lint/*.sh tests/systematic-debugging/*.sh \
         tests/hooks/test-session-start.sh tests/claude-code/test-executing-plans-scripts.sh \
         tests/claude-code/test-sdd-workspace.sh tests/claude-code/test-worktree-path-policy.sh; do
  case $t in
    */test-render-graphs.sh) command -v dot >/dev/null || { echo "skip  ${t#tests/} (needs graphviz)"; continue; } ;;
    */test-bump-version.sh) command -v yq >/dev/null || { echo "skip  ${t#tests/} (needs yq)"; continue; } ;;
  esac
  run "${t#tests/}" bash "$t"
done
for t in tests/opencode/test-bootstrap-caching.sh tests/opencode/test-hook-registration.sh tests/opencode/test-session-bootstrap.sh tests/opencode/test-skill-registration.sh; do run "${t#tests/}" bash "$t"; done
for t in tests/pi/*.mjs; do run "${t#tests/}" node --test "$t"; done
cd tests/brainstorm-server || exit 1
for t in *.test.js; do run "brainstorm-server/$t" node "$t"; done
echo
echo "$pass test files passed, $fail failed. Log: $log"
rm -rf "$exp/out/tree" "$exp/out/home"
[ "$fail" -eq 0 ]
