#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
[ -d node_modules/three ] && [ -s models/hand_landmarker.task ] && [ -s models/holistic_landmarker.task ] || { echo "not installed: run setup"; exit 1; }
[ -s public/body.bin ] && [ -s public/body.json ] || { echo "body skin missing: see Rebuilding the skin in NOTES.md"; exit 1; }
[ -x "airpods/Tether AirPods.app/Contents/MacOS/TetherAirPods" ] || { echo "AirPods helper not built: run setup"; exit 1; }
node --test >/dev/null 2>&1 || { echo "tests fail: run node --test"; exit 1; }
echo "libraries, vision models and AirPods helper present; spatial, body, space and power tests pass"
