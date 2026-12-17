import { FilesetResolver, HolisticLandmarker, ObjectDetector } from '/vendor/vision/vision_bundle.mjs';

const pack = (points, fourth) => {
  if (!points?.length) return null;
  const size = fourth ? 4 : 3;
  const out = new Float32Array(points.length * size);
  points.forEach((p, i) => {
    out.set([p.x, p.y, p.z], i * size);
    if (fourth) out[i * 4 + 3] = p[fourth] ?? 0;
  });
  return out;
};

export async function loadBodyModel() {
  const files = await FilesetResolver.forVisionTasks('/vendor/vision/wasm', true);
  // The wasm loader hands itself over only when first imported, so a second model needs it under another address.
  const separateFiles = { ...files, wasmLoaderPath: `${files.wasmLoaderPath}?phones` };
  const base = (name) => ({ baseOptions: { modelAssetPath: `/models/${name}`, delegate: 'GPU' }, runningMode: 'VIDEO' });
  const person = await HolisticLandmarker.createFromOptions(files, base('holistic_landmarker.task'));
  let phones = null;
  let loading = null;
  let boxes = [];
  let count = 0;

  return async function detect(frame, width, height, now, wantPhones) {
    const found = person.detectForVideo(frame, now);
    if (wantPhones && count++ % 6 === 0) {
      loading ??= ObjectDetector.createFromOptions(separateFiles, {
        ...base('efficientdet_lite0.tflite'), categoryAllowlist: ['cell phone', 'remote'], scoreThreshold: 0.3, maxResults: 4,
      }).then((found) => { phones = found; }, (error) => console.error('Phones can only be matched by their motion:', error));
      boxes = (phones?.detectForVideo(frame, now).detections ?? []).map(({ boundingBox: b }) => [
        (b.originX + b.width / 2) / width, (b.originY + b.height / 2) / height, Math.max(b.width, b.height) / width,
      ]);
    } else if (!wantPhones) boxes = [];
    return {
      width, height, now, boxes,
      pose: pack(found.poseLandmarks[0], 'visibility'),
      world: pack(found.poseWorldLandmarks[0]),
      face: pack(found.faceLandmarks[0]),
      hands: [pack(found.leftHandLandmarks[0]), pack(found.rightHandLandmarks[0])],
      handsWorld: [pack(found.leftHandWorldLandmarks[0]), pack(found.rightHandWorldLandmarks[0])],
    };
  };
}
