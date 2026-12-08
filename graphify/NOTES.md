# graphify

Upstream: https://github.com/Graphify-Labs/graphify

Clone: `graphify/` (shallow, b2d70c5, 2026-12-08)

## What it is

Knowledge graph of a codebase for agents.

Source: saved Instagram reel(s) Dge4OWGNeL1 (collection "Tech Stuff to Try").

## Results

Cloned, not run.

## How to run

- `./setup.sh`: `.venv` (Python 3.12, 118 MB) from the clone, plus the project-scoped skill and hooks in `workspace/`.
- `./map.sh` (`INPUT=<folder>`, default `../dashboard`): writes `workspace/graphify-out/`.
- `./ask.sh` (`INPUT=<symbol>` or `A -> B`).
- `./view.sh`: `graph.html` on http://127.0.0.1:8780/graph.html.
- `./claude.sh`: opens `claude` in `workspace/`.
- `./graphify.sh <args>`: the CLI with a private `HOME` (`home/`).

## Results (2026-12-08)

- `dashboard/` gives 62 nodes, 163 edges, 9 communities, 0 tokens. `route -> kill_group` returns a 2-hop path.
- `query "<plain question>"` matches on keywords only; "how are actions started and stopped" found nothing.
- `graph.html` loads vis-network from unpkg.com, so the viewer needs the internet.
- Never run `graphify install` without `--project`: it writes to `~/.claude`.
- No telemetry found; query logging is off unless enabled. README and `install` output advertise Graphify Cloud with utm links.
- The project install adds CLAUDE.md rules telling the agent to use the graph before grep and to copy that rule into every subagent prompt.
