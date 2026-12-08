# founder-skill

Upstream: https://github.com/Jakeschincariol/founder-skill

Clone: `founder-skill/` (shallow, fd9385b, 2026-12-08)

## What it is

Skills that stress-test a business idea.

Source: saved Instagram reel(s) Dggq347iXJK, DgMiboVtBld (collection "Tech Stuff to Try").

## Results

Set up for the dashboard on 2026-12-08, see below.

## How to run

- `./panel.sh` (`INPUT=<4-30 buyers>`): `panel.py`, `van_westendorp.py`, `unit_economics.py` and `compile.py` on the example cafe, buyers answered by local `qwen3.5:4b`. Output in `out/panel-run/founder/`, replaced on each run.
- `./cfo.sh` (`INPUT=<price>`): unit economics for the example numbers.
- `./tests.sh`: upstream unittest suite.
- `./claude.sh`: opens `claude` in `workspace/`, where the 11 skills are symlinked. Uses your own Claude login.
- `./check.sh`: skill links, `claude` on PATH, CFO tool.

## Findings (2026-12-08)

- Standard-library Python only, no network, nothing installed.
- 29 tests pass. A 12-buyer panel took about 3 minutes; one buyer reply was rejected as invalid, which the tool reports and leaves out.
- `/founder-consumer` in Claude defaults to 100 sub-agents; use `--quick` (20) to save usage.
