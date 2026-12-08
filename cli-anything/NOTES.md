# CLI-Anything

Upstream: https://github.com/HKUDS/CLI-Anything

Clone: `CLI-Anything/` (shallow, 34f5195, 2026-12-08)

## What it is

Lets agents drive desktop software through CLIs.

Source: saved Instagram reel(s) DgclmGjDFui (collection "Tech Stuff to Try").

## Results

Cloned, not run.

## How to run

- `./setup.sh`: `.venv` (9 MB) with the `drawio` and `ollama` harnesses and `cli-hub`, built from a temporary copy.
- `./diagram.sh` (`INPUT="A, B, C"`), `./search.sh` (`INPUT=<words>`), `./models.sh`.
- `./claude.sh`: `claude` in `workspace/` with the `/cli-anything` commands and two harness skills symlinked. No plugin install.
- `env.sh` gives every harness a private `HOME` (`home/`) and `CLI_HUB_NO_ANALYTICS=1`.

## Results (2026-12-08)

- Flowchart written to `out/flow.drawio`. `export render` without the draw.io app prints "Exported to:" yet only reports a fallback; no SVG or PNG is made.
- `cli-hub` analytics are on by default (PostHog): a persistent ID in `~/.cli-hub`, every command, search text, and whether an agent such as Claude Code is running it.
- `skills/cli-anything-ollama/SKILL.md` says `pip install cli-anything-ollama`, a name that is not on PyPI today, so anyone could register it. Do not run that.
- `cli-hub install` runs commands from a registry fetched from the project's website; not used here.
- The Mermaid wrapper sends diagram source to mermaid.ink; not installed.
