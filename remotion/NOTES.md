# remotion

Upstream: https://github.com/remotion-dev/remotion

Clone: `remotion/` (shallow)

## What it is

Videos written in React. Remotion's own license; check it before company use.

Source: @laeshaai Instagram reel(s) Dgf0QbfJ_hI.

## Setup

The clone is not built. `app/` is a minimal project on the published packages (4.0.549, same version as the clone).

```sh
./setup.sh      # npm ci --ignore-scripts, then Remotion's headless Chrome (140 MB download)
./check.sh
INPUT="Your title" ./render.sh    # out/title.mp4
./studio.sh     # http://localhost:8710
```

## Results (2026-12-08)

- 150-frame 1280x720 H.264 render, about 440 KB; frames checked.
- Studio serves on 127.0.0.1:8710. It has no host option and by default listens on all interfaces, so `loopback.cjs` forces loopback. The "Network:" URL it prints is therefore not reachable.
- License (`remotion/LICENSE.md`): free for individuals, non-profits and for-profits with up to 3 employees; others need a company license.
