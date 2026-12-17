#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
[ -x bin/uc-whatsapp ] || { echo "not installed: run ./install.sh"; exit 1; }
bin/uc-whatsapp --version && echo "binary runs (does not check the WhatsApp link)"
