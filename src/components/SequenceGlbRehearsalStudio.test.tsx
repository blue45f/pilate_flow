import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PilatesExercise, SequenceStep } from '../types/pilates';
import { buildViewportMeshPrefetchPayload } from '../utils/atelierGlbViewportGeometry';
import type { RehearsalSpeechBridge } from '../utils/sequenceGlbRehearsalEngine';
import { SequenceGlbRehearsalStudio } from './SequenceGlbRehearsalStudio';

vi.mock('./AtelierGlbApparatusViewport', () => ({
  AtelierGlbApparatusViewport: ({ exercise }: { exercise: PilatesExercise }) => (
    <div data-testid="preview">{exercise.id}</div>
  ),
}));
vi.mock('../utils/atelierGlbViewportGeometry', () => ({
  buildViewportMeshPrefetchPayload: vi.fn(() => ({ quadCount: 0 })),
}));
vi.mock('../utils/atelierWorkerClient', () => ({
  prefetchSimdTessellatedMeshOffThread: vi.fn(),
}));

// A saved lesson can retain old text even after the catalogue marks an exercise for observation.
const tower: PilatesExercise = {
  id: 'world-cadillac-cadillac-guillotine',
  nameKo: '타워',
  nameEn: 'Tower',
  apparatus: 'cadillac',
  props: [],
  blockCategory: 'bridging',
  spinalPlanes: ['flexion'],
  bodyPosition: 'supine',
  level: '2.0',
  defaultDurationMin: 2,
  isUnilateral: false,
  springs: '1R',
  box: 'none',
  footbar: 'none',
  headrest: 'flat',
  targetMuscles: [],
  breathPattern: '예전 호흡 안내',
  cues: ['예전 실습 안내'],
  precautions: '',
  layers: { easy: '', standard: '예전 단계 안내', hard: '' },
  youtube: { videoId: '', channelName: '', videoTitle: '', startSec: 0, url: '' },
  favoriteTag: 'none',
};
const prep = {
  ...tower,
  id: tower.id + '--var-prep',
  nameKo: '타워 준비',
  breathPattern: '준비 단계 호흡',
};
const exercisesById = new Map([tower, prep].map((exercise) => [exercise.id, exercise]));
const step = (exercise: PilatesExercise, order: number): SequenceStep => ({
  stepId: 'step-' + order,
  order,
  exerciseId: exercise.id,
  durationMin: 2,
  blockCategory: 'bridging',
  selectedLayer: 'standard',
  instructorNote: exercise === tower ? '예전 수업 메모' : '준비 단계 메모',
});

function studio(steps: SequenceStep[], speechBridge: RehearsalSpeechBridge) {
  return (
    <SequenceGlbRehearsalStudio
      dataTestId="rehearsal"
      sequenceTitle="타워 수업"
      targetMinutes={4}
      steps={steps}
      exercisesById={exercisesById}
      reformerBrand="balanced-body"
      speechBridge={speechBridge}
    />
  );
}

const click = (id: string) => fireEvent.click(screen.getByTestId('rehearsal-' + id));

describe('3D 리허설에서 강사 시범과 준비 동작 구분', () => {
  it('관찰용 동작은 일반 애니메이션과 예전 실습 문구를 재생하거나 인쇄하지 않는다', () => {
    const speak = vi.fn<RehearsalSpeechBridge['speak']>(() => true);
    const bridge = { speak, cancel: vi.fn(), isAvailable: () => true };
    const steps = [step(tower, 1), step(prep, 2)];
    vi.mocked(buildViewportMeshPrefetchPayload).mockClear();
    render(studio(steps, bridge));

    expect(screen.getByText(/강사 시범만/)).toBeInTheDocument();
    expect(screen.queryByTestId('preview')).not.toBeInTheDocument();
    expect(buildViewportMeshPrefetchPayload).toHaveBeenCalledWith(
      expect.objectContaining({ exercise: prep }),
    );
    expect(buildViewportMeshPrefetchPayload).not.toHaveBeenCalledWith(
      expect.objectContaining({ exercise: tower }),
    );

    click('voice-toggle');
    click('voice-replay-btn');
    click('voice-rate-slow');
    expect(speak).toHaveBeenCalledTimes(3);
    for (const [text] of speak.mock.calls) {
      expect(text).toContain('강사 시범만');
      expect(text).not.toMatch(/예전|호흡 큐/);
    }
    expect(screen.getByTestId('rehearsal-voice-caption')).toHaveTextContent('강사 시범만');
    click('cheatsheet-toggle');
    expect(screen.getByTestId('rehearsal-cheatsheet-table')).toHaveTextContent('강사 시범만');
    expect(screen.getByTestId('rehearsal')).not.toHaveTextContent('예전');
    expect(steps[0].instructorNote).toBe('예전 수업 메모');

    click('next-step-btn');
    expect(screen.getByTestId('preview')).toHaveTextContent(prep.id);
    expect(speak).toHaveBeenLastCalledWith(expect.stringContaining('준비 단계 호흡'), 0.9);
    click('step-chip-0');
    expect(speak).toHaveBeenLastCalledWith(expect.stringContaining('강사 시범만'), 0.9);
    expect(screen.queryByTestId('preview')).not.toBeInTheDocument();
  });

  it('같은 순서에서 준비 동작을 관찰용으로 바꾸면 이전 음성을 멈추고 새 안내로 바꾼다', () => {
    const bridge = { speak: vi.fn(() => true), cancel: vi.fn(), isAvailable: () => true };
    const { rerender } = render(studio([step(prep, 1)], bridge));
    click('voice-toggle');
    expect(bridge.speak).toHaveBeenCalledWith(expect.stringContaining('준비 단계 호흡'), 1.02);
    bridge.cancel.mockClear();

    rerender(studio([step(tower, 1)], bridge));
    expect(bridge.cancel).toHaveBeenCalled();
    expect(bridge.speak).toHaveBeenLastCalledWith(expect.stringContaining('강사 시범만'), 1.02);
    expect(screen.queryByTestId('preview')).not.toBeInTheDocument();
  });
});
