# yt-dlp

Upstream: https://github.com/yt-dlp/yt-dlp

Clone: `yt-dlp/` (shallow)

## What it is

Video downloader. See LICENSE in the clone.

Source: @laeshaai Instagram reel(s) Dgf0QbfJ_hI.

## Setup

```sh
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python -e './yt-dlp[default]'   # runs the clone's own code
```

## How to run

```sh
./check.sh
INPUT=<url> ./info.sh
INPUT=<url> ./download.sh clip|full|audio    # outputs in out/
```

`ytdlp.sh` passes `--ignore-config` and `--js-runtimes node`: YouTube needs a JavaScript runtime and only deno is enabled by default.

## Results (2026-12-08, yt-dlp 2026.12.06)

- Test video: Big Buck Bunny by the Blender Foundation, https://www.youtube.com/watch?v=aqz-KE-bpKQ (reports "Creative Commons Attribution license").
- 20 s clip: 854x480 H.264 + AAC, 1.6 MB. Full film: 60 MB. MP3: 9 MB, 634 s.
- Wikimedia Commons details lookup also works.
- `WARNING: Unknown codec iamf...` from YouTube is harmless.
- Use only on videos you are allowed to download (Creative Commons, public domain, your own).
