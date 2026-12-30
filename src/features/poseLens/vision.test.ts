import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { usePoseTracking } from './usePoseTracking';
import { observeVideo } from './vision';
import type { InferenceRequest, InferenceResponse } from './inference.worker';

class TestWorker {
  static latest: TestWorker;
  messages: InferenceRequest[] = [];
  constructor() {
    TestWorker.latest = this;
  }
  terminate = vi.fn();
  onmessage?: (event: MessageEvent<InferenceResponse>) => void;
  postMessage(message: InferenceRequest) {
    this.messages.push(message);
  }
  respond(data: InferenceResponse) {
    this.onmessage?.(new MessageEvent('message', { data }));
  }
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('모델이 준비되기 전에 종료해도 워커를 한 번만 해제한다', async () => {
  vi.stubGlobal('Worker', TestWorker);
  vi.stubGlobal('OffscreenCanvas', class {});
  vi.stubGlobal('createImageBitmap', vi.fn());
  const video = document.createElement('video');
  const status = vi.fn();
  const stop = observeVideo(video, vi.fn(), status, vi.fn());
  const worker = TestWorker.latest;
  stop();
  await Promise.resolve();
  await Promise.resolve();
  expect(worker.terminate).toHaveBeenCalledTimes(1);
  expect(status).not.toHaveBeenCalled();
});

it('창을 숨기면 모델과 분석을 내려놓고 다시 열 때 현재 영상만 새로 읽는다', async () => {
  vi.stubGlobal('Worker', TestWorker);
  vi.stubGlobal('OffscreenCanvas', class {});
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ close: vi.fn() }));
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  const target = document.createElement('video');
  Object.defineProperties(target, {
    readyState: { value: 3 },
    videoWidth: { value: 640 },
    videoHeight: { value: 480 },
    requestVideoFrameCallback: { value: vi.fn(() => 9) },
    cancelVideoFrameCallback: { value: vi.fn() },
  });
  const video = { current: target };
  const { result, rerender, unmount } = renderHook(
    ({ src }: { src: string | null }) => usePoseTracking(video, src, 'knee'),
    { initialProps: { src: 'blob:local' as string | null } },
  );
  const first = TestWorker.latest;
  await act(async () => first.respond({ kind: 'ready' }));
  await act(async () => first.respond({ kind: 'result', people: [] }));
  expect(result.current.motion?.t).toBe(0);
  hidden.mockReturnValue(true);
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(first.terminate).toHaveBeenCalledTimes(1);
  expect(result.current.motion).toBeNull();
  act(() => {
    window.dispatchEvent(new Event('pagehide'));
  });
  hidden.mockReturnValue(false);
  target.currentTime = 3.4;
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const second = TestWorker.latest;
  expect(second).not.toBe(first);
  act(() => {
    window.dispatchEvent(new Event('pageshow'));
  });
  expect(TestWorker.latest).toBe(second);
  await act(async () => second.respond({ kind: 'ready' }));
  await act(async () => second.respond({ kind: 'result', people: [] }));
  expect(result.current.motion?.t).toBe(3.4);
  rerender({ src: null });
  expect(result.current.motion).toBeNull();
  expect(second.terminate).toHaveBeenCalledTimes(1);
  unmount();
  expect(second.terminate).toHaveBeenCalledTimes(1);
});

it('한 번에 한 프레임만 전송하고 이동 또는 종료 전에 요청한 분석 결과는 버린다', async () => {
  vi.stubGlobal('Worker', TestWorker);
  vi.stubGlobal('OffscreenCanvas', class {});
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ close: vi.fn() }));
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  const target = document.createElement('video');
  Object.defineProperties(target, {
    readyState: { value: 3 },
    videoWidth: { value: 1280 },
    videoHeight: { value: 720 },
    requestVideoFrameCallback: { value: vi.fn(() => 9) },
    cancelVideoFrameCallback: { value: vi.fn() },
  });
  const frame = vi.fn();
  const status = vi.fn();
  const seek = vi.fn();
  const stop = observeVideo(target, frame, status, seek);
  const worker = TestWorker.latest;
  expect(worker.messages[0]).toMatchObject({ kind: 'open', root: '/models/pose/wasm' });
  worker.respond({ kind: 'ready' });
  await vi.waitFor(() => expect(worker.messages.length).toBe(2));
  expect(status).toHaveBeenCalledWith('worker');
  target.currentTime = 4;
  target.dispatchEvent(new Event('seeking'));
  target.dispatchEvent(new Event('seeked'));
  expect(seek).toHaveBeenCalledTimes(1);
  expect(worker.messages).toHaveLength(2);
  worker.respond({ kind: 'result', people: [] });
  await vi.waitFor(() => expect(worker.messages.length).toBe(3));
  expect(frame).not.toHaveBeenCalled();
  worker.respond({ kind: 'result', people: [] });
  await vi.waitFor(() =>
    expect(frame).toHaveBeenCalledWith({ t: 4, width: 1280, height: 720, people: [] }),
  );
  target.currentTime = 1;
  target.dispatchEvent(new Event('seeking'));
  target.dispatchEvent(new Event('seeked'));
  await vi.waitFor(() => expect(worker.messages.length).toBe(4));
  const messages = worker.messages.filter((m) => m.kind === 'sample');
  expect(messages[2].timestamp).toBeGreaterThan(messages[1].timestamp);
  stop();
  stop();
  worker.respond({ kind: 'result', people: [] });
  target.dispatchEvent(new Event('seeking'));
  expect(seek).toHaveBeenCalledTimes(2);
  expect(frame).toHaveBeenCalledTimes(1);
  expect(target.cancelVideoFrameCallback).toHaveBeenCalledWith(9);
  expect(worker.terminate).toHaveBeenCalledTimes(1);
});

