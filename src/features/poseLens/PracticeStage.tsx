import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, Maximize2, Orbit, Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import type { PilatesExercise } from '../../types/pilates';
import { ExerciseMotionArtwork } from '../../components/ExerciseMotionArtwork';
import { AtelierGlbApparatusViewport } from '../../components/AtelierGlbApparatusViewport';
import { CoachKineticSchematicStrip } from '../../components/StudioVisualIntelligenceCharts';
import {
  COACH_SIM_FAULT_PRESETS,
  TEMPO_CADENCE_PRESETS,
  evaluateSimulatedKinematicFrame,
  type CoachSimFaultId,
  type ExerciseAiCoachProfile,
  type TempoPresetId,
} from '../../utils/realtimeAiCoachEngine';
import {
  loadSkillMasteryMap,
  playStudioBreathMetronomeChime,
} from '../../utils/competitorStudioOpsAndMastery';
import {
  drawTelestrationShapesOnCanvas,
  type WebcamPrivacyFilterMode,
} from '../../utils/telePilatesAndCoPilotEngine';
import { useAnnotations } from './annotations';
import { AnnotationTools } from './AnnotationTools';
import { ClipInput } from './ClipControls';
import { PrivacyModes } from './PrivacyModes';

const Studio3D = lazy(() =>
  import('../../components/StudioInteractive3DViewport').then((m) => ({
    default: m.StudioInteractive3DViewport,
  })),
);

interface Props {
  exercise: PilatesExercise;
  profile: ExerciseAiCoachProfile;
  sample: boolean;
  privacy: WebcamPrivacyFilterMode;
  setPrivacy: (mode: WebcamPrivacyFilterMode) => void;
  onOpen: (file: File) => void;
}

function speak(text: string) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  window.speechSynthesis.cancel();
  const phrase = new SpeechSynthesisUtterance(text);
  phrase.lang = 'ko-KR';
  window.speechSynthesis.speak(phrase);
}

function tempoCurve(peak: number, release: number, cycle: number) {
  const x = (second: number) => 6 + (288 * second) / cycle;
  const rise = x((0.6 + peak) / 2);
  const fall = x((release + cycle) / 2);
  return (
    'M6 60 H' +
    x(0.6) +
    ' C' +
    rise +
    ' 60 ' +
    rise +
    ' 11 ' +
    x(peak) +
    ' 11 H' +
    x(release) +
    ' C' +
    fall +
    ' 11 ' +
    fall +
    ' 60 294 60'
  );
}

