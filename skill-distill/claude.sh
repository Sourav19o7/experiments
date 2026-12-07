#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
cd workspace || exit 1
echo "Try: /skill-distill  (the student on this Mac is pi with ollama/qwen3.5-4b-64k, see ../student)"
export PATH="$PWD/../student/bin:$PATH" PYTHONDONTWRITEBYTECODE=1
exec claude
