# ponytail

Upstream: https://github.com/DietrichGebert/ponytail

Clone: `ponytail/` (shallow, ebd8654, 2026-12-08)

## What it is

Skill that makes the agent write less code.

Source: saved Instagram reel(s) Dggq347iXJK, DgMiboVtBld (collection "Tech Stuff to Try").

## Results

Cloned, not run.

## How to run

- `./compare.sh` (`INPUT="<task>"`): same task with and without the skill on `qwen3.5:4b`, replies in `out/`.
- `./map.sh` (`INPUT=<folder>`): `hooks/ponytail-map.js`. `./test.sh`: `node --test` with a private `HOME` and pandas from `.venv` (70 MB).
- `./claude.sh`: `claude` in `workspace/`, 6 skills symlinked. No hooks.

## Results (2026-12-08)

- CSV task: 18 code lines without, 6 with. The skill's reply also dropped the missing-column check; its prose was not shorter.
- 148/148 tests pass. One timing test failed once while the Mac was under memory pressure.
- Not enabled, on purpose: the SessionStart hook writes `~/.claude/.ponytail-active`, copies a statusline script there and tells the agent to proactively offer to edit `settings.json`.
- The Claude Code plugin's "band" writes per-task cost rows to `~/.config/ponytail/band/` by default, can post them to a webhook you configure (empty by default), and `/ponytail band import` reads all past transcripts.
