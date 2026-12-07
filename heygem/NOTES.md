# HeyGem / Duix-Avatar

Upstream: https://github.com/duixcom/Duix-Avatar (formerly GuijiAI/HeyGem.ai). Offline digital human video generation and avatar cloning.

Clone: `Duix-Avatar/`

## Goal

Generate a talking-avatar video from a short reference clip and a script.

## Can it run on this Mac (M4 Pro, 24 GB)? No

- Server containers need an NVIDIA GPU: `deploy/docker-compose-lite.yml` sets `runtime: nvidia` and a GPU device reservation. Apple Silicon has no CUDA.
- Supported hosts are Windows 10+ and Ubuntu 22.04 only. The desktop client is a Windows `.exe` or Linux AppImage; there is no macOS build.
- Full stack downloads about 70 GB of images and wants more than 100 GB free. The lite stack is one image (`guiji2025/duix.avatar`), still GPU-only.
- Docker Desktop here has about 5.8 GB of memory, against a recommended 32 GB machine with an RTX 4070.

## Options

1. Run it on a Windows or Ubuntu box with an NVIDIA GPU (RTX 4070 or better recommended).
2. Rent a cloud GPU (Linux) and use `deploy/docker-compose-linux.yml` or the lite file.
3. Try a Mac-friendly alternative for talking avatars instead.

## Results

Not run.

## Dashboard (2026-12-08)

- `./preflight.sh` lists what is missing; `./check.sh` exits 1 on purpose.
- `guiji2025/duix.avatar:latest` on Docker Hub: amd64 only, 5.0 GB compressed (last pushed 2025-09). Not pulled.
- Docker here is Colima (4 CPUs, 6 GB), not Docker Desktop.
- The compose files also run the containers `privileged: true` and mount a Windows `d:/` path.
