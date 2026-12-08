# diagram-design

Upstream: https://github.com/cathrynlavery/diagram-design

Clone: `diagram-design/` (shallow, 1bb5245, 2026-12-08)

## What it is

Skill that draws diagrams in your brand style.

Source: saved Instagram reel(s) DgclmGjDFui (collection "Tech Stuff to Try").

## Results

Set up for the dashboard on 2026-12-08, see below.

## How to run

- `./gallery.sh`: examples on http://127.0.0.1:8793.
- `./export.sh` (`INPUT=<example name or html path>`): PNG into `out/`.
- `./import.sh` (`INPUT=<.mmd|.drawio|.excalidraw|.puml>`): upstream extractor.
- `./verify.sh` (`INPUT=<glob>`): upstream `check-diagrams.py`.
- `./claude.sh`: opens `claude` in `workspace/`, where the skill is symlinked. Uses your own Claude login.
- Setup used: `uv venv .venv --python 3.12 && uv pip install --python .venv/bin/python playwright` (160 MB). Chromium 1255 was already in the Playwright cache; elsewhere run `.venv/bin/playwright install chromium`.

## Findings (2026-12-08)

- Templates and PNG export fetch Google Fonts (see upstream PRIVACY.md).
- Saved brand profiles go to `~/.diagram-design/profiles/`, outside this folder, if you ask the agent to save one.
- `scripts/report_issue.py` can file a GitHub issue with `gh` when run with `--submit`; it scrubs paths and secrets and the skill has the user see the draft first.
