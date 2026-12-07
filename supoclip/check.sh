#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./common.sh
docker info >/dev/null 2>&1 || { echo "Docker is not running"; exit 1; }
[ -f secrets.env ] || { echo "not set up: run Build images"; exit 1; }
for image in supoclip-exp-backend supoclip-exp-worker supoclip-exp-frontend; do
  docker image inspect "$image" >/dev/null 2>&1 || { echo "image $image missing: run Build images"; exit 1; }
done
echo "backend, worker and frontend images are built"
curl -sf -m 5 http://127.0.0.1:11434/api/tags | grep -q 'qwen3.5-4b-64k' || { echo "Ollama with qwen3.5-4b-64k is not reachable"; exit 1; }
echo "Ollama has qwen3.5-4b-64k for clip selection"
