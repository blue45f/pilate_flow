import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Pause, Play, Route } from 'lucide-react';
import type { PilatesExercise } from '../../types/pilates';
import type { Concept } from './types';
import { ConceptFigure } from './ConceptFigure';
import { poseTrace, traceIntervals, type MotionTrace, type TracePose, type XY } from './poseTrace';

const xy = ([x, y]: XY) => x.toFixed(2) + ' ' + y.toFixed(2);
const stageLabels = ['준비', '움직임', '돌아오기'] as const;

function Body({ pose: p, unit }: { pose: TracePose; unit: number }) {
  const segment = (a: XY, b: XY, width: number, color: string) => (
    <path d={`M${xy(a)} L${xy(b)}`} stroke={color} strokeWidth={width * unit} />
  );
  return (
    <>
      {segment(p.lSh, p.lElb, 0.09, '#af8881')}
      {segment(p.lElb, p.lWr, 0.068, '#a9796a')}
      {segment(p.lHip, p.lKnee, 0.132, '#698879')}
      {segment(p.lKnee, p.lAnkle, 0.085, '#698879')}
      {segment(p.lAnkle, p.lToe, 0.07, '#698879')}
      {segment(p.lHip, p.rHip, 0.17, '#315a4e')}
      {segment(p.chest, p.headPos, 0.09, '#d89977')}
      <circle cx={p.headPos[0]} cy={p.headPos[1]} r={unit * 0.104} fill="#583c33" />
      <path
        d={`M${xy(p.pelvis)} Q${xy(p.spineMid)} ${xy(p.chest)}`}
        stroke="#d87866"
        strokeWidth={unit * 0.18}
      />
      {segment(p.lSh, p.rSh, 0.116, '#da806c')}
      {segment(p.rHip, p.rKnee, 0.146, '#214c3c')}
      {segment(p.rKnee, p.rAnkle, 0.092, '#214c3c')}
      {segment(p.rAnkle, p.rToe, 0.07, '#214c3c')}
      {segment(p.rSh, p.rElb, 0.094, '#eda082')}
      {segment(p.rElb, p.rWr, 0.074, '#cc744c')}
      {[p.rAnkle, p.rKnee, p.rWr, p.rElb, p.rSh, p.pelvis].map(([x, y], index) => (
        <circle cx={x} cy={y} key={index} r={2.3} fill="#fffbf1" />
      ))}
    </>
  );
}

function between(a: TracePose, b: TracePose, t: number) {
  const pose = { ...a };
  for (const key of Object.keys(pose) as (keyof TracePose)[]) {
    const [x, y] = a[key];
    pose[key] = [x + (b[key][0] - x) * t, y + (b[key][1] - y) * t];
  }
  return pose;
}

function TraceFigure({ trace }: { trace: MotionTrace }) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState<number>(trace.stops[1]);
  const cursor = useRef(progress);
  const labelId = useId();
  const captionId = useId();
  const { duration, frames, path, label, joint, scale } = trace;
  const route = useMemo(() => 'M' + path.map(xy).join(' L'), [path]);

  function seek(position: number) {
    setPlaying(false);
    cursor.current = position;
    setProgress(position);
  }

  useEffect(() => {
    if (!playing) return;
    let handle = 0;
    let last: number | undefined;
    const stop = () => {
      if (document.hidden) setPlaying(false);
    };
    const tick = (time: number) => {
      cursor.current = Math.min(1, cursor.current + (time - (last ?? time)) / duration);
      last = time;
      setProgress(cursor.current);
      if (cursor.current === 1) setPlaying(false);
      else handle = requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange', stop);
    handle = requestAnimationFrame(tick);
    return () => {
      document.removeEventListener('visibilitychange', stop);
      cancelAnimationFrame(handle);
    };
  }, [duration, playing]);

  const frame = progress * traceIntervals;
  const index = Math.floor(frame);
  const pose = between(frames[index], frames[Math.min(index + 1, traceIntervals)], frame - index);
  const [x, y] = pose[joint];
  const heading = label + ' · ' + trace.angle + ' 본 경로';
  const stage = trace.stageAt(progress);
  const caption = trace.instructions[stage];
  const travelled = path.slice(stage === 2 ? trace.returnFrame : 0, index + 1);
  travelled.push(pose[joint]);
  const unit = Math.min(162, scale);
  return (
    <figure className="theory-figure theory-trace">
      <strong id={labelId}>{heading}</strong>
      <div className="theory-compare" role="group" aria-label={label + ' 경로의 세 단계'}>
        {stageLabels.map((name, i) => (
          <button
            type="button"
            key={name}
            aria-pressed={stage === i}
            aria-controls={captionId}
            onClick={() => seek(trace.stops[i])}
          >
            {name}
          </button>
        ))}
      </div>
      <svg
        viewBox="0 0 360 192"
        role="img"
        aria-labelledby={labelId}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <desc>옅은 그림은 준비 자세예요. 점선은 {label}의 전체 경로, 실선은 지금까지 움직인 구간이에요.</desc>
        <g opacity=".16">
          <Body pose={frames[0]} unit={unit} />
        </g>
        <Body pose={pose} unit={unit} />
        <path d={route} stroke="#fffbef" strokeWidth="5.5" />
        <path d={route} stroke="#975046" strokeWidth="2.4" strokeDasharray="4 5" />
        {stage !== 0 && (
          <path d={'M' + travelled.map(xy).join(' L')} stroke="#ab3b27" strokeWidth="3" />
        )}
        <circle
          cx={path[0][0]}
          cy={path[0][1]}
          r="4"
          stroke="#a33e31"
          strokeWidth="2"
          fill="#fff"
        />
        <circle cx={x} cy={y} r="6.5" fill="#ab3b27" stroke="#fffcf4" strokeWidth="2.5" />
      </svg>
      <div className="theory-trace-player">
        <button
          type="button"
          aria-label={playing ? '경로 멈추기' : '경로 재생'}
          onClick={() => {
            if (!playing && cursor.current >= 1) cursor.current = 0;
            setPlaying(!playing);
          }}
        >
          {playing ? <Pause aria-hidden size={16} /> : <Play aria-hidden size={16} />}
        </button>
        <input
          type="range"
          value={Math.round(progress * 100)}
          min={0}
          max={100}
          aria-label={label + ' 경로 살펴보기'}
          aria-valuetext={caption}
          onChange={(event) => seek(Number(event.target.value) / 100)}
        />
      </div>
      <figcaption id={captionId} aria-live={playing ? 'off' : 'polite'}>{caption}</figcaption>
    </figure>
  );
}

export function MotionFigure({ exercise, topic }: { exercise: PilatesExercise; topic: Concept }) {
  const trace = useMemo(() => poseTrace(exercise), [exercise]);
  const [showTrace, setTrace] = useState(false);
  if (!trace) return <ConceptFigure topic={topic} exercise={exercise} />;
  return (
    <div className="theory-illustrations">
      {showTrace ? (
        <TraceFigure key={exercise.id} trace={trace} />
      ) : (
        <ConceptFigure topic={topic} exercise={exercise} />
      )}
      <button className="theory-swap-figure" type="button" onClick={() => setTrace(!showTrace)}>
        <Route size={18} aria-hidden />
        {showTrace ? '원리 그림 보기' : trace.label + ' 경로 보기'}
      </button>
    </div>
  );
}
