import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INITIAL_EXERCISES } from '../data/pilatesCatalog';
import { usePilatesStore } from '../store/usePilatesStore';
import type { PilatesExercise } from '../types/pilates';
import { exerciseRevision, isExerciseAutoEligible } from '../utils/exerciseReview';
import { YouTubePreviewModal } from './YouTubeClipModal';

vi.mock('./MotionReferencePlayer', () => ({ MotionReferencePlayer: () => null }));

const initialState = usePilatesStore.getState();
const canonicalBefore = JSON.stringify(INITIAL_EXERCISES);
const canonicalIds = new Set(INITIAL_EXERCISES.map((exercise) => exercise.id));
const aliasLabel = '강사 별칭';
const precautionsLabel = '주의할 점';
const cuesLabel = '수업에서 건넬 말';
const approveLabel = '메모와 검토 기록 저장';
const editorLabel = '참고 영상과 재생 구간';

const syntheticNote = (id = 'synthetic-usability-own-note'): PilatesExercise => ({
  ...INITIAL_EXERCISES[0],
  id,
  isCustom: true,
  nameKo: `합성 검토 흐름 테스트 ${id} · 운동 지침 아님`,
  nameEn: 'Synthetic test only',
  apparatus: 'mat',
  requiredEquipment: ['mat'],
  props: ['none'],
  defaultDurationMin: 5,
  cues: ['합성 테스트 큐 · 실제 운동 지침 아님'],
  precautions: '',
  youtube: { ...INITIAL_EXERCISES[0].youtube, videoId: '', url: '', startSec: 0 },
  review: undefined,
});

const current = (id: string) =>
  usePilatesStore.getState().exercises.find((item) => item.id === id)!;
const review = () => within(screen.getByRole('region', { name: '내 강사 검토' }));
const consent = () => review().getByRole('checkbox', { name: /동작과 수업 조건을 모두/ });
const editor = () => review().getByText(editorLabel).closest('details')!;
const setValue = (label: string, value: string) =>
  fireEvent.change(review().getByLabelText(label), { target: { value } });
const openEditor = () => {
  editor().open = true;
  fireEvent(editor(), new Event('toggle'));
};

beforeEach(() => {
  usePilatesStore.setState({ exercises: [...INITIAL_EXERCISES] });
});

afterEach(() => {
  cleanup();
  expect(JSON.stringify(INITIAL_EXERCISES)).toBe(canonicalBefore);
  expect(INITIAL_EXERCISES).toHaveLength(158);
  expect(INITIAL_EXERCISES.filter(isExerciseAutoEligible)).toHaveLength(0);
  const storedBaseline = usePilatesStore
    .getState()
    .exercises.filter((exercise) => canonicalIds.has(exercise.id));
  expect(JSON.stringify(storedBaseline)).toBe(canonicalBefore);
  expect(storedBaseline.filter(isExerciseAutoEligible)).toHaveLength(0);
  usePilatesStore.setState(initialState);
  vi.restoreAllMocks();
});

