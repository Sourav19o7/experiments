import { openCamera } from './camera.js';
import { handSightings } from './figure.js';

async function inWorker() {
  const worker = new Worker('body-worker.js', { type: 'module' });
  let settle;
  await new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => (data.ready ? resolve() : reject(new Error(data.failed)));
    worker.onerror = (e) => reject(new Error(e.message || 'The body tracker could not load.'));
  }).catch((error) => { worker.terminate(); throw error; });
  worker.onmessage = ({ data }) => settle(data);
  return {
    detect: (video, now, wantPhones) => new Promise((resolve) => {
      settle = resolve;
      const frame = new VideoFrame(video);
      worker.postMessage({ frame, now, wantPhones }, [frame]);
    }),
    close: () => worker.terminate(),
  };
}

async function onThisThread() {
  const { loadBodyModel } = await import('./body-model.js');
  const detect = await loadBodyModel();
  return {
    detect: async (video, now, wantPhones) => ({ body: await detect(video, video.videoWidth, video.videoHeight, now, wantPhones) }),
    close() {},
  };
}

export async function startBodyTracker() {
  const { video, stop } = await openCamera(1280, 720);
  try {
    const model = await inWorker().catch((error) => {
      console.warn('Body tracking is running on the page itself:', error);
      return onThisThread();
    });
    let running = true;
    let phonesWanted = false;
    let latest = null;
    const pause = () => new Promise((resolve) => setTimeout(resolve, 4));
    (async () => {
      let lastFrame = -1;
      while (running) {
        if (video.readyState < 2 || video.currentTime === lastFrame) { await pause(); continue; }
        lastFrame = video.currentTime;
        try {
          const { body, lost } = await model.detect(video, performance.now(), phonesWanted);
          if (lost) throw new Error(lost);
          latest = body;
        } catch (error) {
          console.error(error);
          await pause();
        }
      }
    })();
    return {
      read(_now, wantPhones) {
        phonesWanted = wantPhones;
        const body = latest;
        latest = null;
        return body && { body, detections: handSightings(body), face: null };
      },
      stop() {
        running = false;
        stop();
        model.close();
      },
    };
  } catch (error) {
    stop();
    throw error;
  }
}
