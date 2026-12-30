import type { ChangeEvent } from 'react';
import { ChevronDown, FileVideo, Repeat2, RotateCcw, StepBack, StepForward } from 'lucide-react';
import type { ClipPlayback } from './useClipPlayback';
import type { ClipTimes } from './clipTimeline';

export function ClipInput({
  onOpen,
  replace = false,
  compare = false,
}: {
  onOpen: (file: File) => void;
  replace?: boolean;
  compare?: boolean;
}) {
  const choose = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file) onOpen(file);
  };
  return (
    <label className={'pose-file' + (replace || compare ? '' : ' pose-primary')}>
      <FileVideo size={17} aria-hidden />
      {compare ? (replace ? 'B 바꾸기' : '비교 영상 열기') : replace ? '영상 바꾸기' : '영상 열기'}
      <input
        type="file"
        accept="video/*"
        onChange={choose}
        data-testid={compare ? 'pose-comparison-input' : 'ai-coach-upload-video-input'}
      />
    </label>
  );
}

function Clock({
  label,
  letter,
  selected,
  focus,
  cursor,
  duration,
  seek,
  start,
  end,
}: {
  label: string;
  letter?: string;
  selected: boolean;
  focus: () => void;
  cursor: number;
  duration: number;
  seek: (value: number) => void;
  start: number;
  end: number;
}) {
  return (
    <div className="pose-navigation__timeline">
      {letter && (
        <strong aria-hidden data-active={selected}>
          {letter}
        </strong>
      )}
      <div className="pose-navigation__track">
        {duration > 0 && (start > 0 || end < duration) && (
          <i
            aria-hidden
            style={{
              left: (100 * start) / duration + '%',
              right: (100 * (duration - end)) / duration + '%',
            }}
          />
        )}
        <input
          type="range"
          aria-label={label}
          min={0}
          max={duration}
          step={0.01}
          aria-valuetext={cursor.toFixed(2) + '초'}
          value={Math.min(duration, cursor)}
          disabled={duration <= 0}
          onFocus={focus}
          onChange={(event) => seek(Number(event.target.value))}
        />
      </div>
      <span>
        {cursor.toFixed(2)} / {duration > 0 ? duration.toFixed(1) : '—'}초
      </span>
    </div>
  );
}

function markLabel(value: ClipTimes, paired: boolean) {
  return paired
    ? 'A ' + value.a.toFixed(2) + '초 · B ' + value.b.toFixed(2) + '초'
    : value.a.toFixed(2) + '초';
}

