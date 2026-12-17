import { describe, expect, it, vi } from 'vitest';
import { GroupFeedStreamRegistry } from './groupFeedSourceManager';

describe('local camera playback recovery', () => {
  it.each(['rejection', 'synchronous exception'] as const)(
    'keeps the assigned camera and releases its track after a playback %s',
    async (failure) => {
      const browser = vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Chromium');
      const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
      const playback = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => {
        const error = new DOMException('Playback is blocked', 'NotAllowedError');
        if (failure === 'synchronous exception') throw error;
        return Promise.reject(error);
      });
      const stop = vi.fn();
      const track = { readyState: 'live', stop };
      const stream = { getTracks: () => [track], getVideoTracks: () => [track] } as unknown as MediaStream;
      const registry = new GroupFeedStreamRegistry();
      try {
        const result = await registry.assignLocalCamera('station-1', null, {
          getUserMedia: vi.fn().mockResolvedValue(stream),
        });
        expect(result.ok).toBe(true);
        expect(result.videoEl?.srcObject).toBe(stream);
        expect(playback).toHaveBeenCalledOnce();
        expect(stop).not.toHaveBeenCalled();
      } finally {
        registry.disposeAll();
        pause.mockRestore();
        playback.mockRestore();
        browser.mockRestore();
      }
      expect(stop).toHaveBeenCalledOnce();
    },
  );
});
