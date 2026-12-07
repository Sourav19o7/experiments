#!/bin/sh
exp=$(cd "$(dirname "$0")/.." && pwd -P)
exec /usr/bin/sandbox-exec -f "$exp/student/sandbox.sb" \
  -D EXP="$exp" -D OUT="$exp/out" -D AGENT="$exp/student/agent" \
  -D STUDENT_HOME="$exp/student/home" -D USER_HOME="${REAL_HOME:-$HOME}" "$@"
