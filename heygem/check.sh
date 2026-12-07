#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
if out=$(./preflight.sh); then
  echo "GPU prerequisites present, but the stack has not been installed or tested"
else
  echo "blocked: no NVIDIA GPU or Docker nvidia runtime; Duix-Avatar's containers require both"
fi
exit 1
