# userinterface-wiki

Upstream: https://github.com/raphaelsalaja/userinterface-wiki

Clone: `userinterface-wiki/` (shallow, 256a954, 2026-12-08)

## What it is

UI and animation principles credited in the UX reel.

Source: saved Instagram reel(s) DfphRvFBx54 (collection "Tech Stuff to Try").

## Results

Set up for the dashboard on 2026-12-08, see below.

## How to run

- `./serve.sh`: text preview on http://127.0.0.1:8796 (`wiki.py`, interactive demos replaced by a placeholder).
- `./search.sh` (`INPUT="<words>"`).
- `./claude.sh`: opens `claude` in `workspace/`, where `skills/` is symlinked as `userinterface-wiki`. Uses your own Claude login.
- `./check.sh`: rule count, skill link, preview environment.
- Setup used: `uv venv .venv --python 3.12 && uv pip install --python .venv/bin/python markdown`.

## Findings (2026-12-08)

- The full site (`pnpm install && pnpm dev`) was not installed: it is a large Next.js app with three.js and Sandpack. Its text-to-speech scripts use ElevenLabs, which is not needed to read it.
