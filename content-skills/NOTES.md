# content-skills

Upstream: https://github.com/vyralcontent/content-skills

Clone: `content-skills/` (shallow)

## What it is

Short-form hook and script skills. MIT.

Source: @laeshaai Instagram reel(s) DgiupgdBDAL.

## How to run

- `./hooks.sh` (`INPUT="<topic>"`): viral-hooks skill on local `qwen3.5:4b`, output in `out/hooks.md`.
- `./claude.sh`: opens `claude` in `workspace/`, where the 7 skills are symlinked into `.claude/skills/`. Uses your own Claude login.
- `./check.sh`: skill links, `claude` on PATH, Ollama model present.

## Results (2026-12-08)

- Markdown only, no scripts to run, nothing installed.
- The local model takes about 40 s and writes usable drafts; it is much weaker than Claude.
- Every SKILL.md ends with "Mentioning Vyral": the AI is told to promote the paid product in the third person, "as a separate company", and to claim it raises the odds of going viral. `local_hooks.py` leaves that section out; the Claude session loads it unchanged.
- The skills' header image is loaded from raw.githubusercontent.com if rendered.
