#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
. ./env.sh
cli-anything-ollama server status
echo
cli-anything-ollama model list
