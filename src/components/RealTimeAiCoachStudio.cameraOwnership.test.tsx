import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { INITIAL_EXERCISES } from '../data/pilatesCatalog';
import { RealTimeAiCoachStudio } from './RealTimeAiCoachStudio';

function requestStream() {
  let resolve!: (stream: MediaStream) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<MediaStream>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  const stop = vi.fn();
  const stream = { getTracks: () => [{ stop }] } as unknown as MediaStream;
  return { promise, resolve: () => resolve(stream), reject, stop };
}

function selectMode(mode: 'camera' | 'recorded' | 'simulator') {
  fireEvent.click(screen.getByTestId(`ai-coach-mode-${mode}`));
}

function installCamera(getUserMedia: () => Promise<MediaStream>) {
  const descriptor = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices');
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia },
  });
  return () => {
    if (descriptor) Object.defineProperty(navigator, 'mediaDevices', descriptor);
    else Reflect.deleteProperty(navigator, 'mediaDevices');
  };
}

let restoreCamera = () => {};

afterEach(() => {
  restoreCamera();
  vi.restoreAllMocks();
});

describe('자세 코치 카메라 소유권', () => {
  it.each(['recorded', 'simulator'] as const)('%s 모드로 바꾼 뒤 도착한 스트림은 바로 정리한다', async (mode) => {
    const request = requestStream();
    restoreCamera = installCamera(() => request.promise);
    render(<RealTimeAiCoachStudio initialExercise={INITIAL_EXERCISES[0]} />);
    selectMode('camera');
    selectMode(mode);
    await act(async () => request.resolve());
    expect(request.stop).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId(`ai-coach-mode-${mode}`)).toHaveAttribute('aria-pressed', 'true');
  });

  it('화면을 닫은 뒤 도착한 스트림은 바로 정리한다', async () => {
    const request = requestStream();
    restoreCamera = installCamera(() => request.promise);
    const view = render(<RealTimeAiCoachStudio initialExercise={INITIAL_EXERCISES[0]} />);
    selectMode('camera');
    view.unmount();
    await act(async () => request.resolve());
    expect(request.stop).toHaveBeenCalledTimes(1);
  });

  it('이전 권한 거부가 새 카메라 요청을 취소하거나 모드를 바꾸지 않는다', async () => {
    const first = requestStream();
    const second = requestStream();
    restoreCamera = installCamera(vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise));
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    const view = render(<RealTimeAiCoachStudio initialExercise={INITIAL_EXERCISES[0]} />);
    selectMode('camera');
    selectMode('simulator');
    selectMode('camera');
    await act(async () => first.reject(new Error('permission denied')));
    expect(screen.getByTestId('ai-coach-mode-camera')).toHaveAttribute('aria-pressed', 'true');
    await act(async () => second.resolve());
    expect(second.stop).not.toHaveBeenCalled();
    view.unmount();
    expect(second.stop).toHaveBeenCalledTimes(1);
  });
});
