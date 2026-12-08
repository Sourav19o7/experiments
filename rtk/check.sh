#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
v=$(./rtk.sh --version) || { echo "rtk binary missing: run the install action" >&2; exit 1; }
echo '{"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"git status"}}' | ./rtk.sh hook claude | grep -q '"rtk git status"' || { echo "$v runs but the Claude hook did not rewrite git status" >&2; exit 1; }
echo "$v runs; its hook rewrites git status; telemetry disabled."
