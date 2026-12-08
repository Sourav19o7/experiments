#!/bin/sh
exp=$(cd "$(dirname "$0")" && pwd)
# git would lose the user's identity and aliases once HOME is redirected.
[ -f "$HOME/.gitconfig" ] && export GIT_CONFIG_GLOBAL="$HOME/.gitconfig"
HOME="$exp/home" RTK_TELEMETRY_DISABLED=1 exec "$exp/bin/rtk" "$@"
