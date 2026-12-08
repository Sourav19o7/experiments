# rtk

Upstream: https://github.com/rtk-ai/rtk

Clone: `rtk/` (shallow, 15bbde2, 2026-12-08)

## What it is

CLI that shortens command output before an agent reads it.

Source: saved Instagram reel(s) Dge4OWGNeL1 (collection "Tech Stuff to Try").

## Results

Cloned, not run.

## How to run

- `./install.sh`: downloads the v1.3.0 `aarch64-apple-darwin` release (6 MB) into `bin/`, verifying the SHA-256 pinned in the script. No cargo build (the LTO build is heavy for this Mac).
- `./demo.sh` (`INPUT=<folder>`): raw vs rtk byte counts, outputs in `out/`.
- `./rtk.sh <args>`: rtk with a private `HOME` (`home/`) and `RTK_TELEMETRY_DISABLED=1`.
- `./claude.sh`: opens `claude` in `workspace/`, whose `.claude/settings.json` has the PreToolUse hook. Nothing global.

## Results (2026-12-08)

- Release v1.3.0 is newer than the clone (`develop`, Cargo version 0.49.0).
- On `superpowers/`: `find` 83% smaller, `git log -1` 99%, `ls -la` and a `node --test` run also shorter. `grep` output was not shortened at all, and `ls -laR` shrinks mostly by dropping detail.
- Telemetry: opt-in (consent needed), release builds carry an endpoint; disabled here by env var. README advertises the paid RTK Pro, and `rtk gain` can print one line about it.
- The bundled `engine/` is BUSL-1.1, not open source (`rtk-oss` builds exclude it).
- Inside `workspace/`, rtk cannot see your real `~/.claude` permission rules (private HOME). You have no deny or ask rules today; if you add some, they will not match the rewritten `rtk ...` commands.
- `rtk init` (without `-g`) only writes a `CLAUDE.md` block and `.rtk/filters.toml`; the hook here is written by hand.
