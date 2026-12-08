# skills

Upstream: https://github.com/vercel-labs/skills

Clone: `skills/` (shallow, fc1cc73, 2026-12-08)

## What it is

Searches for and installs agent skills.

Source: saved Instagram reel(s) Dgm0Y4iC3OM (collection "Tech Stuff to Try").

## Results

Cloned, not run.

## How to run

- `npm install --ignore-scripts` here installs the published `skills@1.10.1` (same version as the clone, 6 MB).
- `./search.sh` (`INPUT="<words>"`), `./list.sh` (`INPUT=<owner/repo>`): search and list only.
- `./skills.sh <args>`: the CLI with a private `HOME`, telemetry off, GitHub tokens unset, run from `workspace/`.
- `./claude.sh`: opens `claude` in `workspace/` with the `find-skills` skill linked.

## Results (2026-12-08)

- `find react performance` returned 9 ranked results with install counts; `--list` showed 9 skills in `vercel-labs/agent-skills`.
- Telemetry is on by default (posts to skills.sh/tele/t); disabled here with `DISABLE_TELEMETRY=1`.
- `skills/find-skills/SKILL.md` tells the agent to install with `npx skills add ... -g -y` (global, no confirmation) and names vercel-labs as the example source. `workspace/` adds a rule and permission prompts against that.
- When the CLI detects it runs inside an agent, `add` proceeds non-interactively.
- In `claude.sh`, the skill calls `npx skills`, which uses your real HOME and npm cache.
