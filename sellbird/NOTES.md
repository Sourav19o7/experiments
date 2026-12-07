# Sellbird (formerly Harvey)

Upstream: https://github.com/ethanplusai/sellbird (AGPL-3.0, Python 3.11+). `ethanplusai/harvey` redirects here.

Clone: `sellbird/`

## What it is

An open-source cold outreach agent that runs inside Claude Code, Claude desktop or Codex on your own plan. It finds companies (OpenStreetMap by default), finds the decision maker, checks their email, drafts personal cold emails and handles replies. Nothing is sent until you approve it in a local dashboard (`127.0.0.1:5555`).

Source: Instagram reel DgLcwr0hzJO ("Yay or Nay? Ep 83").

## How to run

- `./demo.sh`: pause sending, import `samples/contacts.csv` (invented), status, export to `out/prospects.csv`.
- `./dashboard.sh`: demo dashboard on http://127.0.0.1:5555/. `./link.sh` prints the unlock link.
- `./providers.sh`: discovery sources with prices.
- `./setup.sh`: the real wizard, data in `home/` (not run).
- `./check.sh`: imports and demo config.
- Setup: `uv venv --python 3.12 .venv && uv pip install --python .venv/bin/python -e ./sellbird`.

## Results (2026-12-08)

- Demo works: import, status, export, dashboard (401 without the token, contacts listed with it).
- Demo isolation (`demo-env.sh`): `SELLBIRD_HOME` and `HOME` point into `demo-home/`, `shim/security` refuses keychain reads, keyring backend is null, no `.env` there so the loop will not start.
- Without that isolation, `sellbird usage`, `sellbird run` and the dashboard Usage view read the Claude Code OAuth token (`~/.claude/.credentials.json` or the macOS keychain, listing it with `security dump-keychain`) and send it to `api.anthropic.com/api/oauth/usage` (`sellbird/integrations/quota.py`).
- OpenStreetMap discovery (`sellbird signals --confirm free`, then `sellbird discover --city "..." --no-profile`) failed: overpass-api.de answered 406 and the fallback mirror returned no JSON.
- Not tried: setup, training, drafting, any mailbox, any sending.