describe('local review guidance without weakening explicit review', () => {
  it('shows the missing memo before submission, opens its existing field, and still requires explicit confirmation', async () => {
    const note = syntheticNote();
    usePilatesStore.setState({ exercises: [...INITIAL_EXERCISES, note] });
    const add = vi.fn();
    render(<YouTubePreviewModal exercise={note} onClose={vi.fn()} onAddToSequence={add} />);
    fireEvent.click(screen.getByRole('button', { name: '수업 메모 편집' }));
    fireEvent.click(screen.getByText('내 검토 기록', { selector: 'summary' }));
    expect(review().getByRole('status')).toHaveTextContent('주의할 점을 먼저 적어');
    expect(editor()).not.toHaveAttribute('open');
    expect(review().getByLabelText(aliasLabel)).toHaveValue('');
    expect(screen.getByRole('button', { name: '수업안에 추가' })).toBeEnabled();
    setValue(aliasLabel, 'Synthetic own reviewer · test only');
    fireEvent.click(consent());
    fireEvent.click(review().getByRole('button', { name: '주의할 점 쓰기' }));
    await waitFor(() => expect(review().getByLabelText(precautionsLabel)).toHaveFocus());
    expect(review().getByLabelText(precautionsLabel)).toBeVisible();
    expect(editor()).not.toHaveAttribute('open');
    expect(review().getByLabelText(aliasLabel)).toHaveValue('Synthetic own reviewer · test only');
    setValue(precautionsLabel, '합성 검증용 적용 메모 · 운동 처방 아님');
    expect(consent()).not.toBeChecked();
    expect(review().getByRole('button', { name: approveLabel })).toBeDisabled();
    expect(current(note.id).review).toBeUndefined();
    expect(add).not.toHaveBeenCalled();
    fireEvent.click(consent());
    fireEvent.click(review().getByRole('button', { name: approveLabel }));
    expect(current(note.id).review).toMatchObject({
      reviewerAlias: 'Synthetic own reviewer · test only',
      scope: 'planning-metadata',
      credentialVerified: false,
    });
    expect(isExerciseAutoEligible(current(note.id))).toBe(true);
    expect(consent()).not.toBeChecked();
    expect(review().getByRole('status')).toHaveTextContent('수업안에 추가할 수 있어요');
    expect(screen.getByRole('button', { name: '수업안에 추가' })).toBeEnabled();
    expect(add).not.toHaveBeenCalled();
  });

  it('preserves the manually entered alias and editor context across memo save while resetting consent and keeping pending status', () => {
    const note = { ...syntheticNote(), precautions: '합성 기존 적용 메모' };
    usePilatesStore.setState({ exercises: [...INITIAL_EXERCISES, note] });
    render(<YouTubePreviewModal exercise={note} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '수업 메모 편집' }));
    fireEvent.click(screen.getByText('내 검토 기록', { selector: 'summary' }));
    openEditor();
    setValue(aliasLabel, '내가 직접 입력한 합성 별칭');
    fireEvent.click(consent());
    setValue(cuesLabel, '수정된 합성 큐 · 실제 운동 지침 아님');
    expect(consent()).not.toBeChecked();
    fireEvent.click(consent());
    const priorRevision = exerciseRevision(current(note.id));
    fireEvent.click(review().getByRole('button', { name: '메모 저장' }));
    expect(exerciseRevision(current(note.id))).not.toBe(priorRevision);
    expect(current(note.id).cues).toEqual(['수정된 합성 큐 · 실제 운동 지침 아님']);
    expect(review().getByLabelText(aliasLabel)).toHaveValue('내가 직접 입력한 합성 별칭');
    expect(
      review().getByText('내 검토 기록', { selector: 'summary' }).closest('details'),
    ).toHaveAttribute('open');
    expect(review().getByLabelText(cuesLabel)).toBeVisible();
    expect(consent()).not.toBeChecked();
    expect(current(note.id).review).toBeUndefined();
    expect(isExerciseAutoEligible(current(note.id))).toBe(false);
    expect(review().getByRole('button', { name: approveLabel })).toBeDisabled();
    expect(review().getByRole('status')).toHaveTextContent('확인을 마쳤다면 아래에 표시해 주세요');
  });

  it('never imports another reviewer alias and clears this session input on exercise change and close', () => {
    const imported: PilatesExercise = {
      ...syntheticNote('synthetic-imported-review'),
      precautions: '합성 적용 메모',
    };
    imported.review = {
      status: 'approved',
      reviewerAlias: '다른 사람이 기록한 별칭',
      reviewedAt: '2026-11-01T00:00:00.000Z',
      revision: exerciseRevision(imported),
      scope: 'planning-metadata',
      credentialVerified: false,
    };
    const second = syntheticNote('synthetic-other-note');
    usePilatesStore.setState({ exercises: [...INITIAL_EXERCISES, imported, second] });
    const { rerender, unmount } = render(
      <YouTubePreviewModal exercise={imported} onClose={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: '수업 메모 편집' }));
    fireEvent.click(screen.getByText('내 검토 기록', { selector: 'summary' }));
    expect(review().getByLabelText(aliasLabel)).toHaveValue('');
    expect(review().getByText('다른 사람이 기록한 별칭')).toBeInTheDocument();
    expect(review().getByRole('status')).toHaveTextContent('검토를 마쳤어요');
    expect(review().getByRole('status')).not.toHaveTextContent('수업안에 추가');

    setValue(aliasLabel, '이번 창에서 직접 입력');
    fireEvent.click(consent());
    rerender(<YouTubePreviewModal exercise={second} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '수업 메모 편집' }));
    fireEvent.click(screen.getByText('내 검토 기록', { selector: 'summary' }));
    expect(review().getByLabelText(aliasLabel)).toHaveValue('');
    expect(editor()).not.toHaveAttribute('open');
    expect(consent()).not.toBeChecked();
    setValue(aliasLabel, '닫기 전 합성 별칭');
    unmount();
    render(<YouTubePreviewModal exercise={second} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '수업 메모 편집' }));
    fireEvent.click(screen.getByText('내 검토 기록', { selector: 'summary' }));
    expect(review().getByLabelText(aliasLabel)).toHaveValue('');
    expect(editor()).not.toHaveAttribute('open');
    expect(current(imported.id).review?.reviewerAlias).toBe('다른 사람이 기록한 별칭');
  });

  it('keeps unfinished fields when collapsed and rejects invalid source input without clearing the typed alias or bypassing review', () => {
    const note = { ...syntheticNote(), precautions: '합성 적용 메모' };
    usePilatesStore.setState({ exercises: [...INITIAL_EXERCISES, note] });
    render(<YouTubePreviewModal exercise={note} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '수업 메모 편집' }));
    fireEvent.click(screen.getByText('내 검토 기록', { selector: 'summary' }));
    openEditor();
    setValue(aliasLabel, '합성 직접 입력자');
    setValue(cuesLabel, '아직 저장하지 않은 합성 큐');
    setValue('유튜브 주소(선택)', 'https://example.com/not-youtube');
    editor().open = false;
    fireEvent(editor(), new Event('toggle'));
    openEditor();
    expect(review().getByLabelText(cuesLabel)).toHaveValue('아직 저장하지 않은 합성 큐');
    expect(current(note.id).cues).toEqual(note.cues);
    fireEvent.click(consent());
    fireEvent.click(review().getByRole('button', { name: approveLabel }));
    expect(review().getByRole('alert')).toHaveTextContent('유튜브 영상 주소를 확인');
    expect(review().getByLabelText(aliasLabel)).toHaveValue('합성 직접 입력자');
    expect(editor()).toHaveAttribute('open');
    expect(current(note.id).review).toBeUndefined();
    expect(current(note.id).youtube.url).toBe('');
    expect(isExerciseAutoEligible(current(note.id))).toBe(false);
  });
});
