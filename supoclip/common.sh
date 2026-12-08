[ -n "$DOCKER_HOST" ] || DOCKER_HOST="$(docker context inspect --format '{{.Endpoints.docker.Host}}')"
export DOCKER_HOST
# Local config dir: holds the buildx plugin, which this machine does not have globally.
export DOCKER_CONFIG="$PWD/.docker"
SERVICES="postgres redis backend worker frontend"
dc() {
  docker-compose -p supoclip-exp --project-directory "$PWD/supoclip" --env-file compose.env --env-file secrets.env \
    -f supoclip/docker-compose.yml -f compose.override.yml "$@"
}
if [ -n "$GOOGLE_API_KEY" ] && [ -z "$LLM" ]; then export LLM=google-gla:gemini-3-flash-preview; fi
