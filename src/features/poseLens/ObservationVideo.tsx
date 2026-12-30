import { useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import type {
  TelestrationPoint,
  TelestrationShape,
  WebcamPrivacyFilterMode,
} from '../../utils/telePilatesAndCoPilotEngine';
import { paintMotion } from './drawMotion';
import { joints, sides, type Joint, type Motion } from './motion';

interface Props {
  video: RefObject<HTMLVideoElement | null>;
  src?: string;
  label: string;
  slot?: 'A' | 'B';
  mirrored?: boolean;
  joint: Joint;
  motion: Motion | null;
  privacy: WebcamPrivacyFilterMode;
  reference?: Motion | null;
  showGuide: boolean;
  showAngles: boolean;
  inspect: boolean;
  showTrace: boolean;
  partial?: readonly TelestrationPoint[];
  annotations?: readonly TelestrationShape[];
  onPoint?: (e: PointerEvent<HTMLCanvasElement>) => void;
  onDimensions?: (target: HTMLVideoElement) => void;
  onTime?: (time: number) => void;
  onError: () => void;
}

const empty = [] as const;

export function ObservationVideo({
  video,
  src,
  label,
  slot,
  mirrored,
  joint,
  motion,
  privacy,
  reference = null,
  showGuide,
  showAngles,
  inspect,
  showTrace,
  partial = empty,
  annotations = empty,
  onPoint,
  onDimensions,
  onTime,
  onError,
}: Props) {
  const overlay = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ width: 640, height: 480 });
  const [viewport, setViewport] = useState(size);
  const resolution = Math.min(
    globalThis.devicePixelRatio || 1,
    2,
    1440 / Math.max(viewport.width, viewport.height),
  );
  const measure = () => {
    const target = video.current;
    if (!target) return;
    if (target.videoWidth && target.videoHeight) {
      setSize({ width: target.videoWidth, height: target.videoHeight });
    }
    onDimensions?.(target);
  };

  useLayoutEffect(() => {
    const canvas = overlay.current;
    if (!canvas) return;
    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      setViewport((previous) =>
        previous.width === width && previous.height === height ? previous : { width, height },
      );
    };
    resize();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [size]);

  useLayoutEffect(() => {
    const canvas = overlay.current;
    if (!canvas || typeof CanvasRenderingContext2D === 'undefined') return;
    const currentRatio = size.width / size.height;
    paintMotion(canvas, {
      motion: motion?.aspectRatio === currentRatio ? motion : null,
      mirrored: !!mirrored,
      viewport,
      source: size,
      joint,
      privacy,
      showTrace,
      showAngles,
      inspect,
      showGuide,
      reference: reference?.aspectRatio === currentRatio ? reference : null,
      partial,
      annotations,
    });
  }, [
    motion,
    reference,
    joint,
    privacy,
    showTrace,
    showAngles,
    inspect,
    showGuide,
    partial,
    annotations,
    mirrored,
    viewport,
    resolution,
    size,
  ]);

  return (
    <div className="pose-screen__cell" data-clip={slot} data-points={motion?.points.length ?? 0}>
      <div
        className="pose-screen__source"
        data-mirrored={!!mirrored}
        style={{
          aspectRatio: size.width / size.height,
          maxWidth: 'min(100%, ' + (54 * size.width) / size.height + 'svh)',
        }}
      >
        <video
          ref={video}
          muted
          playsInline
          preload="auto"
          src={src}
          aria-label={label}
          style={{ opacity: privacy === 'mirror' ? 1 : 0 }}
          onLoadedMetadata={measure}
          onLoadedData={measure}
          onDurationChange={measure}
          onResize={measure}
          onTimeUpdate={(e) => onTime?.(e.currentTarget.currentTime)}
          onError={onError}
        />
        <canvas
          ref={overlay}
          width={Math.max(1, Math.round(viewport.width * resolution))}
          height={Math.max(1, Math.round(viewport.height * resolution))}
          data-testid={slot === 'B' ? 'pose-comparison-overlay' : 'ai-coach-overlay-canvas'}
          aria-hidden
          data-drawing={!!onPoint}
          onPointerDown={onPoint}
        />
      </div>
      {slot && (
        <>
          <span className="pose-screen__slot" aria-hidden>
            {slot}
            {showAngles && <span> · {joints[joint].label}</span>}
          </span>
          {showAngles && (
            <div className="pose-screen__quick" aria-hidden>
              {sides.map((side) => {
                const angle = motion?.[side].angle;
                return (
                  <span key={side}>
                    {side === 'left' ? '왼 ' : '오 '}
                    {angle == null ? '—' : Math.round(angle) + '°'}
                  </span>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
