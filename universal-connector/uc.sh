#!/bin/sh
# No cd: MCP clients start this from any folder.
root=$(cd "$(dirname "$0")" && pwd) || exit 1
umask 077
export UC_HOME="$root/home"
export UC_WHATSAPP_PORT="${UC_WHATSAPP_PORT:-47831}"
export UC_WHATSAPP_READ_ONLY="${UC_WHATSAPP_READ_ONLY:-1}"
exec "$root/bin/uc-whatsapp" "$@"
