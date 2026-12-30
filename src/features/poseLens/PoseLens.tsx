import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  Camera,
  CameraOff,
  ChevronDown,
  Download,
  Pause,
  Play,
  ScanLine,
  Video,
} from 'lucide-react';
import type { PilatesExercise } from '../../types/pilates';
import type { WebcamPrivacyFilterMode } from '../../utils/telePilatesAndCoPilotEngine';
import { connectPreview, type CoachMedia } from './useCoachMedia';
import {
  formatObservation,
  joints,
  trailSeconds,
  sides,
  sideLabels,
  visible,
  type Joint,
  type Motion,
  type Visibility,
} from './motion';
import { exerciseFocus } from './exerciseFocus';
import { ObservationVideo } from './ObservationVideo';
import { usePoseTracking } from './usePoseTracking';
import { MotionChart } from './MotionChart';
import { AttemptReview } from './AttemptReview';
import { useClipPlayback } from './useClipPlayback';
import { ClipInput, ClipNavigation } from './ClipControls';
import { AnnotationTools } from './AnnotationTools';
import { useAnnotations } from './annotations';
import { PrivacyModes } from './PrivacyModes';

interface Props {
  media: CoachMedia;
  cameraMode: boolean;
  exercise: PilatesExercise;
  joint: Joint;
  setJoint: (value: Joint) => void;
  privacy: WebcamPrivacyFilterMode;
  setPrivacy: (mode: WebcamPrivacyFilterMode) => void;
  onSave: (note: string, motion: Motion) => string;
}

const guidance: Record<Visibility, string> = {
  none: '몸 전체가 보이는지 확인하세요.',
  multiple: '한 사람만 화면에 남아 주세요.',
  hidden: '세 점이 분명하지 않아 숫자를 숨겼어요.',
  unstable: '관절이 다시 보이는지 확인 중',
  left: '왼쪽만 보여요',
  right: '오른쪽만 보여요',
  both: '양쪽 관찰 중',
};

const reduceMotion = '(prefers-reduced-motion: reduce)';

function watchMotionPreference(change: () => void) {
  const query = window.matchMedia?.(reduceMotion);
  query?.addEventListener?.('change', change);
  return () => query?.removeEventListener?.('change', change);
}

