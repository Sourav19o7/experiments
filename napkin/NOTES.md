# napkin

Upstream: https://github.com/blader/napkin

Clone: `napkin/` (shallow, 27fa60a, 2026-12-08)

## What it is

Per-repo file of the agent's own mistakes.

Source: saved Instagram reel(s) Dggq347iXJK, DgMiboVtBld (collection "Tech Stuff to Try").

## Results

Set up for the dashboard on 2026-12-08, see below.

## How to run

- `./add.sh` (`INPUT="<what went wrong>"`): local `qwen3.5:4b` writes one entry into `workspace/.claude/napkin.md` (copy in `out/`).
- `./show.sh`: prints the napkin.
- `./claude.sh`: opens `claude` in `workspace/`, where the skill is symlinked. Uses your own Claude login.
- `./check.sh`: skill link, `claude` on PATH, Ollama model present.
- To use it on a real project, link the clone as `<project>/.claude/skills/napkin`.

## Findings (2026-12-08)

- One SKILL.md, no scripts, nothing installed. It declares itself active every session.
