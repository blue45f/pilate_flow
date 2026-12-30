import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react';
import { AttemptHistory, type Attempt } from './attempts';
import { MotionTracker, type Frame, type Joint, type Motion } from './motion';
import { observeVideo, type VisionState } from './vision';

type Source = string | MediaStream | null;
interface Observation {
  source: Source;
  status: VisionState;
  motion: Motion | null;
  interrupted: boolean;
  attempts: readonly Attempt[];
}

function empty(source: Source): Observation {
  return { source, status: 'loading', motion: null, interrupted: false, attempts: [] };
}

// Each source owns its own detector and its own media clock. Reusing a model
// across clips would leak temporal context between two unrelated people.
export function usePoseTracking(
  video: RefObject<HTMLVideoElement | null>,
  source: Source,
  joint: Joint,
  notify?: (motion: Motion | null) => void,
) {
  const [attempt, setAttempt] = useState(0);
  const [observation, setObservation] = useState(() => empty(source));
  // Closing only clip B leaves the parent mounted. Drop its last pose and
  // replay buffer here too, rather than retaining them until another file.
  if (observation.source !== source) setObservation(empty(source));
  const history = useRef(new AttemptHistory());
  const tracker = useRef(new MotionTracker(joint));
  const latest = useRef<Frame | null>(null);
  const onMotion = useEffectEvent((sample: Motion | null) => notify?.(sample));

  useEffect(() => {
    const target = video.current;
    if (!target || !source) return;
    tracker.current = new MotionTracker(tracker.current.joint);
    const replay = history.current;
    replay.clear();
    latest.current = null;
    let status: VisionState = 'loading';
    const reset = (interrupted: boolean) => {
      tracker.current = new MotionTracker(tracker.current.joint);
      latest.current = null;
      replay.interrupt();
      setObservation({ source, status, motion: null, interrupted, attempts: replay.attempts });
      onMotion(null);
    };
    let close: (() => void) | undefined;
    const suspend = () => {
      if (!close) return;
      close();
      close = undefined;
      status = 'loading';
      reset(false);
    };
    const resume = () => {
      if (document.hidden || close) return;
      close = observeVideo(
        target,
        (frame) => {
          const previous = latest.current;
          if (previous && previous.width * frame.height !== frame.width * previous.height) {
            tracker.current = new MotionTracker(tracker.current.joint);
          }
          latest.current = frame;
          const motion = tracker.current.push(frame);
          setObservation({
            source,
            status,
            motion,
            interrupted: false,
            attempts: replay.observe(motion, frame.presentedAt),
          });
          onMotion(motion);
        },
        (next) => {
          status = next;
          reset(false);
        },
        () => reset(false),
        () => reset(true),
      );
    };
    const visibility = () => (document.hidden ? suspend() : resume());
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', suspend);
    window.addEventListener('pageshow', resume);
    resume();
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', suspend);
      window.removeEventListener('pageshow', resume);
      close?.();
      replay.clear();
      latest.current = null;
      tracker.current = new MotionTracker(tracker.current.joint);
    };
  }, [video, source, attempt]);

  const refresh = (next: Joint) => {
    tracker.current = new MotionTracker(next);
    const motion = latest.current && source ? tracker.current.push(latest.current) : null;
    history.current.clear();
    setObservation((prev) => ({ ...prev, motion, attempts: [] }));
  };

  const clearTrails = () => {
    const motion = tracker.current.clearTrails();
    if (motion) setObservation((previous) => ({ ...previous, motion }));
  };

  const retry = () => {
    setObservation(empty(source));
    setAttempt((value) => value + 1);
  };

  const current = !!source && observation.source === source;
  return {
    status: current ? observation.status : 'loading',
    motion: current ? observation.motion : null,
    interrupted: current && observation.interrupted,
    attempts: current ? observation.attempts : [],
    retry,
    refresh,
    clearTrails,
  } as const;
}
