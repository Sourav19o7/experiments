export PATH="$PWD/.node24/node_modules/node/bin:$PATH"
export HOST=127.0.0.1
export PORT="${FREELLMAPI_PORT:-8740}"
export FREEAPI_DB_PATH="$PWD/data/freeapi.db"
export FREEAPI_ENV_PATH="$PWD/.env"
unset NODE_ENV
