# claude-mem

Upstream: https://github.com/thedotmack/claude-mem

Clone: `claude-mem/` (shallow, 8b956e0, 2026-12-08)

## What it is

Persistent memory across agent sessions.

Source: saved Instagram reel(s) Dggq347iXJK, DgMiboVtBld (collection "Tech Stuff to Try").

## Results

Cloned, not run.

## How to run

- `./setup.sh`: bun 1.4.5 into `node_modules` (96 MB unpacked), a copy of `plugin/` in `runtime/`, settings in `data/settings.json`.
- `./record.sh` (`INPUT="<what the agent did>"`), `./search.sh` (`INPUT=<words>`).
- `./start.sh`: worker and viewer on http://127.0.0.1:8782.
- `./claude.sh`: `claude` in `workspace/` with project-only hooks and MCP server. Starts the worker if needed and stops it on exit.
- `./mem.sh <args>`: claude-mem under `env -i` with private `HOME`, `CLAUDE_CONFIG_DIR` and data dir. `shims/` blocks `security`, `claude`, `codex`, `gemini`, `opencode`.

## Results (2026-12-08)

- One edit became a correct "bugfix" memory in under a minute on `qwen3.5-4b-64k`; search and next-session context both returned it. Only connections seen: its own port and Ollama.
- `hook.sh` strips `transcript_path`, and there is no Stop hook, so no transcript is ever read and no session summaries are made.
- In `claude.sh`, each Bash/Edit/Write is processed by the local model; expect a backlog and memory pressure on this Mac.
- Never run `npx claude-mem install` here. Defaults it would bring: usage analytics on, auto-update on, transcript watching on, memory data sent to your Claude plan by default, shell rc edits, and a sign-in that offers a trial asking for a payment method.
- Promotion: session-start and viewer messages advertise the cmem.ai "30 Day Free Trial" (the terminal banner is off here).
- `RULES-AND-TOOLS.md`, shown to the agent, tells it to use claude-mem's work-state tool instead of its built-in to-do tool, and says delivered files are copied into `~/.claude-mem/deliverables/` when it stops.
