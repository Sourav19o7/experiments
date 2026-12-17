# instagram-agent-skill

Upstream: https://github.com/Jakeschincariol/instagram-agent-skill

Clone: `instagram-agent-skill/` (shallow, d03c56b, 2026-12-16)

## What it is

Thirteen Claude skills (`/ig-reel`, `/ig-caption`, `/ig-human` and the rest) for running an Instagram account. Nothing posts; the skills only write.

## How to run

- `./demo.sh`: the five Python tools on `samples/` (hooks, script, caption, draft, reels TSV). Outputs `out/draft.clean.txt` and `out/swipe.md`.
- `./claude.sh`: opens `claude` in `workspace/`, where the 13 skills are symlinked. Uses your own Claude login.
- `./check.sh`: skill links, `claude` on PATH, hook scorer.

## Findings (2026-12-16)

- Standard-library Python only, no network, nothing installed.
- Hook scores match the README example (85.6, 81.4, 54.4, 9.6).
- `caption.py` exits non-zero when its verdict is FIX, so the demo does not treat that as a failure.
- Humanizer took the deliberately bad draft from 14.8 FLAGGED to 62.0 REVIEW; the "not just X, it's Y" and triad are flagged, not rewritten.
- Skills read `~/.claude/instagram/voice.md` (template in `templates/voice.md`); not filled in yet.
