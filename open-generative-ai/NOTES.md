# Open-Generative-AI

Upstream: https://github.com/Anil-matcha/Open-Generative-AI (image and video generation studio UI, MIT)

Clone: `Open-Generative-AI/`

## What it really is

A front-end over MuAPI's hosted models. Almost every model is a cloud call that needs a MuAPI API key (entered in the browser, stored in localStorage). MuAPI bills per generation (https://muapi.ai/pricing, no free tier mentioned). Local inference exists only in the desktop app (sd.cpp for image models, Wan2GP needs CUDA/ROCm).

## Run

```sh
./install.sh        # npm install, next build, vite build, Electron
./install-local.sh  # stable-diffusion.cpp (leejet release, 48 MB) + SD 1.5 Q8 GGUF (1.76 GB) into local-ai/
./generate.sh       # INPUT="prompt"; PNG in out/
./start.sh          # web studio, http://localhost:8760
./desktop.sh        # desktop app; data in local-ai/electron-data, models in local-ai/desktop
./check.sh
```

`generate.sh` calls the engine directly with the arguments the app uses for SD 1.5; it does not go through the app. The model is not one of the app's catalog entries.

## Results (2026-12-08)

- Web studio: `/studio` and `/studio/image` return 200; `/` redirects. Its `/api/v1/*` proxy returns 403 from MuAPI without a key.
- Local generation on Metal worked, about 36 s for 512x512, 20 steps.
- Desktop app: processes start; the window was not inspected.
- Not tried: any MuAPI generation, the app's own model downloads (2.1 to 6.9 GB).

## Findings

- On macOS the desktop app's "download engine" fetches a binary built by this repo's author (`releases/download/v1.0.3-binaries/sd-cli-metal-macos-arm64.zip`), not the official stable-diffusion.cpp release, with no checksum. `install-local.sh` uses the official one.
- The README promotes a "no content filters" angle and MuAPI's paid white-label plans.
- Electron's postinstall silently left a half-extracted app on Node 26; `install.sh` falls back to extracting the checksummed cached zip.
