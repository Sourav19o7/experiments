#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
export SELLBIRD_HOME="$PWD/home" PYTHONDONTWRITEBYTECODE=1 PATH="$PWD/.venv/bin:$PATH"
mkdir -p home
cat <<'MSG'
This is the real Sellbird setup, separate from the demo. Files go to ./home.
Note: it thinks through your own Claude Code login, and to show quota it reads
Claude Code's sign-in token from your macOS keychain and sends it to
api.anthropic.com. Passwords you enter may be saved in your keychain.
Press Enter to continue, or Ctrl+C to stop.
MSG
read -r _ || exit 1
exec sellbird setup
