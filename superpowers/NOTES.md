# superpowers

Upstream: https://github.com/obra/superpowers

Clone: `superpowers/` (shallow, 22f0b46, 2026-12-08)

## What it is

Plan-first development skills.

Source: saved Instagram reel(s) DgclmGjDFui (collection "Tech Stuff to Try").

## Results

Cloned, not run.

## How to run

- `./inside.sh`: skills list, hook output size, installed plugin version (read-only).
- `./test.sh`: model-free tests on a throwaway copy with a throwaway `HOME`. `npm install --ignore-scripts` here provides `ws`.

## Results (2026-12-08)

- Already installed as `superpowers@claude-plugins-official` 7.0.2, same commit as this clone. Not touched.
- 29 test files pass. Skipped: `render-graphs` (graphviz), `bump-version` (yq), `codex-plugin-sync` (its script pushes and opens pull requests), and all model-calling tests.
- `codex/test-package-codex-plugin.sh` fails outside UTC (zip timestamps use local time), so `test.sh` sets `TZ=UTC`.
- The brainstorming skill's optional visual companion loads a logo from primeradiant.com with the version in the URL (usage counting, on by default). `SUPERPOWERS_DISABLE_TELEMETRY=1` or `DISABLE_TELEMETRY=1` turns it off.
