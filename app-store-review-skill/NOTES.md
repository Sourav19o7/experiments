# app-store-review-skill

Upstream: https://github.com/safaiyeh/app-store-review-skill

Clone: `app-store-review-skill/` (shallow, 7197cff, 2026-12-08)

## What it is

App Store Review Guidelines checker skill.

Source: saved Instagram reel(s) DgclmGjDFui (collection "Tech Stuff to Try").

## Results

Used on 2026-12-08 on a private iOS app. The skill is Markdown only (no scripts) and gates feedback issues on approval. The report is in `out/`, which is not committed.

## How to use

Point the agent at `app-store-review-skill/SKILL.md` and the app folder; no install needed.

## Dashboard (added 2026-12-08)

- `./search.sh` (`INPUT="<words>"`): matching sections from `rules/*.md`.
- `./review.sh` (`INPUT=<source file>`): the skill's quick-reference patterns on local `qwen3.5:4b`, output in `out/local-review.md`. Default input is `sample/SampleApp.swift`, a made-up file with deliberate problems.
- `./claude.sh`: opens `claude` in `workspace/`, where the skill is symlinked. Uses your own Claude login.
- `./check.sh`: skill link, rule files, `claude` on PATH.
- SKILL.md asks the agent to offer filing a GitHub issue about the skill with `gh`; it requires your approval of the exact text and forbids app details.