export function ClipNavigation({ player }: { player: ClipPlayback }) {
  const {
    speed,
    setSpeed,
    seek,
    seekOther,
    cursor,
    duration,
    cursorB,
    durationB,
    section,
    loop,
    setLoop,
    hasSelection,
    comparison,
    mark,
    hint,
    replaceComparison,
    stepTrack,
    canStepFrame,
    stepping,
    pauses,
    reset,
  } = player;
  const paired = !!comparison;
  const canMark = player.canPlay && duration > 0;
  const trackLabel = paired ? stepTrack.toUpperCase() + ' ' : '';
  const canStep = !stepping && (stepTrack === 'a' ? duration : durationB) > 0;
  return (
    <div className="pose-navigation">
      <Clock
        label="영상 위치"
        letter={paired ? 'A' : undefined}
        selected={stepTrack === 'a'}
        focus={() => player.focusTrack('a')}
        duration={duration}
        cursor={cursor}
        seek={seek}
        start={section.start.a}
        end={section.end.a}
      />
      {paired && (
        <Clock
          label="비교 영상 위치"
          letter="B"
          selected={stepTrack === 'b'}
          focus={() => player.focusTrack('b')}
          duration={durationB}
          cursor={cursorB}
          seek={seekOther}
          start={section.start.b}
          end={section.end.b}
        />
      )}
      {paired && !duration && (
        <p className="pose-hint" role="status">
          첫 영상의 길이가 확인돼야 함께 재생할 수 있어요.
        </p>
      )}
      <details className="pose-details">
        <summary data-testid="pose-playback-tools">
          <span>
            {loop
              ? '구간 반복 켜짐'
              : canStepFrame
                ? '속도 · 프레임 · 반복 · 비교'
                : '속도 · 반복 · 비교'}
            {speed !== 1 && ' · ' + speed + '배속'}
          </span>
          <ChevronDown size={16} aria-hidden />
        </summary>
        <div className="pose-detail-body">
          <div className="pose-row pose-navigation__steps">
            <label className="pose-select">
              <span className="sr-only">재생 속도</span>
              <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
                {[0.25, 0.5, 0.75, 1].map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}배속
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              data-testid="ai-coach-step-prev"
              disabled={!canStep}
              aria-label={trackLabel + (canStepFrame ? '이전 프레임' : '0.2초 뒤로')}
              onClick={() => void player.step(-1)}
            >
              {canStepFrame ? (
                <>
                  <StepBack size={15} aria-hidden />
                  {trackLabel}이전
                </>
              ) : (
                trackLabel + '−0.2초'
              )}
            </button>
            <button
              type="button"
              data-testid="ai-coach-step-next"
              disabled={!canStep}
              aria-label={trackLabel + (canStepFrame ? '다음 프레임' : '0.2초 앞으로')}
              onClick={() => void player.step(1)}
            >
              {canStepFrame ? (
                <>
                  {trackLabel}다음
                  <StepForward size={15} aria-hidden />
                </>
              ) : (
                trackLabel + '+0.2초'
              )}
            </button>
            <button
              type="button"
              data-testid="ai-coach-reset-btn"
              onClick={reset}
              aria-label="구간을 지우고 처음으로"
            >
              <RotateCcw size={16} aria-hidden />
            </button>
          </div>
          {player.stepNotice && <p role="status">{player.stepNotice}</p>}
          <div className="pose-row">
            <button
              type="button"
              disabled={!canMark}
              title="지금 장면을 시작점으로"
              onClick={() => mark('start')}
              data-testid="pose-start-marker"
            >
              시작점
            </button>
            <button
              type="button"
              disabled={!canMark}
              title="지금 장면을 끝점으로 정하고 시작점으로 돌아가기"
              onClick={() => mark('end')}
              data-testid="pose-end-marker"
            >
              끝점
            </button>
            <button
              type="button"
              disabled={!canMark}
              aria-pressed={loop}
              onClick={() => setLoop(!loop)}
              data-testid="pose-loop"
            >
              <Repeat2 size={16} aria-hidden />
              구간 반복
            </button>
          </div>
          {hasSelection && (
            <p className="pose-interval" data-testid="pose-interval">
              {markLabel(section.start, paired)} → {markLabel(section.end, paired)}
              {paired && Math.abs(section.ratio - 1) > 0.001 && <span> · B 속도 자동 맞춤</span>}
            </p>
          )}
          <div className="pose-row">
            {pauses.length > 0 && (
              <label className="pose-select">
                <span className="sr-only">멈춘 장면 다시 보기</span>
                <select value="" onChange={(event) => seek(Number(event.target.value))}>
                  <option value="" disabled>
                    {paired ? 'A 멈춘 장면' : '멈춘 장면'}
                  </option>
                  {pauses.map(({ time, visits }) => (
                    <option value={time} key={time}>
                      {time.toFixed(2)}초 · {visits}회
                    </option>
                  ))}
                </select>
              </label>
            )}
            <ClipInput compare replace={paired} onOpen={replaceComparison} />
            {paired && (
              <button type="button" onClick={() => replaceComparison()}>
                비교 닫기
              </button>
            )}
          </div>
          {paired && (
            <p>
              A와 B에서 같은 장면을 골라 시작점을 누르세요. 끝점도 맞추면 두 구간이 함께 끝납니다.
              구간 안에서 멈추면 두 영상의 각도 차이를 볼 수 있어요.
            </p>
          )}
        </div>
      </details>
      {player.adjusted && !hint && (
        <p className="pose-hint">재생을 누르면 지금 맞춘 두 장면부터 시작합니다.</p>
      )}
      {hint && (
        <p role="alert" className="pose-error">
          {hint}
        </p>
      )}
    </div>
  );
}
