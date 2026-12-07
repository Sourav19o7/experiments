# trader-skill

Upstream: https://github.com/Jakeschincariol/trader-skill

Clone: `trader-skill/` (shallow)

## What it is

11 Claude skills for investing. MIT. This is the URL typed on screen in the reel.

Source: @laeshaai Instagram reel(s) DgamTTuBcm5.

## How to run

- `./demo.sh` (`INPUT=<budget>`), `./risk.sh` (`INPUT="AAPL 1500"`), `./rebalance.sh` (`INPUT=<new cash>`): offline.
- `./congress.sh`, `./news.sh`: live public data. `./copy13f.sh`: needs `SEC_USER_AGENT` in `.env`.
- `./claude.sh`: opens `claude` in `workspace/`, where the 11 skills are symlinked into `.claude/skills/`. Uses your own Claude login.
- `./check.sh`: skill links, `claude` on PATH, budget sizer.
- Upstream tests: `cd trader-skill && python3 -B -m unittest discover -s tests`.

## Results (2026-12-08)

- 175 upstream tests pass. Standard-library Python only, nothing installed.
- Offline pipeline: $5,000 gives five orders, all PASS; a $1,500 AAPL buy is blocked by the 25% cap.
- Live: House Clerk index (5 Pelosi PTRs, latest 2026-11-06), Yahoo quotes and headlines.
- Not run: SEC tools (no identity set), `claude`, any broker. `ticket.py` only renders tickets.
- Skill files and scripts skimmed: no credential or home-folder access. The broker skill describes adding Alpaca keys to Claude Desktop's config; nothing here does that.
