# craft-anything

Upstream: https://github.com/storytold/craft-anything

Clone: `craft-anything/` (shallow)

## What it is

Studies a site, app or game and has an agent build a clean-room version. MIT or Apache-2.0, early alpha. Owner matched by name.

Source: @laeshaai Instagram reel(s) Dgbbol-NG83.

## Run

The signed release CLI is used instead of a Rust source build (needs rustc 1.97+).

```sh
./install.sh   # bin/craft-anything-cli 0.6.1 (checksum pinned), adds the Ollama backend
./inspect.sh   # INPUT=/path/to/file
./ask.sh       # same, answered by qwen3.5-4b-64k
./check.sh
```

The scripts set `HOME` to `home/` so its settings stay in this folder.

## Results (2026-12-08)

- `doctor` reported healthy (before `HOME` was moved), MCP self-test answered.
- `triage` on a Mach-O binary worked in Deep mode; Clean room refuses it, as designed.
- `chat` through Ollama worked, about 30 s. With an open question the model asked for clarification instead of using tools, so `ask.sh` names the tool.
- Not run: `rebuild` (needs a coding agent), `web-site-capture` (drives the installed Chrome).

## Findings

- It auto-detects AI keys in the environment (it listed an `ANTHROPIC_API_KEY`) and installed agent CLIs. The scripts unset keys.
- `setup` registers it into coding-agent apps. Not run.
