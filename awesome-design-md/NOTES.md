# awesome-design-md

Upstream: https://github.com/VoltAgent/awesome-design-md

Clone: `awesome-design-md/` (shallow, 7bbe41f, 2026-12-08)

## What it is

DESIGN.md files modelled on well-known sites.

Source: saved Instagram reel(s) Dggq347iXJK, DgMiboVtBld (collection "Tech Stuff to Try").

## Results

Set up for the dashboard on 2026-12-08, see below.

## How to run

- `./serve.sh`: swatches, type samples and the full file on http://127.0.0.1:8795 (`designs.py`).
- `./search.sh` (`INPUT="<words>"`), `./copy.sh` (`INPUT=<name>`, writes `out/<name>/DESIGN.md`).
- `./check.sh`: file count and one search.

## Findings (2026-12-08)

- Markdown only, no install. Some upstream per-site READMEs just point to getdesign.md; the `DESIGN.md` files are in the clone.
- Several files suggest running `npx @google/design.md lint` after edits; that downloads a package and was not run.
