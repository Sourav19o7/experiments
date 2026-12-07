# youtube-agent-skill

Upstream: https://github.com/Jakeschincariol/youtube-agent-skill

Clone: `youtube-agent-skill/` (shallow)

## What it is

11 Claude skills for running a YouTube channel. MIT.

Source: @laeshaai Instagram reel(s) DggebAws7FV, DgL4LcqJ5Ey.

## How to run

- `./hook.sh`, `./title.sh` (`INPUT="Title | THUMB"`), `./edit.sh`, `./retention.sh`, `./outliers.sh`: each takes a line or a file path in `INPUT` and defaults to `samples/`.
- `./claude.sh`: opens `claude` in `workspace/`, where the 11 skills are symlinked into `.claude/skills/`. Uses your own Claude login.
- `./check.sh`: skill links, `claude` on PATH, hook scorer.

## Results (2026-12-08)

- All six tools ran. Standard-library Python only, nothing installed.
- `samples/` is made up for the demo; it is not real channel data.
- The skills read and, if missing, offer to write `~/.claude/youtube/voice.md`. A blank copy of the template is at `workspace/youtube/voice.md`; ask Claude to use that one.
- Skill files and scripts skimmed: no network calls, no credential access.
