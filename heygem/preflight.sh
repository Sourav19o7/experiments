#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
ok=0
echo "GPU requirements in Duix-Avatar/deploy/docker-compose-lite.yml (the smallest stack):"
grep -nE 'image:|runtime: nvidia|capabilities: \[gpu\]|d:/' Duix-Avatar/deploy/docker-compose-lite.yml
echo
if command -v nvidia-smi >/dev/null 2>&1 && nvidia-smi -L >/dev/null 2>&1; then
  echo "NVIDIA GPU: found"
else
  echo "NVIDIA GPU: none on this machine ($(uname -s) $(uname -m))"
  ok=1
fi
if docker info --format '{{json .Runtimes}}' 2>/dev/null | grep -q '"nvidia"'; then
  echo "Docker nvidia runtime: present"
else
  echo "Docker nvidia runtime: missing"
  ok=1
fi
[ $ok -eq 0 ] || echo "Result: cannot run here. Needs Windows or Ubuntu 22.04 with an NVIDIA card."
exit $ok
