# universal-connector

Upstream: https://github.com/abdus/universal-connector

Clone: `universal-connector/` (9bb9db9, 2026-12-14)

## What it is

One local MCP server per app that has none. Only WhatsApp exists so far. It links as a WhatsApp Web device (via whatsapp-rust), copies chats to local SQLite, and exposes read, search, send and call tools. `gateway/` is a multi-user hosted version with Google sign-in; not needed for one person.

## How to run

- `./install.sh`: pinned v2026.12.09-1401 arm64 binary (19 MB) into `bin/`, SHA-256 checked. Built by CI from the cloned commit.
- `./smoke.sh`: lists tools in both modes, unlinked, in a temporary home.
- `./uc.sh login`: link by QR code. Leave it running until it prints `Done`; history is sent only once.
- `./claude.sh`: Claude with only this MCP server (`mcp.json`), read-only.
- `./uc.sh status | stop | logout`.

`uc.sh` keeps state in `home/` (git-ignored), uses port 47831 and defaults to read-only. For sending, run `./uc.sh stop` and then start with `UC_WHATSAPP_READ_ONLY=0`: the daemon reads the setting only when it starts.

## Results (2026-12-14)

- Unlinked: 10 tools read-only, 17 otherwise. The 7 removed are send message, send file, react, mark read, place call, set and delete call rule.
- Not tested: linking, history sync, reading, sending, calls.

## Findings

- Repo is 9 days old with 0 stars at the time of checking. Binary is unsigned.
- Source skim: no telemetry or third-party endpoints in its own code; dependencies not audited. Local server binds to 127.0.0.1 and needs a bearer token.
- It presents itself as Chrome on Windows and simulates typing to look less automated. Unofficial client: account restriction is possible.
- Messages are stored unencrypted in `home/whatsapp/store.db`; `session.db` holds the device keys.
- Read-only blocks WhatsApp writes, but message text still reaches the model, including anything a stranger sends.
- The daemon outlives the agent session. `logout` unlinks but keeps the local messages.
