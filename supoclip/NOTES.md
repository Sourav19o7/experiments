# supoclip

Upstream: https://github.com/FujiwaraChoki/supoclip

Clone: `supoclip/` (shallow)

## What it is

Open-source OpusClip alternative that cuts long videos into shorts. Noncommercial source license, so no commercial reuse.

Source: @laeshaai Instagram reel(s) DgoXCE8hsCN.

## Run

```sh
./install.sh   # local buildx plugin in .docker/, random secrets.env, docker compose build (arm64, CPU torch)
./demo.sh      # INPUT=/path/to/video (empty: say + ffmpeg sample); clips in out/clips
./start.sh     # web http://localhost:8750, API http://localhost:8751
./stop.sh
./check.sh
```

- `compose.env` and `compose.override.yml` select local Whisper (`base`) and `ollama:qwen3.5-4b-64k`, remap ports, and drop the published Redis port.
- Services: postgres, redis, backend, worker, frontend. `mcp`, `ai-worker` and the opt-in services are not started.
- To use Gemini instead, put `GOOGLE_API_KEY=` and `LLM=google-gla:<model>` in `.env` here.
- Compose project `supoclip-exp`; Docker here is Colima without buildx or the `docker compose` plugin.
- `demo.sh` calls the pipeline in a one-off worker container, so no account is needed. It renders at most two clips.

## Results (2026-12-08)

- Pipeline worked end to end on a synthetic sample (speech over a test pattern): transcript, one segment picked, vertical clip with burned-in captions.
- The optional clip edge review hit its 60 s budget on the local model and was skipped.
- Web app pages and `/health`, `/health/db`, `/health/redis` returned 200. Browser sign-up and upload not tested.

## Findings

- Whisper and Ollama support is real: `TRANSCRIPTION_PROVIDER=whisper` and `LLM=ollama:*` are wired in the code.
- The compose default Whisper size is `medium`, too large for this VM.
- `install_cron.sh` installs a crontab job that auto-pulls and restarts every 3 hours. Not run.
