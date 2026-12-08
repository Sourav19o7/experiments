#!/bin/sh
cd "$(dirname "$0")/founder-skill" || exit 1
. ../../dashboard/env.sh
PYTHONDONTWRITEBYTECODE=1 exec python3 -m unittest discover -s tests
