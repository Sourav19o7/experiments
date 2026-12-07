# freellmapi

Upstream: https://github.com/tashfeenahmed/freellmapi

Clone: `freellmapi/` (shallow)

## What it is

One endpoint over many free LLM tiers. MIT. Personal experimentation only per its disclaimer; each provider's terms still apply.

Source: @laeshaai Instagram reel(s) DgbUzb-RZI3.

## Run

```sh
./install.sh   # local Node 24 in .node24/ (upstream needs <25, system has 26), npm ci, build
./start.sh     # http://127.0.0.1:8740, data in data/
./demo.sh      # chat completion via local Ollama; INPUT="your prompt"
./check.sh
```

- First visit to the UI asks you to create a local account (no code needed from this Mac).
- Provider keys: paste on the Keys page, or put `GOOGLE_API_KEY`, `GROQ_API_KEY`, ... in `.env` here and restart.
- Unified API key for other clients: Keys page header. Base URL `http://127.0.0.1:8740/v1`.
- Ollama is registered as a custom endpoint (`http://127.0.0.1:11434/v1`, no key) on the first boot only, through upstream's `FREEAPI_CONFIG_JSON`.

## Results (2026-12-08)

- Build, server, UI HTML and chat completion through Ollama all worked. `demo.sh` starts a temporary server on :8741 if :8740 is down.
- Not tested: any cloud provider (no keys).

## Findings

- On a new install it enables every no-key provider after the first catalog sync (here: aihorde, aisense, halx, keenable, kilo, ovh, parallel). With model `auto`, prompts can go to them; upstream docs say Kilo logs prompts for training. The demo pins the local model.
- It polls `https://api.freellmapi.co` every 12h for a signed model catalog (`CATALOG_SYNC_DISABLED=1` turns it off).
- The Cerebras trial now needs a verified payment method (their rate-limit docs), so it is not listed as free.
- Premium (paid) exists; nothing here uses it.
