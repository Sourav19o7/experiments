# hyperframes

Upstream: https://github.com/heygen-com/hyperframes

Clone: `hyperframes/` (shallow)

## What it is

Agent-driven video and motion graphics. Apache-2.0. Cloned with GIT_LFS_SKIP_SMUDGE=1.

Source: @laeshaai Instagram reel(s) Dgf0QbfJ_hI, DgoCbXahBgF.

## Setup

The clone is not built. `app/` holds the published `hyperframes@0.10.21` and `gsap`; `video/` is our composition.

```sh
./setup.sh      # npm ci --ignore-scripts, then headless Chrome into .home/
./check.sh
INPUT="Your title" ./render.sh    # out/title.mp4
./preview.sh    # Studio on http://localhost:8715
```

## Results (2026-12-08)

- 150-frame 1280x720 render in about 8 s; frames checked, including a title with quotes and angle brackets.
- `lint` gives one cosmetic warning (nested elements would show as one row in the Studio timeline).
- Rendering fetches the Inter font from Google Fonts once.

## Cautions

- `hyperframes init` installs agent skills globally into `~/.claude/skills` and `~/.agents/skills` unless given `--skip-skills`.
- PostHog telemetry is on by default. The scripts set `HYPERFRAMES_NO_TELEMETRY=1` and `DO_NOT_TRACK=1`.
- `init` also writes `CLAUDE.md` / `AGENTS.md` into the project and a `package.json` that runs `npx --yes hyperframes`; those three were removed from `video/`.
- `share`, `publish`, `cloud` and `feedback` send data to HeyGen. None are wired up here.
- `lib.sh` points `HOME` at `.home/`, so run the CLI through these scripts.
