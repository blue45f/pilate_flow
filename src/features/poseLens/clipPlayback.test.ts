import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  alignedTime,
  beginning,
  correctDrift,
  sectionFor,
  usableSpan,
  wholeClip,
} from './clipTimeline';
import { useClipPlayback } from './useClipPlayback';
import * as frames from './frameNavigation';

function movie(duration: number) {
  const video = document.createElement('video');
  let paused = true;
  Object.defineProperties(video, {
    readyState: { value: 3 },
    duration: { value: duration },
    paused: { get: () => paused },
    play: {
      value: vi.fn(async () => {
        paused = false;
      }),
    },
    pause: {
      value: vi.fn(() => {
        paused = true;
      }),
    },
  });
  return video;
}

function clocks() {
  const scheduled = new Map<number, FrameRequestCallback>();
  let count = 0;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    scheduled.set(++count, cb);
    return count;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => scheduled.delete(id));
  const tick = async () => {
    const current = Array.from(scheduled.values());
    scheduled.clear();
    await act(async () => {
      current.forEach((cb) => cb(0));
    });
  };
  return { scheduled, tick };
}

function setup() {
  const primary = movie(8);
  const follower = movie(12);
  const clip = { url: 'blob:main' };
  const error = vi.fn();
  const clear = vi.fn();
  const revokeObjectURL = vi.fn();
  const createObjectURL = vi.fn().mockReturnValueOnce('blob:b').mockReturnValueOnce('blob:c');
  vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
  const clock = clocks();
  const hook = renderHook(() => useClipPlayback(clip, clear, error));
  hook.result.current.video.current = primary;
  act(() => hook.result.current.metadata(primary));
  const pair = () => {
    hook.result.current.other.current = follower;
    act(() =>
      hook.result.current.replaceComparison(new File(['b'], 'b.mp4', { type: 'video/mp4' })),
    );
    act(() => hook.result.current.metadataB(follower));
  };
  return { ...hook, ...clock, primary, follower, pair, error, revokeObjectURL, createObjectURL };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('원본 영상 시각을 맞추는 두 가지 방식', () => {
  const length = { a: 8, b: 12 };

  it('시작 장면만 정하면 같은 속도로 더 짧은 쪽 끝까지 본다', () => {
    const section = sectionFor(length, { start: { a: 2, b: 8 } }, true);
    expect(section).toEqual({ start: { a: 2, b: 8 }, end: { a: 6, b: 12 }, ratio: 1 });
    expect(alignedTime(section, 4, 12)).toBe(10);
    expect(alignedTime(section, 7, 12)).toBe(12);
    expect(sectionFor(length, wholeClip, false).end.a).toBe(8);
  });

  it('두 기준점을 정하면 길이가 다른 구간의 중간과 끝이 일치한다', () => {
    const start = { a: 0.5, b: 2 };
    const end = { a: 2.5, b: 7 };
    const section = sectionFor(length, { start, end }, true);
    expect(section.ratio).toBe(2.5);
    expect(alignedTime(section, 1.5, 12)).toBe(4.5);
    expect(alignedTime(section, 2.5, 12)).toBe(7);
    expect(usableSpan(start, end, true)).toBe(true);
    expect(usableSpan(start, { a: 2, b: 0 }, true)).toBe(false);
    expect(usableSpan(start, { a: 2, b: 0 }, false)).toBe(true);
    expect(usableSpan(start, { a: 0.52, b: 8 }, true)).toBe(false);
    expect(usableSpan(start, { a: 0.65, b: 2.15 }, true)).toBe(true);
  });

  it('큰 시차는 즉시 고치고 작은 차이는 추적을 끊지 않고 속도로 조정한다', () => {
    const follower = movie(12);
    const section = sectionFor(length, { start: beginning, end: { a: 3, b: 6 } }, true);
    correctDrift(follower, section, 2, 0.25);
    expect(follower.currentTime).toBe(4);
    expect(follower.playbackRate).toBe(0.5);
    follower.currentTime = 3.95;
    correctDrift(follower, section, 2, 0.25);
    expect(follower.currentTime).toBe(3.95);
    expect(follower.playbackRate).toBeGreaterThan(0.5);
    const stretched = sectionFor(length, { start: beginning, end: { a: 0.2, b: 10 } }, true);
    correctDrift(follower, stretched, 0.1, 1);
    expect(follower.currentTime).toBe(5);
  });
});

describe('기준 구간과 멈춘 장면', () => {
  it('직접 정한 구간에 맞춰 두 영상을 멈췄을 때만 영상 간 차이를 표시할 수 있다', async () => {
    const { result, pair, primary, follower, unmount } = setup();
    pair();
    expect(result.current.alignedPause).toBe(false);
    act(() => result.current.seek(1));
    act(() => result.current.seekOther(2));
    expect(result.current.alignedPause).toBe(false);
    act(() => result.current.mark('start'));
    expect(result.current.alignedPause).toBe(true);
    act(() => result.current.seek(0.5));
    expect(result.current.alignedPause).toBe(false);
    act(() => result.current.seek(2));
    expect(result.current.alignedPause).toBe(true);
    await act(() => result.current.toggle());
    expect(result.current.alignedPause).toBe(false);
    primary.currentTime = 2.3;
    await act(() => result.current.toggle());
    expect(result.current.alignedPause).toBe(true);
    expect(follower.currentTime).toBeCloseTo(3.3);
    act(() => result.current.seekOther(3));
    expect(result.current.alignedPause).toBe(false);
    act(() => result.current.reset());
    expect(result.current.alignedPause).toBe(false);
    unmount();
  });

  it('자동으로 찾은 각 영상의 시작·전환·복귀 시각을 함께 보되 직접 맞춘 구간은 유지한다', async () => {
    const { result, pair, primary, follower, unmount } = setup();
    pair();
    act(() => result.current.seekMoments(1, 2));
    act(() => result.current.mark('start'));
    act(() => result.current.seekMoments(4, 6));
    act(() => result.current.mark('end'));
    const manual = result.current.section;
    await act(() => result.current.toggle());
    act(() => result.current.seekMoments(2.03, 3.87));
    expect(primary.paused && follower.paused).toBe(true);
    expect([primary.currentTime, follower.currentTime]).toEqual([2.03, 3.87]);
    expect([result.current.cursor, result.current.cursorB]).toEqual([2.03, 3.87]);
    expect(result.current.section).toEqual(manual);
    expect(result.current.alignedPause).toBe(false);
    await act(() => result.current.toggle());
    expect(follower.currentTime).toBeCloseTo(2 + (1.03 * 4) / 3);
    act(() => result.current.seekMoments(undefined, 7));
    expect([primary.currentTime, follower.currentTime]).toEqual([2.03, 7]);
    act(() => result.current.seekMoments(1.5, undefined));
    expect([primary.currentTime, follower.currentTime]).toEqual([1.5, 7]);
    expect(result.current.section).toEqual(manual);
    expect(result.current.adjusted).toBe(false);
    unmount();
  });

  it('활성 시간 막대에만 이전 또는 다음 프레임을 적용하고 B를 따로 맞출 수 있다', async () => {
    const { result, pair, primary, follower, unmount } = setup();
    vi.stubGlobal('VideoFrame', class {});
    const target = vi
      .spyOn(frames, 'stepTarget')
      .mockResolvedValueOnce(1.041)
      .mockResolvedValueOnce(1.005);
    pair();
    act(() => result.current.seek(1));
    await act(() => result.current.step(1));
    expect(target).toHaveBeenCalledWith(primary, 1, 8, expect.any(AbortSignal));
    expect([primary.currentTime, follower.currentTime]).toEqual([1.041, 1.041]);
    act(() => result.current.focusTrack('b'));
    await act(() => result.current.step(-1));
    expect(target).toHaveBeenLastCalledWith(follower, -1, 12, expect.any(AbortSignal));
    expect([primary.currentTime, follower.currentTime]).toEqual([1.041, 1.005]);
    expect(result.current.adjusted).toBe(true);
    expect(result.current.pauses).toEqual([]);
    unmount();
  });

  it('영상마다 프레임 시각을 따로 확인하고 실패한 쪽만 0.2초 이동으로 바꾼다', async () => {
    const { result, pair, primary, follower, unmount } = setup();
    vi.stubGlobal('VideoFrame', class {});
    const target = vi.spyOn(frames, 'stepTarget').mockResolvedValue(null);
    pair();
    act(() => result.current.seekOther(0.3));
    await act(() => result.current.step(-1));
    expect(result.current.canStepFrame).toBe(false);
    expect(result.current.stepNotice).toContain('0.2초');
    expect(follower.currentTime).toBe(0.3);
    await act(() => result.current.step(-1));
    expect(follower.currentTime).toBeCloseTo(0.1);
    expect(target).toHaveBeenCalledTimes(1);
    expect(primary.currentTime).toBe(0);
    act(() => result.current.focusTrack('a'));
    expect(result.current.canStepFrame).toBe(true);
    act(() => result.current.replaceComparison(new File(['c'], 'c.mp4', { type: 'video/mp4' })));
    act(() => result.current.focusTrack('b'));
    expect(result.current.canStepFrame).toBe(true);
    unmount();
  });

  it.each(['seek', 'play', 'change', 'hidden', 'close'] as const)(
    '시간 탐색 중 %s 동작이 끼어들면 취소하고 늦은 응답을 버린다',
    async (mode) => {
      const { result, primary, pair, unmount } = setup();
      vi.stubGlobal('VideoFrame', class {});
      let finish: (time: number) => void = () => {};
      const target = vi.spyOn(frames, 'stepTarget').mockImplementation(
        () =>
          new Promise<number>((resolve) => {
            finish = resolve;
          }),
      );
      pair();
      act(() => result.current.seek(1));
      act(() => {
        void result.current.step(1);
      });
      expect(result.current.stepping).toBe(true);
      const signal = target.mock.calls[0][3];
      if (mode === 'seek') act(() => result.current.seek(2));
      if (mode === 'play') await act(() => result.current.toggle());
      if (mode === 'change') act(() => result.current.replaceComparison());
      if (mode === 'hidden')
        act(() => {
          window.dispatchEvent(new Event('pagehide'));
        });
      if (mode === 'close') unmount();
      expect(signal.aborted).toBe(true);
      await act(async () => finish(1.04));
      expect(primary.currentTime).toBe(mode === 'seek' ? 2 : 1);
      if (mode !== 'close') {
        expect(result.current.stepping).toBe(false);
        unmount();
      }
    },
  );

  it('직접 멈춘 시점만 묶어 두고 영상 교체 시 비운다', async () => {
    const { result, primary, pair, unmount } = setup();
    for (const position of [1.3, 2.1, 1.32]) {
      await act(() => result.current.toggle());
      primary.currentTime = position;
      await act(() => result.current.toggle());
    }
    act(() => result.current.mark('start'));
    act(() => result.current.seek(3));
    act(() => result.current.mark('end'));
    expect(result.current.pauses).toEqual([
      { time: 1.32, visits: 2 },
      { time: 2.1, visits: 1 },
    ]);
    pair();
    expect(result.current.pauses).toEqual([]);
    unmount();
  });
});

describe('두 영상의 제어와 정리', () => {
  it('끝점 선택 후 처음으로 돌아가며, 느리게 재생해도 두 영상의 구간을 함께 반복한다', async () => {
    const { result, primary, follower, pair, tick, scheduled, unmount } = setup();
    pair();
    act(() => result.current.seek(1));
    act(() => result.current.seekOther(2));
    act(() => result.current.mark('start'));
    act(() => result.current.seek(3));
    expect(follower.currentTime).toBe(4);
    act(() => result.current.seekOther(6));
    act(() => result.current.mark('end'));
    expect([primary.currentTime, follower.currentTime]).toEqual([1, 2]);
    act(() => {
      result.current.setLoop(true);
      result.current.setSpeed(0.25);
    });
    await act(() => result.current.toggle());
    expect([primary.playbackRate, follower.playbackRate]).toEqual([0.25, 0.5]);
    expect(scheduled.size).toBe(1);
    primary.currentTime = 3.05;
    follower.currentTime = 6.02;
    await tick();
    expect([primary.currentTime, follower.currentTime]).toEqual([1, 2]);
    expect(result.current.playing).toBe(true);
    act(() => result.current.setLoop(false));
    primary.currentTime = 3.05;
    await tick();
    expect(result.current.playing).toBe(false);
    expect([primary.currentTime, follower.currentTime]).toEqual([3, 6]);
    expect([primary.paused, follower.paused]).toEqual([true, true]);
    expect(scheduled.size).toBe(0);
    unmount();
  });

  it('직접 맞춘 장면에서 시작하고 창을 숨기거나 닫으면 두 영상의 재생을 정지한다', async () => {
    const { result, primary, follower, pair, scheduled, revokeObjectURL, unmount } = setup();
    pair();
    act(() => result.current.seek(0.5));
    act(() => result.current.seekOther(3.5));
    await act(() => result.current.toggle());
    expect(result.current.section.start).toEqual({ a: 0.5, b: 3.5 });
    expect([primary.paused, follower.paused]).toEqual([false, false]);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect([primary.paused, follower.paused]).toEqual([true, true]);
    expect(scheduled.size).toBe(0);
    unmount();
    expect(revokeObjectURL.mock.calls).toEqual([['blob:b']]);
  });

  it('B의 시점을 먼저 선택해도 A를 움직일 때 B가 따라가지 않는다', async () => {
    const { result, primary, follower, pair, unmount } = setup();
    pair();
    act(() => result.current.seekOther(4.5));
    act(() => result.current.seek(1.2));
    expect([primary.currentTime, follower.currentTime]).toEqual([1.2, 4.5]);
    act(() => result.current.mark('start'));
    act(() => result.current.seekOther(6.5));
    act(() => result.current.seek(2.2));
    act(() => result.current.mark('end'));
    expect(result.current.section.ratio).toBeCloseTo(2);
    await act(() => result.current.toggle());
    expect(follower.playbackRate).toBeCloseTo(2);
    unmount();
  });

  it('길이를 모르는 비교 영상은 해제하고 원본은 계속 볼 수 있다', () => {
    const { result, pair, unmount, revokeObjectURL } = setup();
    pair();
    const invalid = movie(Infinity);
    act(() => result.current.metadataB(invalid));
    expect(result.current.hint).toContain('길이');
    expect(result.current.comparison).toBe('');
    expect(result.current.canPlay).toBe(true);
    expect(revokeObjectURL.mock.calls).toEqual([['blob:b']]);
    unmount();
  });

  it('너무 느려 장면 단위로 맞추던 영상도 속도를 올리면 연속 재생한다', async () => {
    const { result, pair, follower, tick, unmount } = setup();
    pair();
    act(() => result.current.seek(5));
    act(() => result.current.seekOther(1));
    act(() => result.current.mark('end'));
    act(() => result.current.setSpeed(0.25));
    await act(() => result.current.toggle());
    expect(follower.paused).toBe(true);
    act(() => result.current.setSpeed(1));
    await tick();
    expect(follower.paused).toBe(false);
    expect(follower.playbackRate).toBeCloseTo(0.2);
    unmount();
  });

  it('영상을 바꾸면 기존 B만 정리하고 잘못된 파일로 A를 잃지 않는다', () => {
    const { result, primary, pair, createObjectURL, revokeObjectURL, unmount } = setup();
    pair();
    act(() => result.current.seek(3));
    act(() =>
      result.current.replaceComparison(new File(['bad'], 'bad.txt', { type: 'text/plain' })),
    );
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(result.current.comparison).toBe('blob:b');
    expect(result.current.hint).toContain('영상 파일');
    pair();
    expect(result.current.comparison).toBe('blob:c');
    expect(revokeObjectURL.mock.calls).toEqual([['blob:b']]);
    act(() => result.current.rejectComparison());
    expect(primary.currentTime).toBe(3);
    expect(result.current.hint).toContain('비교 영상');
    expect(result.current.comparison).toBe('');
    unmount();
    expect(revokeObjectURL.mock.calls).toEqual([['blob:b'], ['blob:c']]);
  });

  it('한 영상에서도 짧거나 역순인 구간은 거부하고 설정을 지울 수 있다', async () => {
    const { result, primary, tick, unmount } = setup();
    act(() => result.current.seek(2));
    act(() => result.current.mark('start'));
    act(() => result.current.seek(1.8));
    act(() => result.current.mark('end'));
    expect(result.current.hint).toContain('끝점');
    expect(result.current.section.end.a).toBe(8);
    act(() => result.current.seek(3.25));
    act(() => result.current.mark('end'));
    await act(() => result.current.toggle());
    primary.currentTime = 3.3;
    await tick();
    expect(primary.paused).toBe(true);
    expect(primary.currentTime).toBe(3.25);
    act(() => result.current.reset());
    expect(result.current.hasSelection).toBe(false);
    expect(result.current.section.end.a).toBe(8);
    expect(primary.currentTime).toBe(0);
    unmount();
  });
});
