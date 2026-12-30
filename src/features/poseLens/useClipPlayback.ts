import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Clip } from './useCoachMedia';
import { rememberPause, stepTarget, type Direction, type PauseMark } from './frameNavigation';
import {
  alignedTime,
  correctDrift,
  limitTime,
  sectionFor,
  usableSpan,
  wholeClip,
  type PlaybackSection,
  type Selection,
} from './clipTimeline';

function pauseVideo(element: HTMLVideoElement | null) {
  if (element && !element.paused) element.pause();
}

function readDuration(element: HTMLVideoElement) {
  if (Number.isFinite(element.duration)) return element.duration;
  const last = element.seekable.length ? element.seekable.end(element.seekable.length - 1) : 0;
  return Number.isFinite(last) ? last : 0;
}

function startVideos(
  primary: HTMLVideoElement,
  follower: HTMLVideoElement | null,
  section: PlaybackSection,
  speed: number,
) {
  primary.playbackRate = speed;
  if (!follower) return primary.play();
  correctDrift(follower, section, primary.currentTime, speed, true);
  const rate = section.ratio * speed;
  return rate < 0.1 || rate > 8 ? primary.play() : Promise.all([primary.play(), follower.play()]);
}

export function useClipPlayback(
  clip: Clip | null,
  clearDraft: () => void,
  setError: (message: string) => void,
) {
  const video = useRef<HTMLVideoElement>(null);
  const other = useRef<HTMLVideoElement>(null);
  const generation = useRef(0);
  const stepRequest = useRef<AbortController | null>(null);
  const [stepTrack, setStepTrack] = useState<'a' | 'b'>('a');
  const [clockFailed, setClockFailed] = useState({ a: false, b: false });
  const [stepping, setStepping] = useState(false);
  const [stepNotice, setStepNotice] = useState('');
  const [pauses, setPauses] = useState<readonly PauseMark[]>([]);
  const canStepFrame = typeof VideoFrame === 'function' && !clockFailed[stepTrack];
  const [comparison, setComparison] = useState('');
  const [duration, setDuration] = useState(clip?.recordedSeconds ?? 0);
  const [durationB, setDurationB] = useState(0);
  const [cursor, setCursor] = useState(0);
  const [cursorB, setCursorB] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [selection, setSelection] = useState<Selection>(wholeClip);
  const [adjusted, setAdjusted] = useState(false);
  const [hint, setHint] = useState('');
  const paired = !!comparison;
  const lengths = useMemo(() => ({ a: duration, b: durationB }), [duration, durationB]);
  const section = useMemo(
    () => sectionFor(lengths, selection, paired),
    [lengths, selection, paired],
  );

  const invalidate = useCallback(() => {
    stepRequest.current?.abort();
    stepRequest.current = null;
    return ++generation.current;
  }, []);
  const pause = useCallback(() => {
    invalidate();
    pauseVideo(video.current);
    pauseVideo(other.current);
    setPlaying(false);
    setStepping(false);
    setStepNotice('');
  }, [invalidate]);

  useEffect(() => {
    if (!clip) return;
    const primary = video.current;
    const stopIfHidden = () => {
      if (document.hidden) pause();
    };
    document.addEventListener('visibilitychange', stopIfHidden);
    window.addEventListener('pagehide', pause);
    return () => {
      invalidate();
      document.removeEventListener('visibilitychange', stopIfHidden);
      window.removeEventListener('pagehide', pause);
      pauseVideo(primary);
    };
  }, [clip, pause, invalidate]);

  useEffect(() => {
    if (!comparison) return;
    const follower = other.current;
    return () => {
      pauseVideo(follower);
      URL.revokeObjectURL(comparison);
    };
  }, [comparison]);

  const fail = useCallback(
    (epoch: number) => {
      if (generation.current !== epoch) return;
      pause();
      setError('재생이 멈췄어요. 다른 영상이나 재생 속도를 선택해 주세요.');
    },
    [pause, setError],
  );

  useEffect(() => {
    const primary = video.current;
    const follower = other.current;
    if (!playing || !primary) return;
    const epoch = generation.current;
    let timer = 0;
    let restarting = false;
    const tick = () => {
      if (epoch !== generation.current) return;
      try {
        if (restarting) {
          timer = requestAnimationFrame(tick);
          return;
        }
        if (
          primary.ended ||
          (section.end.a > section.start.a && primary.currentTime >= section.end.a)
        ) {
          if (!loop) {
            pause();
            if (!primary.ended) primary.currentTime = section.end.a;
            setCursor(section.end.a || primary.currentTime);
            if (follower) {
              follower.currentTime = section.end.b;
              setCursorB(section.end.b);
            }
            return;
          }
          primary.currentTime = section.start.a;
          setCursor(section.start.a);
          setCursorB(section.start.b);
          restarting = true;
          void startVideos(primary, follower, section, speed).then(
            () => {
              restarting = false;
            },
            () => fail(epoch),
          );
        } else if (primary.paused) {
          pause();
          return;
        } else {
          if (primary.playbackRate !== speed) primary.playbackRate = speed;
          if (follower) {
            correctDrift(follower, section, primary.currentTime, speed);
            const rate = section.ratio * speed;
            if (follower.paused && !follower.ended && rate >= 0.1 && rate <= 8) {
              void follower.play().catch(() => fail(epoch));
            }
          }
        }
        timer = requestAnimationFrame(tick);
      } catch {
        fail(epoch);
      }
    };
    timer = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(timer);
  }, [playing, pause, video, section, loop, speed, fail]);

  const position = () => ({
    a: limitTime(video.current?.currentTime ?? 0, duration),
    b: limitTime(other.current?.currentTime ?? 0, durationB),
  });

  const focusTrack = (next: 'a' | 'b') => {
    if (stepTrack === next) return;
    if (stepRequest.current) pause();
    setStepTrack(next);
    setStepNotice('');
  };

  const seek = (value: number) => {
    const primary = video.current;
    if (!primary || !clip || !duration) return;
    pause();
    clearDraft();
    setStepTrack('a');
    const time = limitTime(value, duration);
    primary.currentTime = time;
    setCursor(time);
    if (other.current && durationB && !adjusted) {
      const target = alignedTime(section, time, durationB);
      other.current.currentTime = target;
      setCursorB(target);
    }
    setHint('');
  };

  const seekOther = (value: number) => {
    if (!other.current || !durationB) return;
    pause();
    setStepTrack('b');
    const time = limitTime(value, durationB);
    other.current.currentTime = time;
    setCursorB(time);
    setAdjusted(true);
    setHint('');
  };

  // Two observed turns need not lie at the same fraction of the user's
  // manually marked section. Inspect them without overwriting those marks.
  const seekMoments = (a: number | undefined, b: number | undefined) => {
    if (a === undefined && b === undefined) return;
    if (!comparison) {
      if (a !== undefined) seek(a);
      return;
    }
    if (!video.current || !other.current || !duration || !durationB) return;
    pause();
    if (a !== undefined) {
      clearDraft();
      const primary = limitTime(a, duration);
      video.current.currentTime = primary;
      setCursor(primary);
    }
    if (b !== undefined) {
      const follower = limitTime(b, durationB);
      other.current.currentTime = follower;
      setCursorB(follower);
    }
    setStepTrack(a === undefined ? 'b' : 'a');
    setAdjusted(false);
    const inspected = a === undefined ? 'B만' : b === undefined ? 'A만' : '두 영상을 각각';
    setHint(inspected + ' 선택한 장면에 멈췄어요. 재생하면 기존 구간을 따라갑니다.');
  };

  const step = async (direction: Direction) => {
    const target = stepTrack === 'a' ? video.current : other.current;
    const length = lengths[stepTrack];
    const jump = stepTrack === 'a' ? seek : seekOther;
    if (!target || !length || stepRequest.current) return;
    pause();
    setHint('');
    if (!canStepFrame) {
      jump(target.currentTime + direction * 0.2);
      return;
    }
    const request = new AbortController();
    stepRequest.current = request;
    setStepping(true);
    const result = await stepTarget(target, direction, length, request.signal);
    if (request.signal.aborted || stepRequest.current !== request) return;
    stepRequest.current = null;
    setStepping(false);
    if (typeof result === 'number') {
      jump(result);
    } else if (result === null) {
      setClockFailed((previous) => ({ ...previous, [stepTrack]: true }));
      setStepNotice('프레임 시각을 확인할 수 없어 0.2초 이동으로 바꿨어요.');
    } else {
      setStepNotice(result === 'first' ? '첫 프레임입니다.' : '마지막 프레임입니다.');
    }
  };

  const mark = (edge: 'start' | 'end') => {
    pause();
    setStepTrack('a');
    const now = position();
    if (edge === 'start') {
      if (!usableSpan(now, lengths, paired)) {
        setHint('시작점은 영상 끝보다 앞에 두세요.');
        return;
      }
      const keepEnd = selection.end && usableSpan(now, selection.end, paired);
      setSelection({ start: now, end: keepEnd ? selection.end : undefined });
    } else {
      if (!usableSpan(selection.start, now, paired)) {
        setHint('끝점은 시작점보다 0.15초 이상 뒤에 두세요.');
        return;
      }
      setSelection({ ...selection, end: now });
      clearDraft();
      if (video.current) video.current.currentTime = selection.start.a;
      setCursor(selection.start.a);
      if (other.current) {
        other.current.currentTime = selection.start.b;
        setCursorB(selection.start.b);
      }
    }
    setAdjusted(false);
    setHint('');
  };

  const reset = () => {
    pause();
    setStepTrack('a');
    setHint('');
    setAdjusted(false);
    setSelection(wholeClip);
    setLoop(false);
    clearDraft();
    if (video.current && duration) video.current.currentTime = 0;
    if (other.current && durationB) other.current.currentTime = 0;
    setCursor(0);
    setCursorB(0);
  };

  const replaceComparison = (file?: File) => {
    if (file && (!file.size || (file.type && !file.type.startsWith('video/')))) {
      setHint('비교할 영상 파일을 선택해 주세요.');
      return;
    }
    pause();
    setStepTrack('a');
    setPauses([]);
    setClockFailed((previous) => ({ ...previous, b: false }));
    setComparison(file ? URL.createObjectURL(file) : '');
    setDurationB(0);
    setCursorB(0);
    setAdjusted(false);
    setSelection(wholeClip);
    setLoop(false);
    setHint('');
    setError('');
  };

  const toggle = async () => {
    const primary = video.current;
    if (!primary || !clip) return;
    setStepTrack('a');
    if (!primary.paused || playing) {
      pause();
      const stoppedAt = primary.currentTime;
      setPauses((previous) => rememberPause(previous, stoppedAt));
      if (other.current) {
        const time = alignedTime(section, primary.currentTime, durationB);
        other.current.currentTime = time;
        setCursorB(time);
      }
      setCursor(primary.currentTime);
      return;
    }
    const epoch = invalidate();
    setStepping(false);
    setStepNotice('');
    if (paired && (!durationB || !duration)) return;
    clearDraft();
    setError('');
    setHint('');
    let next = section;
    if (adjusted && paired) {
      const start = position();
      if (!usableSpan(start, lengths, true)) {
        setHint('두 영상 모두 재생할 구간을 남겨 주세요.');
        return;
      }
      setSelection({ start });
      setAdjusted(false);
      next = sectionFor(lengths, { start }, true);
    }
    if (
      duration &&
      (primary.currentTime < next.start.a || primary.currentTime >= next.end.a - 0.01)
    ) {
      primary.currentTime = next.start.a;
      setCursor(next.start.a);
    }
    try {
      await startVideos(primary, other.current, next, speed);
      if (epoch === generation.current) setPlaying(true);
    } catch {
      fail(epoch);
    }
  };

  const metadata = (target: HTMLVideoElement) => {
    const length = readDuration(target);
    if (length > 0) setDuration(length);
  };

  const metadataB = (target: HTMLVideoElement) => {
    const length = readDuration(target);
    if (length <= 0) {
      if (target.readyState >= 2) {
        replaceComparison();
        setHint('비교 영상 길이를 읽을 수 없어요. 다른 파일을 선택해 주세요.');
      }
      return;
    }
    setDurationB(length);
    if (!durationB) {
      const time = limitTime(video.current?.currentTime ?? 0, length);
      target.currentTime = time;
      setCursorB(time);
    }
  };

  const rejectComparison = () => {
    replaceComparison();
    setHint('비교 영상을 열 수 없어요. 다른 파일을 선택해 주세요.');
  };

  return {
    video,
    other,
    comparison,
    duration,
    durationB,
    cursor,
    cursorB,
    speed,
    loop,
    playing,
    hint,
    section,
    adjusted,
    hasSelection: selection !== wholeClip,
    alignedPause:
      paired &&
      !playing &&
      !stepping &&
      !adjusted &&
      selection !== wholeClip &&
      cursor >= section.start.a &&
      cursor <= section.end.a &&
      Math.abs(alignedTime(section, cursor, durationB) - cursorB) <= 0.001,
    canStepFrame,
    focusTrack,
    stepTrack,
    step,
    stepNotice,
    stepping,
    pauses,
    canPlay: !paired || (!!duration && !!durationB),
    metadata,
    metadataB,
    setCursor,
    setCursorB,
    seek,
    seekOther,
    seekMoments,
    pause,
    toggle,
    setSpeed,
    setLoop,
    reset,
    mark,
    replaceComparison,
    rejectComparison,
  };
}

export type ClipPlayback = ReturnType<typeof useClipPlayback>;