function downloadReport(note: string, motion: Motion, marks: string) {
  const lines = [
    '# 관찰 기록',
    '',
    note,
    '',
    '## 재생 구간에서 관찰한 최근 왕복',
    ...motion.markers
      .filter((marker) => motion[marker.side].angle !== null)
      .map(
        (m) =>
          '- ' +
          sideLabels[m.side] +
          ' · ' +
          m.peak.toFixed(1) +
          '초 지점 · ' +
          Math.round(m.range) +
          '° 변화 · 왕복 ' +
          m.seconds.toFixed(1) +
          '초',
      ),
    ...(marks ? ['', '## 직접 표시한 지점', marks] : []),
    '',
    '## Gemini에 질문할 때',
    '아래 관찰값의 한계를 먼저 짚고, 강사가 다음 촬영에서 확인할 한 가지를 제안해 주세요. ' +
      '수치만으로 자세를 평가하거나 의학적 판단을 내리지 마세요.',
  ];
  const url = URL.createObjectURL(
    new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.download = 'pilates-motion.md';
  link.href = url;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function PoseLens({
  media,
  cameraMode,
  exercise,
  joint,
  setJoint,
  privacy,
  setPrivacy,
  onSave,
}: Props) {
  const { stop, setError, requesting, capturing } = media;
  const clip = cameraMode ? null : media.clip;
  const stream = cameraMode ? media.camera.stream : null;
  const active = !!stream || !!clip;
  const [reference, setReference] = useState<Motion | null>(null);
  const reduced = useSyncExternalStore(
    watchMotionPreference,
    () => !!window.matchMedia?.(reduceMotion).matches,
    () => true,
  );
  const [tracePreference, setTracePreference] = useState<boolean | null>(null);
  const showTrace = tracePreference ?? !reduced;
  const [showAngles, setAngles] = useState(true);
  const [inspect, setInspect] = useState(false);
  const [showGuide, setGuide] = useState(false);
  const [handCapture, setHandCapture] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [notice, setNotice] = useState('');
  const marks = useAnnotations();
  const hand = useRef({ enabled: false, start: -1 });
  const facing = stream?.getVideoTracks?.()[0]?.getSettings?.().facingMode;
  const mirrored = !!stream && facing !== 'environment';
  const player = useClipPlayback(
    clip,
    () => {
      marks.choose(marks.tool);
      setNotice('');
    },
    setError,
  );
  const { video, playing, cursor, comparison, seek } = player;
  const primary = usePoseTracking(video, stream ?? clip?.url ?? null, joint, update);
  const secondary = usePoseTracking(player.other, comparison || null, joint);
  const { status } = primary;
  // A seek can update the timeline before the decoder or detector catches up.
  // A value from the previous picture cannot serve as a stopped comparison.
  const observed = (sample: Motion | null, time: number) =>
    !clip || playing || (sample && !player.stepping && Math.abs(sample.t - time) <= 0.001)
      ? sample
      : null;
  const motion = observed(primary.motion, cursor);
  const motionB = observed(secondary.motion, player.cursorB);
  const usable = active && !!motion && (motion.left.angle !== null || motion.right.angle !== null);
  const note = motion ? formatObservation(exercise.nameKo, joint, motion) : '';
  const canCompare = !!motion && (motion.comparable.left || motion.comparable.right);
  const canObserveBoth =
    usable && motion.sideDifference !== null && (!comparison || motionB?.sideDifference != null);
  const display = { privacy, joint, showGuide, showAngles, showTrace, inspect };
  const trailsReady = [motion, motionB].some((sample) => {
    const previous = sample?.history.at(-2);
    return (
      sample &&
      previous &&
      sample.t - previous.t < trailSeconds &&
      sides.some((side) => sample[side].angle !== null && previous.centers?.[side])
    );
  });
  function clearTrails() {
    primary.clearTrails();
    secondary.clearTrails();
  }

  useEffect(() => {
    const element = video.current;
    if (!element || !stream) return;
    return connectPreview(element, stream, () => {
      stop();
      setError('미리보기를 열 수 없습니다. 카메라를 다시 켜 주세요.');
    });
  }, [stream, stop, setError, video]);

  function update(next: Motion | null) {
    if (!next) {
      hand.current.start = -1;
      return;
    }
    if (!hand.current.enabled) return;
    const nose = next.points[0];
    const raised =
      visible(nose) && [next.points[15], next.points[16]].some((w) => visible(w) && w.y < nose.y);
    if (!raised || (!next.comparable.left && !next.comparable.right)) {
      hand.current.start = -1;
    } else if (hand.current.start < 0) {
      hand.current.start = next.t;
    } else if (next.t - hand.current.start >= 0.45) {
      setReference(next);
      setHandCapture(false);
      hand.current.enabled = false;
      setNotice('손을 든 순간을 기준으로 정했습니다.');
    }
  }
  const refresh = (next: Joint) => {
    primary.refresh(next);
    secondary.refresh(next);
    setJoint(next);
    setReference(null);
    setNotice('');
    hand.current.start = -1;
  };

  function trackingState(observation: ReturnType<typeof usePoseTracking>, sample: Motion | null) {
    if (observation.status === 'unavailable') return '자동 추적을 열 수 없어요.';
    if (observation.status === 'loading') return '이 기기에서 분석 준비 중';
    if (observation.interrupted) return '추적이 끊겨 측정을 멈췄어요.';
    if (!sample) return '관절 찾는 중';
    if (sample.visibility === 'hidden' && sample.issues.left?.kind === 'overlap')
      return '좌우가 겹쳐 숫자를 숨겼어요.';
    return guidance[sample.visibility];
  }

  const statusText = !active
    ? requesting
      ? '카메라 권한을 확인해 주세요.'
      : '카메라 꺼짐'
    : trackingState(primary, motion);

  return (
    <section
      className="pose-lens"
      data-comparing={!!comparison}
      aria-label="관절 움직임 관찰"
      data-engine={active ? status : 'off'}
      data-points={active && motion ? motion.points.length : 0}
      data-testid={clip ? 'ai-coach-recorded-panel' : 'pose-camera-panel'}
    >
      <div className="pose-screen">
        <div className="pose-screen__frame">
          {active ? (
            <ObservationVideo
              {...display}
              video={video}
              src={clip?.url}
              label={clip ? '녹화 영상' : '실시간 카메라'}
              slot={comparison ? 'A' : undefined}
              mirrored={mirrored}
              motion={motion}
              reference={reference}
              partial={drawing ? marks.partial : undefined}
              annotations={marks.shapes.filter(
                (shape) => Math.abs(shape.timestampSec - cursor) < 0.12,
              )}
              onPoint={
                clip && drawing && !playing
                  ? (e) => {
                      const source = video.current;
                      if (source)
                        marks.place(
                          e,
                          cursor,
                          { width: source.videoWidth, height: source.videoHeight },
                          mirrored,
                        );
                    }
                  : undefined
              }
              onDimensions={clip ? player.metadata : undefined}
              onTime={clip ? player.setCursor : undefined}
              onError={() => {
                if (stream) stop();
                if (clip) player.pause();
                setError('영상을 재생할 수 없어요. 다른 파일이나 카메라를 선택하세요.');
              }}
            />
          ) : (
            <div className="pose-off">
              <CameraOff size={40} strokeWidth={1.4} aria-hidden />
            </div>
          )}
          {comparison && (
            <ObservationVideo
              {...display}
              key={comparison}
              video={player.other}
              src={comparison}
              label="비교 영상"
              slot="B"
              motion={motionB}
              onDimensions={player.metadataB}
              onTime={player.setCursorB}
              onError={player.rejectComparison}
            />
          )}
          {capturing && <span className="pose-recording">녹화 중 · 소리 없음</span>}
        </div>
        <div className="pose-controls">
          {cameraMode ? (
            <>
              <button
                type="button"
                className="pose-primary"
                data-testid="ai-coach-toggle-run"
                onClick={() => (stream || requesting ? stop() : void media.start())}
              >
                {stream || requesting ? (
                  <CameraOff size={17} aria-hidden />
                ) : (
                  <Camera size={17} aria-hidden />
                )}
                {requesting
                  ? '연결 취소'
                  : stream
                    ? capturing
                      ? '녹화 취소'
                      : '카메라 끄기'
                    : '카메라 켜기'}
              </button>
              {stream && privacy === 'mirror' && (
                <button
                  type="button"
                  data-testid="ai-coach-record-camera-clip"
                  onClick={media.toggleCapture}
                >
                  <Video size={17} aria-hidden />
                  {capturing ? '녹화 마치기' : '원본 녹화'}
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                className="pose-primary"
                data-testid="ai-coach-toggle-run"
                disabled={!player.canPlay}
                onClick={() => void player.toggle()}
              >
                {playing ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}
                {playing ? '멈춤' : comparison ? '함께 재생' : '재생'}
              </button>
              <ClipInput replace onOpen={media.playClip} />
            </>
          )}
        </div>
        {clip && <ClipNavigation player={player} />}
      </div>
      <div className="pose-readings">
        <div className="pose-readings__head">
          <label className="pose-select">
            <span className="sr-only">관찰할 관절</span>
            <select value={joint} onChange={(e) => refresh(e.target.value as Joint)}>
              {Object.entries(joints).map(([key, item]) => (
                <option key={key} value={key}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={!canCompare && !reference}
            aria-pressed={!!reference}
            onClick={() => {
              setReference(reference ? null : motion);
              setNotice('');
            }}
            data-testid="pose-reference"
          >
            <ScanLine size={16} aria-hidden />
            {reference ? '기준 해제' : '기준 잡기'}
          </button>
        </div>
        {canObserveBoth && (
          <p className="pose-focus" data-testid="pose-observation-cue">
            {exerciseFocus(exercise, joint).cue}
          </p>
        )}
        <p className="pose-state" role="status" data-ready={usable}>
          {comparison
            ? 'A · ' + statusText + '　B · ' + trackingState(secondary, motionB)
            : statusText}
        </p>
        {active &&
          (status === 'unavailable' || (comparison && secondary.status === 'unavailable')) && (
            <div className="pose-row">
              <button
                type="button"
                onClick={() => {
                  if (status === 'unavailable') primary.retry();
                  if (comparison && secondary.status === 'unavailable') secondary.retry();
                }}
              >
                추적 다시 시도
              </button>
              {privacy !== 'mirror' && (
                <button type="button" onClick={() => setPrivacy('mirror')}>
                  원본 보기
                </button>
              )}
            </div>
          )}
        {motion || comparison || (active && status !== 'unavailable') ? (
          <MotionChart
            joint={joint}
            mirrored={mirrored}
            onInspect={setInspect}
            motion={motion}
            reference={motion && reference?.aspectRatio === motion.aspectRatio ? reference : null}
            idle={!active}
            comparison={comparison ? motionB : undefined}
            alignedPause={player.alignedPause}
          />
        ) : (
          <p className="pose-hint">
            {active
              ? clip
                ? '영상에 직접 점을 찍어 각도를 확인할 수 있어요.'
                : '카메라만 표시합니다.'
              : '기기를 고정하고 관찰할 관절이 가려지지 않게 자리를 잡으세요.'}
          </p>
        )}
        {active && (
          <AttemptReview
            key={joint + '-' + comparison}
            joint={joint}
            primary={primary.attempts}
            secondary={comparison ? secondary.attempts : undefined}
            current={motion}
            other={motionB}
            jump={
              clip && player.duration && player.canPlay
                ? (a, b) => {
                    player.seekMoments(a, b);
                    video.current
                      ?.closest('.pose-screen__frame')
                      ?.scrollIntoView?.({ block: 'nearest' });
                  }
                : undefined
            }
          />
        )}
        <details className="pose-details">
          <summary>
            {comparison ? 'A 기록과 기준선' : '비교와 기록'}
            <ChevronDown size={16} aria-hidden />
          </summary>
          <div className="pose-detail-body">
            <dl>
              {sides.map((side) => {
                const value = motion?.[side];
                return (
                  <div key={side}>
                    <dt>{sideLabels[side]}</dt>
                    <dd>
                      {value && value.angle !== null && value.min !== null && value.max !== null
                        ? Math.round(value.min) + '–' + Math.round(value.max) + '°'
                        : '—'}
                      {' · '}
                      {active && value && value.speed !== null
                        ? Math.round(value.speed) + '°/초'
                        : '—'}
                    </dd>
                  </div>
                );
              })}
            </dl>
            <div className="pose-row">
              <button
                type="button"
                disabled={!note}
                data-testid="ai-coach-save-log-btn"
                onClick={() => {
                  if (motion && note) setNotice(onSave(note, motion));
                }}
              >
                기록 남기기
              </button>
              <button
                type="button"
                disabled={!note}
                data-testid="ai-coach-export-gemini-video-review"
                onClick={() => {
                  if (motion && note) downloadReport(note, motion, marks.notes);
                }}
              >
                <Download size={16} aria-hidden />
                기록 받기
              </button>
              <button type="button" onClick={() => refresh(joint)}>
                관찰 초기화
              </button>
            </div>
            <p>
              촬영 방향이 다르면 같은 자세도 달라 보여요. 관절이 겹치거나 화면 가장자리에 있으면
              차이를 숨겨요.
            </p>
            <p>
              한쪽 각도가 25° 이상 변했다가 시작 각도 근처로 돌아와야 1회로 셉니다. 시간은 마지막
              왕복에 걸린 초입니다. 영상 위치나 관절을 바꾸면 새로 셉니다. 연속으로 확인한 왕복은
              주요 장면에서 다시 볼 수 있어요.
            </p>
          </div>
        </details>
        {notice && (
          <p className="pose-notice" role="status">
            {notice}
          </p>
        )}
      </div>
      {clip && (
        <details className="pose-details" onToggle={(e) => setDrawing(e.currentTarget.open)}>
          <summary>
            {comparison ? '영상 A에 표시' : '영상에 표시'}
            <ChevronDown size={16} aria-hidden />
          </summary>
          <AnnotationTools
            marks={marks}
            stamp={
              motion && usable && !playing
                ? () =>
                    marks.stamp(cursor, {
                      motion,
                      joint,
                      width: video.current?.videoWidth || 640,
                      height: video.current?.videoHeight || 480,
                    })
                : undefined
            }
          />
          {marks.shapes.length > 0 && (
            <div className="pose-row">
              {marks.shapes.map((shape) => (
                <button type="button" key={shape.id} onClick={() => seek(shape.timestampSec)}>
                  {shape.timestampSec.toFixed(1)}초 · {shape.labelKo}
                </button>
              ))}
            </div>
          )}
        </details>
      )}
      <details className="pose-details" data-testid="ai-coach-vision-benchmark-strip">
        <summary>
          화면과 분석 설정
          <ChevronDown size={16} aria-hidden />
        </summary>
        <div className="pose-detail-body">
          <PrivacyModes value={privacy} change={setPrivacy} disabled={capturing} />
          <div className="pose-row">
            <button
              type="button"
              data-testid="ai-coach-protractor-toggle"
              aria-pressed={showAngles}
              onClick={() => setAngles(!showAngles)}
            >
              각도 표시
            </button>
            <button
              type="button"
              data-testid="ai-coach-trail-ribbon-toggle"
              aria-pressed={showTrace}
              onClick={() => {
                clearTrails();
                setTracePreference(!showTrace);
              }}
            >
              이동 궤적
            </button>
            {showTrace && (
              <button
                type="button"
                data-testid="pose-clear-trails"
                disabled={!trailsReady}
                onClick={() => {
                  clearTrails();
                  setNotice('지금까지의 궤적만 지웠어요.');
                }}
              >
                궤적 지우기
              </button>
            )}
            <button
              type="button"
              data-testid="ai-coach-framing-toggle"
              aria-pressed={showGuide}
              onClick={() => setGuide(!showGuide)}
            >
              촬영선
            </button>
            {cameraMode ? (
              <>
                <button
                  type="button"
                  data-testid="ai-coach-air-gesture-toggle"
                  aria-pressed={handCapture}
                  onClick={() => {
                    hand.current = { enabled: !handCapture, start: -1 };
                    setHandCapture(!handCapture);
                  }}
                >
                  손들어 기준 잡기
                </button>
                <button
                  type="button"
                  disabled={capturing || requesting}
                  onClick={() =>
                    void media.start(facing === 'environment' ? 'user' : 'environment')
                  }
                >
                  카메라 전환
                </button>
              </>
            ) : (
              <button type="button" onClick={media.discard}>
                영상 닫기
              </button>
            )}
          </div>
          {showTrace && (
            <p>
              연해지는 선은 최근 {trailSeconds}초 동안 {joints[joint].label} 중심이 지나온 길이에요.
              가려진 구간은 잇지 않아요.
            </p>
          )}
          {reduced && tracePreference === null && (
            <p>기기의 동작 줄이기 설정에 따라 궤적을 숨겼어요.</p>
          )}
          <p>
            윤곽과 관절 모드에서는 영상 원본을 숨깁니다. 녹화는 원본 모드에서만 가능하며, 창을
            닫으면 영상이 사라집니다.
          </p>
          <p>
            한 명을 기준으로 33개 지점을 추정합니다. 보이지 않는 관절은 비워 두고 여러 명을 감지하면
            측정을 멈춥니다. 선택한 동작의 정확도를 판정하지 않습니다.
          </p>
          <div className="pose-row">
            <a
              href="https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker"
              target="_blank"
              rel="noreferrer"
            >
              추적 원리
            </a>
            <a
              href="https://www.kinovea.org/help/en/measurement/angle.html"
              target="_blank"
              rel="noreferrer"
            >
              화면 각도 원리
            </a>
            <a href="https://arxiv.org/abs/2206.11678" target="_blank" rel="noreferrer">
              BlazePose 연구
            </a>
            <a href="https://doi.org/10.1371/journal.pone.0293917" target="_blank" rel="noreferrer">
              가림의 영향
            </a>
            <a href="/models/pose/NOTICE.txt" target="_blank" rel="noreferrer">
              모델 출처
            </a>
          </div>
        </div>
      </details>
    </section>
  );
}