// Demonstrations have no access to the measurement ledger or to practice-log writes.
export function PracticeStage({ exercise, profile, sample, privacy, setPrivacy, onOpen }: Props) {
  const [tempo, setTempo] = useState<TempoPresetId>(profile.defaultTempoId);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [sets, setSets] = useState(profile.recommendedSets);
  const [reps, setReps] = useState(profile.recommendedReps);
  const [show3d, setShow3d] = useState(false);
  const [showApparatus, setShowApparatus] = useState(false);
  const [floating, setFloating] = useState(false);
  const [voice, setVoice] = useState(false);
  const [bell, setBell] = useState(false);
  const [example, setExample] = useState<CoachSimFaultId>('ideal');
  const [history] = useState(loadSkillMasteryMap);
  const canvas = useRef<HTMLCanvasElement>(null);
  const marks = useAnnotations();
  const timing = TEMPO_CADENCE_PRESETS[tempo];
  const peak = 0.6 + timing.concentricSec;
  const release = peak + timing.holdSec;
  const cycle =
    release +
    (example === 'rushed-return'
      ? Math.max(0.45, timing.eccentricSec * 0.36)
      : timing.eccentricSec);
  const count = reps * sets * (profile.isUnilateral ? 2 : 1);
  const end = cycle * count;
  const index = Math.min(count - 1, Math.floor(elapsed / cycle));
  const t = elapsed - index * cycle;
  const phase =
    t < 0.6 ? 'setup' : t < peak ? 'concentric' : t < release ? 'peak-hold' : 'eccentric';
  const artwork = t < peak * 0.6 ? 'start' : t < release ? 'middle' : 'end';
  const breath =
    phase === 'concentric'
      ? profile.concentricBreath
      : phase === 'eccentric'
        ? profile.eccentricBreath
        : 'steady';
  const phrase =
    phase === 'setup'
      ? '준비'
      : phase === 'peak-hold'
        ? '유지'
        : phase === 'concentric'
          ? '움직이기'
          : '돌아오기';
  const side = profile.isUnilateral ? (Math.floor(index / reps) % 2 === 0 ? '왼쪽' : '오른쪽') : '';
  const sim = evaluateSimulatedKinematicFrame(t, timing, example);
  const excursion = Math.round(sim.excursion01 * 100);

  function seek(time: number) {
    setPlaying(false);
    setElapsed(Math.min(end, Math.max(0, time)));
    marks.choose(marks.tool);
  }

  useEffect(() => {
    if (!playing) return;
    let previous = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = (now - previous) / 1000;
      previous = now;
      setElapsed((v) => Math.min(end, v + delta * speed));
    }, 65);
    const hide = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [playing, speed, end]);
  useEffect(() => {
    if (playing && elapsed >= end) {
      const id = requestAnimationFrame(() => setPlaying(false));
      return () => cancelAnimationFrame(id);
    }
  }, [playing, elapsed, end]);
  useEffect(() => {
    if (!playing) return;
    if (bell) playStudioBreathMetronomeChime(phase);
    if (voice)
      speak((phase === 'setup' && side ? side + ' ' : '') + profile.breathGuideByPhaseKo[phase]);
    return () => {
      if (voice) window.speechSynthesis?.cancel();
    };
  }, [voice, bell, playing, phase, side, profile]);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv || typeof CanvasRenderingContext2D === 'undefined') return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    drawTelestrationShapesOnCanvas(
      ctx,
      cv.width,
      cv.height,
      marks.shapes.filter((shape) => Math.abs(shape.timestampSec - elapsed) < 0.12),
    );
  }, [marks.shapes, elapsed]);

  return (
    <section
      className="pose-practice"
      data-testid={sample ? 'ai-coach-recorded-panel' : 'pose-practice'}
    >
      {sample && (
        <div className="pose-upload">
          <ClipInput onOpen={onOpen} />
          <span>기기에서 영상을 열면 재생 구간을 분석합니다.</span>
        </div>
      )}
      {show3d ? (
        <Suspense fallback={<p role="status">3D 준비 중</p>}>
          <Studio3D exercise={exercise} compact practiceView />
        </Suspense>
      ) : (
        <div className="pose-practice__grid">
          <div className="pose-art">
            <ExerciseMotionArtwork exercise={exercise} phase={artwork} decorative={false} />
            {sample && (
              <canvas
                ref={canvas}
                width={640}
                height={400}
                aria-hidden
                onPointerDown={(e) => {
                  if (!playing) marks.place(e, elapsed);
                }}
              />
            )}
            <span className="pose-art__label">{sample ? '도해 예시' : '동작 참고'}</span>
          </div>
          <div className="pose-rhythm">
            <div className="pose-rhythm__title">
              <strong>{phrase}</strong>
              <span>
                {side} {(index % reps) + 1} / {reps}회 ·{' '}
                {Math.floor(index / (reps * (profile.isUnilateral ? 2 : 1))) + 1} / {sets}세트
              </span>
            </div>
            <svg
              className="pose-rhythm__curve"
              viewBox="0 0 300 71"
              role="img"
              aria-label="한 번의 움직임과 현재 시점"
            >
              <path
                d={tempoCurve(peak, release, cycle)}
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <circle
                cx={6 + (t / cycle) * 288}
                cy={64.7 - sim.excursion01 * 58.4}
                r="6"
                fill="#a55427"
                stroke="#fff"
                strokeWidth="1.5"
              />
            </svg>
            <p>{exercise.breathPattern || profile.breathGuideByPhaseKo[phase]}</p>
            <div className="pose-controls">
              <button
                type="button"
                className="pose-primary"
                data-testid="ai-coach-toggle-run"
                onClick={() => {
                  if (elapsed >= end) setElapsed(0);
                  setPlaying(!playing);
                }}
              >
                {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
                {playing ? '멈춤' : '따라 하기'}
              </button>
              <button
                type="button"
                aria-label="처음으로"
                data-testid="ai-coach-reset-btn"
                onClick={() => seek(0)}
              >
                <RotateCcw size={17} aria-hidden />
              </button>
              {!sample && (
                <button
                  type="button"
                  onClick={() => {
                    seek(0);
                    setShow3d(true);
                  }}
                >
                  <Orbit size={17} aria-hidden />
                  3D 보기
                </button>
              )}
            </div>
            {sample && (
              <div
                className="pose-row"
                role="group"
                aria-label="도해 시점"
                data-testid="ai-coach-recorded-pins"
              >
                {(
                  [
                    ['준비', 0],
                    ['유지', peak],
                    ['복귀', release],
                  ] as const
                ).map(([label, time]) => (
                  <button type="button" key={label} onClick={() => seek(time)}>
                    {label} {time.toFixed(1)}초
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {show3d && (
        <button type="button" onClick={() => setShow3d(false)}>
          도해로 돌아가기
        </button>
      )}
      {!show3d && (
        <details className="pose-details">
          <summary>
            속도와 소리
            <ChevronDown size={16} aria-hidden />
          </summary>
          <div className="pose-detail-body">
            <div className="pose-row">
              {sample && (
                <>
                  {[0.25, 0.5, 1].map((v) => (
                    <button
                      key={v}
                      type="button"
                      data-testid={'ai-coach-recorded-speed-' + v}
                      aria-pressed={speed === v}
                      onClick={() => setSpeed(v)}
                    >
                      {v}배속
                    </button>
                  ))}
                  <button
                    type="button"
                    data-testid="ai-coach-step-prev"
                    onClick={() => seek(elapsed - 0.2)}
                  >
                    −0.2초
                  </button>
                  <button
                    type="button"
                    data-testid="ai-coach-step-next"
                    onClick={() => seek(elapsed + 0.2)}
                  >
                    +0.2초
                  </button>
                </>
              )}
              <button
                type="button"
                data-testid="ai-coach-metronome-toggle"
                aria-pressed={bell}
                onClick={() => setBell(!bell)}
              >
                <Bell size={16} aria-hidden />
                호흡 알림
              </button>
              <button
                type="button"
                data-testid="ai-coach-voice-toggle"
                aria-pressed={voice}
                onClick={() => setVoice(!voice)}
              >
                <Volume2 size={16} aria-hidden />
                음성 안내
              </button>
            </div>
            <div className="pose-row">
              <label className="pose-select">
                리듬
                <select
                  value={tempo}
                  onChange={(e) => {
                    seek(0);
                    setTempo(e.target.value as TempoPresetId);
                  }}
                >
                  {Object.values(TEMPO_CADENCE_PRESETS).map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.concentricSec} · {preset.holdSec} · {preset.eccentricSec}초
                    </option>
                  ))}
                </select>
              </label>
              <label>
                횟수
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={reps}
                  onChange={(e) => {
                    seek(0);
                    setReps(Math.max(1, Math.min(50, Math.round(Number(e.target.value)))));
                  }}
                />
              </label>
              <label>
                세트
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={sets}
                  onChange={(e) => {
                    seek(0);
                    setSets(Math.max(1, Math.min(10, Math.round(Number(e.target.value)))));
                  }}
                />
              </label>
            </div>
          </div>
        </details>
      )}
      <details className="pose-details" data-testid="ai-coach-vision-benchmark-strip">
        <summary>
          {sample ? '예시 영상에 표시' : '기구와 연습 도구'}
          <ChevronDown size={16} aria-hidden />
        </summary>
        <div className="pose-detail-body">
          {sample && (
            <>
              <AnnotationTools
                marks={marks}
                sample
                stamp={() => {
                  seek(elapsed);
                  marks.stamp(elapsed);
                }}
              />
              <span>다음 영상 표시 방식</span>
              <PrivacyModes value={privacy} change={setPrivacy} />
            </>
          )}
          <div className="pose-row">
            <button
              type="button"
              data-testid="ai-coach-pip-hud-toggle"
              aria-pressed={floating}
              onClick={() => setFloating(!floating)}
            >
              <Maximize2 size={16} aria-hidden />
              작은 창
            </button>
            <button
              type="button"
              data-testid="ai-coach-atelier-glb-toggle"
              aria-pressed={showApparatus}
              onClick={() => setShowApparatus(!showApparatus)}
            >
              <Orbit size={16} aria-hidden />
              기구 돌려보기
            </button>
          </div>
          {showApparatus && (
            <AtelierGlbApparatusViewport
              exercise={exercise}
              coachTempoId={tempo}
              liveExcursionPct={excursion}
              compact
              dataTestId="ai-coach-atelier-glb-viewport"
            />
          )}
          <div className="pose-row">
            {COACH_SIM_FAULT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                aria-pressed={example === preset.id}
                data-testid={'ai-coach-fault-' + preset.id}
                onClick={() => {
                  seek(0);
                  setExample(preset.id);
                }}
              >
                {preset.labelKo}
              </button>
            ))}
          </div>
          <p>{COACH_SIM_FAULT_PRESETS.find((p) => p.id === example)?.descriptionKo}</p>
          <p data-testid="ai-coach-angle-summary">
            척추축과 좌우 대칭 편차는 촬영 방향에 따라 다르게 보입니다.
          </p>
          <span data-testid="ai-coach-gpu-pose-badge" data-backend="off">
            영상 추적 꺼짐
          </span>
          <span data-testid="ai-coach-mastery-badge">
            이전 통과 기록 {Math.min(2, history[exercise.id]?.passCount ?? 0)}/2
          </span>
          <CoachKineticSchematicStrip
            exercise={exercise}
            excursionPct={excursion}
            artworkPhase={artwork}
            breathAction={breath}
            onSelectPhaseCut={(cut) =>
              seek(cut === 'start' ? 0 : cut === 'middle' ? peak : release)
            }
          />
        </div>
      </details>
      {floating && (
        <aside
          className="pf-ai-coach__pip-dock"
          data-testid="ai-coach-pip-hud-dock"
          aria-label="연습 안내"
        >
          <strong>
            {exercise.nameKo} · {phrase}
          </strong>
          <span>{profile.breathGuideByPhaseKo[phase]}</span>
          <button type="button" onClick={() => setFloating(false)}>
            닫기
          </button>
        </aside>
      )}
    </section>
  );
}
