# day-trader-skill

Upstream: https://github.com/Jakeschincariol/day-trader-skill

Clone: `day-trader-skill/` (shallow)

## What it is

11 Claude skills for day trading. MIT. The reel's demo installs trader-entry and trader-exit, which only this repo has.

Source: @laeshaai Instagram reel(s) DgamTTuBcm5.

## How to run

- `./replay.sh` (`INPUT=<max loss $>`): offline, recorded TSLA bars from 2026-10-19.
- `./scan.sh`, `./entry.sh`, `./news.sh` (`INPUT=<tickers>`): live Yahoo data.
- `./claude.sh`: opens `claude` in `workspace/`, where the 11 skills are symlinked into `.claude/skills/`. Uses your own Claude login.
- `./check.sh`: skill links, `claude` on PATH, a short offline simulation.
- Upstream tests: `cd day-trader-skill && python3 -B -m unittest discover -s tests`.

## Results (2026-12-08)

- 315 upstream tests pass. Standard-library Python only, nothing installed.
- Replay reproduces the upstream example: target first 29.4 %, stop first 25.5 %, neither 45.1 %, 8 shares, risk PASS.
- Live scan, entry check and headlines returned 2026-12-07 data.
- Not run: SEC tools, the whole-universe scan (about 5,900 symbols), `claude`, any broker.
- Skill files and scripts skimmed: no credential or home-folder access.
