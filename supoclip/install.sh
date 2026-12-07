#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./common.sh
docker info >/dev/null 2>&1 || { echo "Docker is not running"; exit 1; }
if [ ! -x .docker/cli-plugins/docker-buildx ]; then
  mkdir -p .docker/cli-plugins
  curl -fsSL -o .docker/cli-plugins/docker-buildx.tmp https://github.com/docker/buildx/releases/download/v0.39.1/buildx-v0.39.1.darwin-arm64 || exit 1
  echo "7a7f10602f0826d36b046e8db012b4cbfaa4ba56f9d2a5d374fe5bb7ae864fc4  .docker/cli-plugins/docker-buildx.tmp" | shasum -a 256 -c - || exit 1
  chmod +x .docker/cli-plugins/docker-buildx.tmp && mv .docker/cli-plugins/docker-buildx.tmp .docker/cli-plugins/docker-buildx
fi
if [ ! -f secrets.env ]; then
  umask 077
  for n in BACKEND_AUTH_SECRET BETTER_AUTH_SECRET APP_SETTINGS_ENCRYPTION_KEY; do
    echo "$n=$(openssl rand -hex 32)"
  done >secrets.env
fi
dc pull postgres redis && dc build backend && dc build worker && dc build frontend
