# whisper

Upstream: https://github.com/openai/whisper

Clone: `whisper/` (shallow)

## What it is

Speech-to-text. MIT.

Source: @laeshaai Instagram reel(s) Dgf0QbfJ_hI.

## Setup

```sh
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python -e ./whisper
```

The `base` model (139 MB) downloads to `models/` on first use. Needs `ffmpeg` on PATH.

## How to run

```sh
./check.sh
INPUT="text to speak" ./demo.sh          # say -> whisper
INPUT=/path/to/audio ./transcribe.sh     # outputs in out/
WHISPER_MODEL=small ./transcribe.sh      # other model sizes
```

`run-whisper.sh <file>` is also used by `../ffmpeg` and `../omnivoice` (`WHISPER_OUT` sets the output folder).

## Results (2026-12-08)

- `say` speech transcribed correctly on CPU with `base`, language auto-detected; also from an MP4 with a space in its path.
- From a script here, `python -c 'import whisper'` picks up the `whisper/` clone folder instead of the package; use `python -P`.
