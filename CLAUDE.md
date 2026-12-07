# experiments

Sandbox for running and evaluating third-party GitHub repos. See README.md for the folder table.

## Conventions

- One subfolder per experiment, with the upstream clone inside it and a `NOTES.md` beside the clone.
- Do not edit files inside a cloned repo unless asked. Put wrapper scripts, configs and outputs next to the clone.
- Create an isolated environment per experiment (`uv venv`, a container, or a local `node_modules`). Never install into system Python.
- Read the upstream README before running anything, and tell the user about large downloads (model weights, Docker images) before starting them.
- Log working commands and findings in the experiment's `NOTES.md`.
- This directory is not a git repository. Each clone has its own `.git`.

## Current experiments

- `omnivoice/OmniVoice`: Python, managed with `uv` (see `pyproject.toml`).
- `heygem/Duix-Avatar`: Electron app with Docker-based services, see `deploy/`.
- `open-generative-ai/Open-Generative-AI`: Next.js and Electron app, has a `docker-compose.yml`.
- `public-apis/public-apis`: a README catalogue of APIs, used as a source of APIs to try.
- `sellbird/sellbird`: Python 3.11+, `pip install -e .` per upstream; runs inside Claude Code.
