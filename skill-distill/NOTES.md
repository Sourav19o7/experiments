# skill-distill

Upstream: https://github.com/sybil-solutions/skill-distill

Clone: `skill-distill/` (shallow)

## What it is

Turns a Claude Code or Codex session into a skill for open-weight models. MIT. Owner matched by name and description.

Source: @laeshaai Instagram reel(s) DggsHkZBoLS.

## How to run

- `./trial.sh`: init, reference evidence, one student trial, checks, verdict, `out/run/report.html`. Uses a private tmux socket in `.tmux/`.
- `./summarize.sh` (`INPUT=<log.jsonl>`): session summary.
- `./claude.sh`: Claude in `workspace/` with the skill linked.
- `./check.sh`.
- Student: `cd student && npm install --ignore-scripts @earendil-works/pi-coding-agent@1.8.0`; model config in `student/agent/models.json` (Ollama `qwen3.5-4b-64k`).

## Results (2026-12-08)

- One trial: checks passed in about 110 s, 24 tool calls of which 18 failed (the model garbled the skill path before finding it).
- The student is confined by `student/sandbox.sb` (macOS `sandbox-exec`): writes only under `out/` and `student/`, no reading the rest of the home folder, network only to Ollama, tools limited to read, write, edit, ls.
- Upstream adapters otherwise run agents with approvals off (`claude.sh`, `codex.sh`, `omp.sh`). `student/confine.sh` applies only to the `pi` student, and to the sample checks.
- `extract_session.py --current` reads your real agent logs; not used here.
- Not tried: a teacher writing the skill, `capture_web.py`.
