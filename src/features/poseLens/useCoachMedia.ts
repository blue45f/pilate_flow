import { useCallback, useEffect, useRef, useState } from 'react';

export type Clip = {
  url: string;
  // Some MediaRecorder WebM containers report Infinity until the last frame is decoded.
  recordedSeconds?: number;
};

type Camera = { stream: MediaStream | null; id: number };
type Recording = { recorder: MediaRecorder; started: number; chunks: Blob[] };

function release(stream: MediaStream) {
  for (const track of stream.getTracks()) track.stop();
}

export function connectPreview(
  element: HTMLVideoElement,
  stream: MediaStream,
  onError: () => void,
) {
  let live = true;
  element.srcObject = stream;
  void Promise.resolve(element.play()).catch(() => {
    if (live) onError();
  });
  return () => {
    live = false;
    element.srcObject = null;
  };
}

export function useCoachMedia(review: () => void) {
  const generation = useRef(0);
  const device = useRef<MediaStream | null>(null);
  const recording = useRef<Recording | null>(null);
  const clipUrl = useRef<string | null>(null);
  const [camera, setCamera] = useState<Camera>({ stream: null, id: 0 });
  const [requesting, setRequesting] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [clip, setClip] = useState<Clip | null>(null);
  const [error, setError] = useState('');

  const releaseDevice = useCallback(() => {
    generation.current++;
    const active = recording.current;
    recording.current = null;
    if (active) {
      active.recorder.ondataavailable = active.recorder.onstop = active.recorder.onerror = null;
      if (active.recorder.state !== 'inactive') active.recorder.stop();
    }
    if (device.current) release(device.current);
    device.current = null;
  }, []);

  const stop = useCallback(() => {
    releaseDevice();
    setCapturing(false);
    setCamera((previous) => (previous.stream ? { ...previous, stream: null } : previous));
    setRequesting(false);
    setError('');
  }, [releaseDevice]);

  const discard = () => {
    if (clipUrl.current) URL.revokeObjectURL(clipUrl.current);
    clipUrl.current = null;
    setClip(null);
    setError('');
  };

  const playClip = (file: Blob, recordedSeconds?: number) => {
    if (!file.size || (file.type && !file.type.startsWith('video/'))) {
      if (recordedSeconds !== undefined) stop();
      setError('재생할 수 있는 영상 파일을 선택해 주세요.');
      return;
    }
    stop();
    discard();
    clipUrl.current = URL.createObjectURL(file);
    setClip({ url: clipUrl.current, recordedSeconds });
    review();
  };

  const start = async (facingMode: 'user' | 'environment' = 'user') => {
    stop();
    const epoch = generation.current;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('카메라를 지원하는 보안 연결에서 열거나, 저장한 영상을 선택하세요.');
      return;
    }
    setRequesting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 960 }, height: { ideal: 720 } },
        audio: false,
      });
      if (epoch !== generation.current) {
        release(stream);
        return;
      }
      device.current = stream;
      for (const track of stream.getTracks()) {
        track.addEventListener?.(
          'ended',
          () => {
            if (device.current !== stream) return;
            stop();
            setError('카메라 연결이 끊겼습니다. 다시 연결해 주세요.');
          },
          { once: true },
        );
      }
      setCamera({ stream, id: epoch });
    } catch (e) {
      if (epoch !== generation.current) return;
      stop();
      setError(
        e instanceof DOMException && e.name === 'NotAllowedError'
          ? '브라우저의 카메라 권한을 확인하거나 저장한 영상을 선택하세요.'
          : '카메라를 연결할 수 없습니다. 사용 중인 다른 앱을 확인해 주세요.',
      );
    } finally {
      if (epoch === generation.current) setRequesting(false);
    }
  };

  const toggleCapture = () => {
    const active = recording.current;
    if (active) {
      if (active.recorder.state !== 'inactive') active.recorder.stop();
      return;
    }
    if (!device.current || !camera.stream) return;
    if (typeof MediaRecorder === 'undefined') {
      setError('이 브라우저에서는 녹화할 수 없습니다. 저장한 영상을 열어 보세요.');
      return;
    }
    setError('');
    try {
      const recorder = new MediaRecorder(device.current);
      const take: Recording = { recorder, started: performance.now(), chunks: [] };
      recorder.ondataavailable = (event) => {
        if (recording.current === take && event.data.size) take.chunks.push(event.data);
      };
      recorder.onerror = () => {
        if (recording.current !== take) return;
        stop();
        setError('녹화에 실패했습니다. 카메라를 다시 연결하세요.');
      };
      recorder.onstop = () => {
        if (recording.current !== take) return;
        recording.current = null;
        const type = take.chunks[0]?.type || recorder.mimeType;
        playClip(new Blob(take.chunks, { type }), (performance.now() - take.started) / 1000);
      };
      recording.current = take;
      recorder.start(500);
      setCapturing(true);
    } catch {
      recording.current = null;
      setError('녹화를 시작하지 못했습니다. 저장한 영상도 분석할 수 있어요.');
    }
  };

  useEffect(() => {
    const hide = () => {
      if (!document.hidden) return;
      const wasRecording = recording.current;
      stop();
      if (wasRecording) setError('화면을 벗어나 녹화를 취소했습니다.');
    };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', stop);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', stop);
      releaseDevice();
      if (clipUrl.current) URL.revokeObjectURL(clipUrl.current);
    };
  }, [releaseDevice, stop]);

  return {
    camera,
    requesting,
    capturing,
    clip,
    error,
    setError,
    start,
    stop,
    discard,
    playClip,
    toggleCapture,
  };
}
export type CoachMedia = ReturnType<typeof useCoachMedia>;
