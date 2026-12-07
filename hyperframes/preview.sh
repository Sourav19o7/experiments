#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./lib.sh
HYPERFRAMES_PREVIEW_HOST=127.0.0.1 exec "$HF" preview video --port 8715 --foreground --no-open
