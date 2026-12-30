import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCoachMedia } from './useCoachMedia';

const originalDevices = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices');

function install(getUserMedia: (options: MediaStreamConstraints) => Promise<MediaStream>) {
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
}

function fakeSource() {
  const track = Object.assign(new EventTarget(), { stop: vi.fn() });
  const stream = { getTracks: () => [track] } as unknown as MediaStream;
  return { stream, track };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (originalDevices) Object.defineProperty(navigator, 'mediaDevices', originalDevices);
  else Reflect.deleteProperty(navigator, 'mediaDevices');
});

describe('로컬 영상의 소유권', () => {
  it('요청 전에는 카메라를 열지 않고, 카메라가 끊기면 소유한 트랙을 정리한다', async () => {
    const { track, stream } = fakeSource();
    const request = vi.fn().mockResolvedValue(stream);
    install(request);
    const hook = renderHook(() => useCoachMedia(vi.fn()));
    expect(request).not.toHaveBeenCalled();
    await act(() => hook.result.current.start());
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ audio: false }));
    expect(hook.result.current.camera.stream).toBe(stream);
    act(() => {
      track.dispatchEvent(new Event('ended'));
    });
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(hook.result.current.camera.stream).toBeNull();
    expect(hook.result.current.error).toContain('끊겼습니다');
    hook.unmount();
    expect(track.stop).toHaveBeenCalledTimes(1);
  });

  it('화면 전환으로 정지하고 다시 켜면 새 세션을 연다', async () => {
    const a = fakeSource();
    const b = fakeSource();
    install(vi.fn().mockResolvedValueOnce(a.stream).mockResolvedValueOnce(b.stream));
    const hook = renderHook(() => useCoachMedia(vi.fn()));
    await act(() => hook.result.current.start());
    const first = hook.result.current.camera.id;
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(a.track.stop).toHaveBeenCalledTimes(1);
    expect(hook.result.current.camera.stream).toBeNull();
    expect(hook.result.current.camera.id).toBe(first);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    await act(() => hook.result.current.start('environment'));
    expect(hook.result.current.camera.id).toBeGreaterThan(first);
    act(() => {
      a.track.dispatchEvent(new Event('ended'));
    });
    expect(hook.result.current.camera.stream).toBe(b.stream);
    hook.unmount();
    expect(b.track.stop).toHaveBeenCalledTimes(1);
  });

  it('권한 거부 안내만 보이고 추정이나 저장으로 넘어가지 않는다', async () => {
    const review = vi.fn();
    install(vi.fn().mockRejectedValue(new DOMException('Denied', 'NotAllowedError')));
    const hook = renderHook(() => useCoachMedia(review));
    await act(() => hook.result.current.start());
    expect(hook.result.current.error).toContain('권한');
    expect(hook.result.current.camera.stream).toBeNull();
    expect(hook.result.current.requesting).toBe(false);
    expect(review).not.toHaveBeenCalled();
  });

  it('영상 교체, 닫기와 화면 종료 시 각 URL을 한 번만 회수한다', () => {
    const create = vi
      .fn()
      .mockReturnValueOnce('blob:first')
      .mockReturnValueOnce('blob:next')
      .mockReturnValueOnce('blob:last');
    const revoke = vi.fn();
    vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: revoke });
    const review = vi.fn();
    const hook = renderHook(() => useCoachMedia(review));
    const clip = new Blob(['local'], { type: 'video/webm' });
    act(() => hook.result.current.playClip(new Blob(['bad'], { type: 'text/plain' })));
    expect(create).not.toHaveBeenCalled();
    expect(review).not.toHaveBeenCalled();
    act(() => hook.result.current.playClip(clip));
    act(() => hook.result.current.playClip(new Blob([], { type: 'video/mp4' })));
    expect(hook.result.current.clip?.url).toBe('blob:first');
    expect(revoke).not.toHaveBeenCalled();
    act(() => hook.result.current.playClip(clip));
    act(() => hook.result.current.discard());
    act(() => hook.result.current.playClip(clip));
    hook.unmount();
    expect(revoke.mock.calls).toEqual([['blob:first'], ['blob:next'], ['blob:last']]);
    expect(review).toHaveBeenCalledTimes(3);
  });
});
