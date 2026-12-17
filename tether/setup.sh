#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
npm ci --ignore-scripts --no-audit --no-fund || exit 1

mkdir -p models
base=https://storage.googleapis.com/mediapipe-models
fetch() {
  [ -s "models/$1" ] || curl -fsSL -o "models/$1" "$base/$2/float16/1/$1" || exit 1
  echo "$3  models/$1" | shasum -a 256 -c - || { rm -f "models/$1"; exit 1; }
}
fetch hand_landmarker.task hand_landmarker/hand_landmarker fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1
fetch blaze_face_short_range.tflite face_detector/blaze_face_short_range b4578f35940bf5a1a655214a1cce5cab13eba73c1297cd78e1a04c2380b0152f
fetch holistic_landmarker.task holistic_landmarker/holistic_landmarker e2dab61191e2dcd0a15f943d8e3ed1dce13c82dfa597b9dd39f562975a50c3f8
fetch efficientdet_lite0.tflite object_detector/efficientdet_lite0 4b59100025bea1235a84c1038879a6cccc9f6c49f5e41144e91e74d99e780993

app="airpods/Tether AirPods.app"
mkdir -p "$app/Contents/MacOS"
cp airpods/Info.plist "$app/Contents/Info.plist"
swiftc -O airpods/main.swift -o "$app/Contents/MacOS/TetherAirPods" || exit 1
codesign --force --sign - "$app" || exit 1
echo "ready: run ./start.sh"
