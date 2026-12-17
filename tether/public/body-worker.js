import { loadBodyModel } from './body-model.js';

const ready = loadBodyModel();
ready.then(() => postMessage({ ready: true }), (error) => postMessage({ failed: String(error?.message ?? error) }));

onmessage = async ({ data: { frame, now, wantPhones } }) => {
  try {
    const detect = await ready;
    postMessage({ body: await detect(frame, frame.displayWidth, frame.displayHeight, now, wantPhones) });
  } catch (error) {
    postMessage({ lost: String(error?.message ?? error) });
  } finally {
    frame.close();
  }
};
