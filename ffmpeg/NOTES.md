# FFmpeg

Upstream: https://github.com/FFmpeg/FFmpeg

Clone: `FFmpeg/` (shallow)

## What it is

Audio and video conversion. See LICENSE.md in the clone.

Source: @laeshaai Instagram reel(s) Dgf0QbfJ_hI.

## How to run

```sh
./build.sh      # out-of-tree build into build/ (git fb33681, ~8 min, ~400 MB)
./check.sh
./demo.sh       # say -> ../whisper -> waveform MP4 with a soft subtitle track
INPUT=/path/to/file ./probe.sh
INPUT=/path/to/file ./convert.sh
```

Scripts use `build/ffmpeg` and fall back to the Homebrew `ffmpeg` (8.1.1) if it is missing.

## Results (2026-12-08, M4 Pro)

- Source build works with `--disable-doc --disable-ffplay`. `pkg-config` is not installed on this Mac, so no external libraries: no libx264, libmp3lame or libopus. H.264 uses `h264_videotoolbox`, audio uses the native AAC encoder.
- Demo output checked: 1280x720 H.264 + AAC + mov_text, 7.9 s; frame shows the waveform; subtitle track matches what was spoken.
- Neither this build nor Homebrew's has `drawtext` or libass, so subtitles are a selectable track and are not burned into the picture.
- `convert` tested on the demo MP4, a wav, and a 480p clip from `../yt-dlp`.
