import { FaceDetector, FilesetResolver, HandLandmarker, ObjectDetector } from '/vendor/vision/vision_bundle.mjs';
import { openCamera } from './camera.js';
import { PHONE_LENGTH, TAN_HALF_FOV, addPhoneSighting } from './space.js';

const EYE_GAP = 0.063;

const spread = (points, sx, sy) => {
  const cx = points.reduce((s, p) => s + p.x * sx, 0) / points.length;
  const cy = points.reduce((s, p) => s + p.y * sy, 0) / points.length;
  return Math.sqrt(points.reduce((s, p) => s + (p.x * sx - cx) ** 2 + (p.y * sy - cy) ** 2, 0) / points.length);
};

export async function startTracker() {
  const { video, stop: stopStream } = await openCamera(960, 540);
  try {
    const files = await FilesetResolver.forVisionTasks('/vendor/vision/wasm');
    const options = (name, extra) => ({
      baseOptions: { modelAssetPath: `/models/${name}`, delegate: 'GPU' }, runningMode: 'VIDEO', ...extra,
    });
    const [hands, faces, objects] = await Promise.all([
      HandLandmarker.createFromOptions(files, options('hand_landmarker.task', {
        numHands: 4, minHandDetectionConfidence: 0.4, minHandPresenceConfidence: 0.4, minTrackingConfidence: 0.4,
      })),
      FaceDetector.createFromOptions(files, options('blaze_face_short_range.tflite')),
      ObjectDetector.createFromOptions(files, options('efficientdet_lite0.tflite', {
        categoryAllowlist: ['cell phone', 'remote'], scoreThreshold: 0.3, maxResults: 4,
      })),
    ]);

    let lastFrame = -1;
    let count = 0;
    let phoneBoxes = [];
    let face = null;

    function read(now, wantFace) {
      if (video.readyState < 2 || video.currentTime === lastFrame) return null;
      lastFrame = video.currentTime;
      count++;
      const w = video.videoWidth;
      const h = video.videoHeight;
      const aspect = w / h;
      const focal = w / 2 / TAN_HALF_FOV;
      const mirrored = (px, py) => ({ x: 1 - (2 * px) / w, y: 1 - (2 * py) / h, aspect });

      if (count % 4 === 0) {
        phoneBoxes = objects.detectForVideo(video, now).detections.map(({ boundingBox: b }) => ({
          ...mirrored(b.originX + b.width / 2, b.originY + b.height / 2),
          d: (focal * PHONE_LENGTH) / Math.max(b.width, b.height),
        }));
      }
      if (wantFace && count % 2 === 1) {
        const found = faces.detectForVideo(video, now).detections[0];
        face = found ? readFace(found.keypoints, w, h, focal, mirrored) : null;
      }

      const found = hands.detectForVideo(video, now);
      const detections = found.landmarks.map((marks, i) => {
        const centre = [0, 5, 9, 13, 17].map((k) => marks[k]);
        const px = (centre.reduce((s, p) => s + p.x, 0) / 5) * w;
        const py = (centre.reduce((s, p) => s + p.y, 0) / 5) * h;
        return {
          ...mirrored(px, py),
          d: (focal * spread(found.worldLandmarks[i], 1, 1)) / Math.max(1, spread(marks, w, h)),
          phoneLike: 0,
        };
      });
      for (const box of phoneBoxes) addPhoneSighting(detections, box);
      return { detections, face: wantFace ? face : null };
    }

    return {
      read,
      stop() {
        stopStream();
        for (const model of [hands, faces, objects]) model.close();
      },
    };
  } catch (error) {
    stopStream();
    throw error;
  }
}

function readFace(keys, w, h, focal, mirrored) {
  const at = (k) => ({ x: k.x * w, y: k.y * h });
  const [eyeA, eyeB] = [at(keys[0]), at(keys[1])];
  const ears = [at(keys[4]), at(keys[5])].map((p) => mirrored(p.x, p.y)).sort((a, b) => a.x - b.x);
  const gap = Math.hypot(eyeA.x - eyeB.x, eyeA.y - eyeB.y);
  return { left: ears[0], right: ears[1], d: (focal * EYE_GAP) / Math.max(4, gap) };
}