it('재생 중 로컬 파일의 가까운 표시 시각만 남기고, 멈춤과 카메라에서는 재생 시계를 쓴다', async () => {
  vi.useFakeTimers();
  try {
    vi.stubGlobal('Worker', TestWorker);
    vi.stubGlobal('OffscreenCanvas', class {});
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ close: vi.fn() }));
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const target = document.createElement('video');
    let tick: VideoFrameRequestCallback = () => {};
    let paused = false;
    Object.defineProperties(target, {
      paused: { get: () => paused },
      readyState: { value: 3 },
      videoWidth: { value: 640 },
      videoHeight: { value: 480 },
      requestVideoFrameCallback: {
        value: (cb: VideoFrameRequestCallback) => {
          tick = cb;
          return 2;
        },
      },
      cancelVideoFrameCallback: { value: vi.fn() },
    });
    const frame = vi.fn();
    const stop = observeVideo(target, frame, vi.fn(), vi.fn());
    const worker = TestWorker.latest;
    worker.respond({ kind: 'ready' });
    await vi.advanceTimersByTimeAsync(2);
    worker.respond({ kind: 'result', people: [] });
    const read = async (time: number, mediaTime: number) => {
      await vi.advanceTimersByTimeAsync(110);
      target.currentTime = time;
      tick(performance.now(), {
        mediaTime,
        width: 640,
        height: 480,
        presentationTime: 0,
        expectedDisplayTime: 0,
        presentedFrames: 1,
      });
      await vi.advanceTimersByTimeAsync(2);
      worker.respond({ kind: 'result', people: [] });
      await vi.advanceTimersByTimeAsync(1);
      return frame.mock.calls.at(-1)?.[0];
    };
    expect(await read(1.04, 1)).toMatchObject({ t: 1.04, presentedAt: 1 });
    expect((await read(1.21, 0.5)).presentedAt).toBeUndefined();
    paused = true;
    expect((await read(1.43, 1.4)).presentedAt).toBeUndefined();
    paused = false;
    Object.defineProperty(target, 'srcObject', { value: {} });
    expect((await read(1.53, 1.5)).presentedAt).toBeUndefined();
    stop();
  } finally {
    vi.useRealTimers();
  }
});

it('화면이 멎거나 늦은 추론은 비우고, 재개된 프레임만 다시 연결한다', async () => {
  vi.useFakeTimers();
  try {
    vi.stubGlobal('Worker', TestWorker);
    vi.stubGlobal('OffscreenCanvas', class {});
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ close: vi.fn() }));
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const target = document.createElement('video');
    let paused = false;
    let tick = () => {};
    Object.defineProperties(target, {
      paused: { get: () => paused },
      readyState: { value: 3 },
      videoWidth: { value: 640 },
      videoHeight: { value: 480 },
      requestVideoFrameCallback: {
        value: vi.fn((cb: () => void) => {
          tick = cb;
          return 1;
        }),
      },
      cancelVideoFrameCallback: { value: vi.fn() },
    });
    const frame = vi.fn();
    const broken = vi.fn();
    const stop = observeVideo(target, frame, vi.fn(), vi.fn(), broken);
    const worker = TestWorker.latest;
    worker.respond({ kind: 'ready' });
    await vi.advanceTimersByTimeAsync(2);
    worker.respond({ kind: 'result', people: [] });
    await vi.advanceTimersByTimeAsync(680);
    expect(frame).toHaveBeenCalledTimes(1);
    expect(broken).toHaveBeenCalledTimes(1);

    target.currentTime = 2;
    tick();
    await vi.advanceTimersByTimeAsync(1);
    target.currentTime = 2.6;
    worker.respond({ kind: 'result', people: [] });
    await vi.advanceTimersByTimeAsync(120);
    expect(frame).toHaveBeenCalledTimes(1);
    tick();
    await vi.advanceTimersByTimeAsync(1);
    worker.respond({ kind: 'result', people: [] });
    await vi.advanceTimersByTimeAsync(2);
    expect(frame).toHaveBeenLastCalledWith(expect.objectContaining({ t: 2.6 }));
    paused = true;
    target.dispatchEvent(new Event('pause'));
    await vi.advanceTimersByTimeAsync(1000);
    expect(broken).toHaveBeenCalledTimes(1);
    stop();
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});
