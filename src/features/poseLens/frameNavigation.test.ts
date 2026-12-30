import { afterEach, describe, expect, it, vi } from 'vitest';
import { adjacentFrame, rememberPause, stepTarget, type PauseMark } from './frameNavigation';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('프레임의 실제 표시 시각', () => {
  // The 12 → 30 → 10 fps transitions include deliberately inaccurate sample durations.
  const starts = [0, 0.083333, 0.166667, 0.2, 0.233333, 0.266667, 0.366667];
  const at = async (time: number) => ({
    start: starts.filter((value) => value <= time).at(-1) ?? 0,
    duration: 0.083333,
  });
  it('잘못된 프레임 길이가 두 장 이상을 건너뛰어도 사이 장면을 찾아 멈춘다', async () => {
    const target = await adjacentFrame(await at(0.18), 1, 0.466667, at);
    expect(target).toBeCloseTo(0.2005);
    expect(await adjacentFrame(await at(0.21), -1, 0.466667, at)).toBeCloseTo(0.167167);
  });
  it('재생 시각이 바뀌는 지점을 찾고 첫 장과 끝 장에서는 넘어가지 않는다', async () => {
    expect(await adjacentFrame({ start: 0.266667, duration: null }, 1, 0.466667, at)).toBeCloseTo(
      0.367167,
    );
    expect(await adjacentFrame(await at(0.02), -1, 0.466667, at)).toBe('first');
    expect(await adjacentFrame(await at(0.4), 1, 0.466667, at)).toBe('last');
    expect(await adjacentFrame(await at(0.2), 1, Infinity, at)).toBeNull();
  });
  it('같은 재생 위치가 서로 다른 장면을 가리키면 프레임 이동을 포기한다', async () => {
    const inconsistent = async (time: number) => ({
      start: time >= 1.085 ? 1.067 : 1,
      duration: 0.083,
    });
    expect(await adjacentFrame({ start: 1, duration: 0.1 }, 1, 4, inconsistent)).toBeNull();
    expect(
      await adjacentFrame({ start: 1.067, duration: 0.1 }, -1, 4, async () => ({
        start: 1.067,
        duration: 0.1,
      })),
    ).toBeNull();
  });
  it('구간 탐색기와 별개로 로컬 파일만 열고 취소 즉시 임시 디코더를 해제한다', async () => {
    vi.stubGlobal('VideoFrame', class {});
    const source = document.createElement('video');
    const probe = document.createElement('video');
    const stop = vi.spyOn(probe, 'load').mockImplementation(() => {});
    const create = vi.spyOn(document, 'createElement').mockReturnValue(probe);
    const request = new AbortController();
    source.src = 'https://example.org/ignore.mp4';
    expect(await stepTarget(source, 1, 2, request.signal)).toBeNull();
    expect(create).not.toHaveBeenCalled();
    source.src = 'blob:local';
    const active = stepTarget(source, 1, 2, request.signal);
    expect(probe.src).toBe('blob:local');
    request.abort();
    expect(await active).toBeNull();
    expect(stop).toHaveBeenCalledTimes(1);
    expect(probe.hasAttribute('src')).toBe(false);
    expect(source.currentTime).toBe(0);
    expect(source.src).toBe('blob:local');
  });
  it('읽은 모든 프레임을 반납하고 재생 중인 영상은 건드리지 않는다', async () => {
    const source = document.createElement('video');
    source.src = 'blob:local';
    source.currentTime = 0.5;
    const probe = document.createElement('video');
    vi.spyOn(probe, 'load').mockImplementation(() => {});
    Object.defineProperty(probe, 'src', {
      set() {
        queueMicrotask(() => probe.dispatchEvent(new Event('loadedmetadata')));
      },
    });
    let at = 0;
    Object.defineProperty(probe, 'currentTime', {
      set(value: number) {
        at = value;
        queueMicrotask(() => probe.dispatchEvent(new Event('seeked')));
      },
    });
    const close = vi.fn();
    vi.stubGlobal(
      'VideoFrame',
      class {
        timestamp = (Math.floor(at * 24) * 1e6) / 24;
        duration = 1e6 / 24;
        close = close;
      },
    );
    vi.spyOn(document, 'createElement').mockReturnValue(probe);
    expect(await stepTarget(source, 1, 2, new AbortController().signal)).toBeCloseTo(
      13 / 24 + 0.0005,
    );
    expect(close).toHaveBeenCalledTimes(4);
    expect(source.currentTime).toBe(0.5);
  });
});

describe('사용자가 직접 멈춘 위치', () => {
  it('0.12초 안의 위치는 가장 최근 시각으로 묶고 자주 본 장면부터 여섯 곳만 남긴다', () => {
    const marks = [0.5, 1, 1.08, 2, 3, 4, 5, 6, 7].reduce<readonly PauseMark[]>(rememberPause, []);
    expect(marks.map((mark) => mark.time)).toEqual([1.08, 7, 6, 5, 4, 3]);
    expect(marks[0].visits).toBe(2);
    expect(rememberPause(marks, NaN)).toBe(marks);
    expect(rememberPause(marks, -1)).toBe(marks);
  });
});
