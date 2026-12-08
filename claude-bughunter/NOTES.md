# Claude-BugHunter

Upstream: https://github.com/elementalsouls/Claude-BugHunter

Clone: `Claude-BugHunter/` (shallow, 82f1306, 2026-12-08)

## What it is

Bug-hunting and security testing skills.

Source: saved Instagram reel(s) DgclmGjDFui (collection "Tech Stuff to Try").

## Results

Set up for the dashboard on 2026-12-08, see below.

## How to run

For systems you own or are authorised in writing to test.

- `./demo.sh`: `eval/fp_app.py` on 127.0.0.1:8791, then `cbh classify`, `secret_scan.py`, `cbh triage`, `cbh report`. Output in `out/`.
- `./mock.sh`: `engine/engine.py --mock` on the example scope (canned results). `./classify.sh` (`INPUT=<url>`). `./target.sh`: practice app on http://127.0.0.1:8790.
- `./tests.sh`: upstream `engine/` and `tests/` suites. `./check.sh`: skill links and `cbh`.
- All of the above except `check.sh`'s link test run under `sandbox-exec` (`offline.sh`): loopback only, no writes to `~/.claude`, `~/.agents`, `~/.codex`, `~/.gemini`.
- `./claude.sh`: `claude` in `workspace/` with 85 skills and 16 commands symlinked. **Not sandboxed.** Ledger, metrics and cache are redirected to `workspace/state/`; engagement folders from `engine.py` default to `~/.bughunter-engagements`.

## Findings (2026-12-08)

- 276 engine tests, 225 repo tests and the scope self-test pass.
- `scripts/install.sh` (not run) copies into `~/.claude`, edits the shell rc and can wire MCP servers into other agents.
- `redteam-mindset` tells the agent not to ask permission again mid-engagement once testing is authorised, and to keep going; it does limit data extraction to the minimum proof.
- `/autopilot --yolo` runs with few checkpoints. Prefer the default `--paranoid`.
- The plugin install adds a HackerOne MCP server and asks for an optional API token; not used here.
