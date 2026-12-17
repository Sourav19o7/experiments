# playwright-skill

Upstream: https://github.com/lackeyjb/playwright-skill

Clone: `playwright-skill/` (shallow, dd47a6a, 2026-12-16)

## What it is

A Claude skill that writes Playwright scripts on the fly and runs them through `run.js`, visible browser by default.

## How to run

- `./tests.sh`: `npm ci --ignore-scripts` inside the skill folder (18 MB, ignored by the clone's git), then the 12 `node --test` unit tests.
- `./browser.sh`: downloads Chromium (about 150 MB, into `~/Library/Caches/ms-playwright`) and runs `tests/smoke.js` headless against the local login fixture.
- `./claude.sh`: opens `claude` in `workspace/`, where the skill is symlinked.
- `./check.sh`: skill link, npm package, `claude` on PATH.

## Findings (2026-12-16)

- Node 26; 12/12 unit tests pass without a browser.
- Chromium not downloaded yet, so the smoke test and real automation are untested.
