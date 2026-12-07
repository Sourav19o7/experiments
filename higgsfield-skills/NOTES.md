# skills

Upstream: https://github.com/higgsfield-ai/skills

Clone: `skills/` (shallow)

## What it is

Higgsfield generation skills, shown for virality prediction. MIT. Calls the Higgsfield service.

Source: @laeshaai Instagram reel(s) DggQtHRpFx1.

## How to run

- `./assemble.sh` (`INPUT="<narration line>"`): local assembly demo, `out/demo/final.mp4`.
- `./tests.sh`: upstream offline tests.
- `./claude.sh`: opens `claude` in `workspace/` with the 9 skills and the `higgsfield` CLI on PATH. Uses your own Claude login.
- `./check.sh`: skill links, tools, CLI binary.
- CLI install: `cd cli && npm install @higgsfield/cli@1.2.2` (local; the postinstall fetches a checksummed binary from the project's GitHub releases).

## Results (2026-12-08)

- Needs a Higgsfield account (`higgsfield auth login`, saved under `~/.config/higgsfield/`) and credits for anything generative, including virality prediction. Pricing page (https://higgsfield.ai/blog/higgsfield-pricing-explained): free plan lists monthly credits as not included. Nothing was signed in.
- CLI `--help` and `version` work signed out; `model list` and `account status` do not.
- Assembly demo works. `test_modes.py` fails at the green-screen presenter matte check; the other 5 test files pass.
- Upstream install paths (`./setup`, INSTALL_FOR_AGENTS.md) were not used: they pipe a remote script to `sh` (may ask for sudo) and link skills into `~/.claude/skills`.
- Every skill declares `allowed-tools: Bash`.
