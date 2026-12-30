import type { PoseLandmarker, PoseLandmarkerOptions } from '@mediapipe/tasks-vision';
import type { Poses } from './motion';

export type InferenceRequest =
  | { kind: 'open'; bundle: string; root: string; options: PoseLandmarkerOptions }
  | { kind: 'sample'; bitmap: ImageBitmap; timestamp: number };

export type InferenceResponse =
  { kind: 'ready' } | { kind: 'result'; people: Poses } | { kind: 'unavailable' };

let landmarker: PoseLandmarker;
const send = (event: InferenceResponse) => self.postMessage(event);

// The packaged WASM loader calls importScripts. Keep this a classic worker and
// dynamically import the local vision bundle only after a user activates a source.
self.onmessage = async ({ data }: MessageEvent<InferenceRequest>) => {
  try {
    if (data.kind === 'open') {
      const vision: typeof import('@mediapipe/tasks-vision') = await import(
        /* @vite-ignore */ data.bundle
      );
      const files = await vision.FilesetResolver.forVisionTasks(data.root);
      landmarker = await vision.PoseLandmarker.createFromOptions(files, data.options);
      send({ kind: 'ready' });
    } else {
      landmarker.detectForVideo(data.bitmap, data.timestamp, (result) => {
        send({ kind: 'result', people: result.landmarks });
      });
    }
  } catch {
    send({ kind: 'unavailable' });
  } finally {
    if (data.kind === 'sample') data.bitmap.close();
  }
};
