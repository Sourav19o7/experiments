# OmniVoice

Upstream: https://github.com/k2-fsa/OmniVoice (voice cloning TTS, 600+ languages)

Clone: `OmniVoice/`. Our scripts: `*.sh` and `scripts/`. Generated audio: `out/` (first trial: `outputs/`).

## Goal

Run voice generation and cloning locally and judge quality against a paid tool like ElevenLabs.

## Setup (Apple M4 Pro, 24 GB)

```bash
./install.sh     # venv in OmniVoice/.venv (if missing), then the model (about 3.3 GB, Hugging Face cache)
./check.sh
```

Do not use `uv sync`: upstream's `uv.lock` is stale and gets rewritten. The rewritten copy from the first setup is kept as `uv.lock.resolved`; the clone's `uv.lock` is left modified, as the first setup had it.

## Run

```bash
INPUT="text to speak | female, young adult, british accent" ./design.sh   # out/design.wav
INPUT=/path/to/3-10s-clip.wav ./clone.sh                                  # out/clone.wav
./web.sh                                                                  # http://localhost:8730
```

The scripts set `HF_HUB_OFFLINE=1`, so nothing downloads except through `install.sh`. `clone.sh` gets the reference transcript from `../whisper` (base model). The web UI auto-transcribes with `openai/whisper-large-v3-turbo` (1.5 GB, already cached).

## Results

- 2026-12-03: `outputs/design_british.wav`, 3.4 s of audio in 10.8 s on MPS (float16), including a cold first call.
- 2026-12-08: design (3.0 s audio in 37 s), clone from a macOS `say` voice (5.5 s in 85 s) and a web UI clone with auto-transcription all worked; Whisper read each back correctly. The machine was heavily loaded and swapping, so those timings are slow; reruns with less load took 10 s and 32 s.
- Not judged: how closely the clone resembles the reference, and quality against a paid tool. Listen to `out/reference.wav` against `out/clone.wav`.
- `omnivoice-demo` binds `0.0.0.0` by default; `web.sh` passes `--ip 127.0.0.1`.
- Only clone voices you have permission to copy.
