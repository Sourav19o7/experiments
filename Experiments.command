#!/bin/sh
cd "$(dirname "$0")/dashboard" || exit 1
exec python3 server.py --open
