import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INITIAL_EXERCISES } from '../data/pilatesCatalog';
import { usePilatesStore } from '../store/usePilatesStore';
import { syntheticPlanningExercise } from '../test/planningFixtures';
import { YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY, YouTubePreviewModal } from './YouTubePreviewModal';

vi.mock('./MotionReferencePlayer', () => ({
  MotionReferencePlayer: () => null,
}));

const initialStore = usePilatesStore.getState();
const synthetic = syntheticPlanningExercise('reformer', 'core');

const getCurrentExercise = () =>
  usePilatesStore.getState().exercises.find((item) => item.id === synthetic.id)!;

beforeEach(() => {
  window.sessionStorage.clear();
  usePilatesStore.setState(
    {
      ...initialStore,
      exercises: [...INITIAL_EXERCISES, structuredClone(synthetic)],
      activeSteps: [],
      savedSequences: [],
      historyLogs: [],
    },
    true,
  );
  vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (
    this: HTMLDialogElement,
  ) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  });
});

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  usePilatesStore.setState(initialStore, true);
  vi.restoreAllMocks();
});

describe('Wave2-3 YouTubePreviewModal step clarity, edit draft recovery & reset', () => {
  it('연습과 수업 메모를 직접 오가며 선택한 화면과 편집 항목을 확인한다', () => {
    render(<YouTubePreviewModal exercise={getCurrentExercise()} onClose={vi.fn()} />);
    const guide = within(screen.getByTestId('yt-preview-step-guide'));
    const practice = guide.getByRole('button', { name: '동작 따라 하기' });
    const edit = guide.getByRole('button', { name: '수업 메모 편집' });
    expect(practice).toHaveAttribute('aria-current', 'page');
    expect(guide.getAllByRole('button')).toHaveLength(4);
    expect(screen.getByRole('heading', { name: '이렇게 해 보세요' })).toBeVisible();
    const videos = guide.getByRole('button', { name: '참고 영상' });
    fireEvent.click(videos);
    const videoSection = screen.getByRole('region', { name: '영상 자료 모음' });
    expect(videoSection).toHaveFocus();
    expect(videoSection.querySelector('iframe')).toBeNull();
    expect(videos).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByRole('heading', { name: '이렇게 해 보세요' })).toBeNull();

    fireEvent.click(edit);
    expect(edit).toHaveAttribute('aria-current', 'page');
    expect(practice).not.toHaveAttribute('aria-current');
    fireEvent.click(screen.getByText('참고 영상과 재생 구간', { selector: 'summary' }));
    expect(screen.getByLabelText('시작(초)')).toBeVisible();
    expect(screen.getByLabelText('끝(초, 선택)')).toBeVisible();
    expect(screen.getByLabelText('수업에서 건넬 말')).toBeVisible();

    fireEvent.click(practice);
    expect(practice).toHaveAttribute('aria-current', 'page');
    expect(edit).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('heading', { name: '이렇게 해 보세요' })).toBeVisible();
    expect(screen.getByLabelText('시작(초)')).not.toBeVisible();
  });

  it('preserves unsaved timestamp, cue note, and review edits in sessionStorage (pf_yt_preview_edit_draft_v1) across close/cancel and restores with 수정 초안 복원됨 notice on reopen', () => {
    const close = vi.fn();
    const { unmount } = render(
      <YouTubePreviewModal
        exercise={getCurrentExercise()}
        onClose={close}
        onAddToSequence={vi.fn()}
      />,
    );

    // Move to step 2 to edit timestamps and cues
    fireEvent.click(
      within(screen.getByTestId('yt-preview-step-guide')).getByRole('button', {
        name: '수업 메모 편집',
      }),
    );

    fireEvent.click(screen.getByText('참고 영상과 재생 구간', { selector: 'summary' }));
    const startInput = screen.getByLabelText('시작(초)');
    const endInput = screen.getByLabelText('끝(초, 선택)');
    const cueInput = screen.getByLabelText('수업에서 건넬 말');
    const precautionInput = screen.getByLabelText('주의할 점');

    fireEvent.change(startInput, { target: { value: '42' } });
    fireEvent.change(endInput, { target: { value: '108' } });
    fireEvent.change(cueInput, {
      target: { value: '날숨에 흉곽을 닫고 코어를 유지하세요\n어깨 거상을 피하세요' },
    });
    fireEvent.change(precautionInput, {
      target: { value: '손목 통증 시 그립 각도를 조절하세요' },
    });

    // Verify sessionStorage contains the draft keyed by exercise ID
    const rawDraft = window.sessionStorage.getItem(YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY);
    expect(rawDraft).not.toBeNull();
    const parsedDraftMap = JSON.parse(rawDraft!);
    expect(parsedDraftMap[synthetic.id]).toBeDefined();
    expect(parsedDraftMap[synthetic.id].draft.youtube.startSec).toBe(42);
    expect(parsedDraftMap[synthetic.id].draft.youtube.endSec).toBe(108);
    expect(parsedDraftMap[synthetic.id].draft.cues).toEqual([
      '날숨에 흉곽을 닫고 코어를 유지하세요',
      '어깨 거상을 피하세요',
    ]);

    // Simulate closing/canceling the modal before saving
    unmount();

    // Re-open the modal for the same exercise
    render(
      <YouTubePreviewModal
        exercise={getCurrentExercise()}
        onClose={vi.fn()}
        onAddToSequence={vi.fn()}
      />,
    );

    // Restored banner is displayed with '수정 초안 복원됨' and '초안 초기화'
    const restoredBanner = screen.getByTestId('yt-preview-draft-restored');
    expect(restoredBanner).toBeVisible();
    expect(restoredBanner).toHaveTextContent('수정 초안 복원됨');
    expect(screen.getByRole('button', { name: '초안 초기화' })).toBeVisible();

    // Restored fields hold the unsaved edits
    expect(screen.getByLabelText('시작(초)')).toHaveValue(42);
    expect(screen.getByLabelText('끝(초, 선택)')).toHaveValue(108);
    expect(screen.getByLabelText('수업에서 건넬 말')).toHaveValue(
      '날숨에 흉곽을 닫고 코어를 유지하세요\n어깨 거상을 피하세요',
    );
    expect(screen.getByLabelText('주의할 점')).toHaveValue('손목 통증 시 그립 각도를 조절하세요');

    // Adding to sequence is blocked until saved or reset
    expect(screen.getByRole('button', { name: '수정 내용 저장 후 추가 가능' })).toBeDisabled();
  });

  it('reverts to saved values and clears pf_yt_preview_edit_draft_v1 when 초안 초기화 is clicked', () => {
    const { unmount } = render(
      <YouTubePreviewModal
        exercise={getCurrentExercise()}
        onClose={vi.fn()}
        onAddToSequence={vi.fn()}
      />,
    );

    fireEvent.click(
      within(screen.getByTestId('yt-preview-step-guide')).getByRole('button', {
        name: '수업 메모 편집',
      }),
    );

    fireEvent.click(screen.getByText('참고 영상과 재생 구간', { selector: 'summary' }));
    fireEvent.change(screen.getByLabelText('시작(초)'), {
      target: { value: '75' },
    });
    fireEvent.change(screen.getByLabelText('수업에서 건넬 말'), {
      target: { value: '임시 초안 큐 메모' },
    });

    unmount();

    // Re-open and click '초안 초기화'
    render(
      <YouTubePreviewModal
        exercise={getCurrentExercise()}
        onClose={vi.fn()}
        onAddToSequence={vi.fn()}
      />,
    );

    expect(screen.getByText('수정 초안 복원됨')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: '초안 초기화' }));

    expect(screen.queryByTestId('yt-preview-draft-restored')).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem(YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY)).toBeNull();
    expect(screen.getByLabelText('시작(초)')).toHaveValue(synthetic.youtube.startSec);
    expect(screen.getByLabelText('수업에서 건넬 말')).toHaveValue(synthetic.cues.join('\n'));
    expect(screen.getByRole('button', { name: '수업안에 추가' })).toBeEnabled();
  });

  it('clears pf_yt_preview_edit_draft_v1 from sessionStorage when changes are saved', () => {
    const { unmount } = render(
      <YouTubePreviewModal
        exercise={getCurrentExercise()}
        onClose={vi.fn()}
        onAddToSequence={vi.fn()}
      />,
    );

    fireEvent.click(
      within(screen.getByTestId('yt-preview-step-guide')).getByRole('button', {
        name: '수업 메모 편집',
      }),
    );

    fireEvent.click(screen.getByText('참고 영상과 재생 구간', { selector: 'summary' }));
    fireEvent.change(screen.getByLabelText('시작(초)'), {
      target: { value: '30' },
    });
    fireEvent.change(screen.getByLabelText('끝(초, 선택)'), {
      target: { value: '95' },
    });
    fireEvent.change(screen.getByLabelText('수업에서 건넬 말'), {
      target: { value: '저장될 최종 티칭 큐 메모' },
    });

    expect(window.sessionStorage.getItem(YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY)).not.toBeNull();

    // Save memo
    fireEvent.click(screen.getByRole('button', { name: '메모 저장' }));

    expect(window.sessionStorage.getItem(YT_PREVIEW_EDIT_DRAFT_STORAGE_KEY)).toBeNull();
    expect(screen.queryByTestId('yt-preview-draft-restored')).not.toBeInTheDocument();
    expect(getCurrentExercise().youtube.startSec).toBe(30);
    expect(getCurrentExercise().youtube.endSec).toBe(95);
    expect(getCurrentExercise().cues).toEqual(['저장될 최종 티칭 큐 메모']);

    unmount();

    // Re-opening after save does not show draft restored notice
    render(<YouTubePreviewModal exercise={getCurrentExercise()} onClose={vi.fn()} />);
    expect(screen.queryByTestId('yt-preview-draft-restored')).not.toBeInTheDocument();
  });

  it('접어 둔 구간의 끝이 시작보다 늦지 않으면 자동으로 펼치고, 고치면 새 즐겨찾기를 보존해요', () => {
    render(<YouTubePreviewModal exercise={getCurrentExercise()} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '수업 메모 편집' }));
    const summary = screen.getByText('참고 영상과 재생 구간', { selector: 'summary' });
    fireEvent.click(summary);
    fireEvent.change(screen.getByLabelText('시작(초)'), { target: { value: '21' } });
    fireEvent.change(screen.getByLabelText('끝(초, 선택)'), { target: { value: '21' } });
    fireEvent.click(summary);
    expect(summary.closest('details')).not.toHaveAttribute('open');
    fireEvent.click(screen.getByRole('button', { name: '메모 저장' }));
    expect(screen.getByRole('alert')).toHaveTextContent('시작 시간보다 뒤');
    expect(screen.getByLabelText('끝(초, 선택)')).toBeVisible();
    expect(getCurrentExercise().youtube).toEqual(synthetic.youtube);
    act(() =>
      usePilatesStore.setState((state) => ({
        exercises: state.exercises.map((row) =>
          row.id === synthetic.id ? { ...row, favoriteTag: 'rehab-posture' as const } : row,
        ),
      })),
    );
    fireEvent.change(screen.getByLabelText('끝(초, 선택)'), { target: { value: '42' } });
    fireEvent.click(screen.getByRole('button', { name: '메모 저장' }));
    expect(getCurrentExercise()).toMatchObject({
      favoriteTag: 'rehab-posture',
      youtube: { startSec: 21, endSec: 42 },
    });
    expect(screen.getByText('메모를 저장했어요.')).toBeVisible();
  });

  it('다른 탭에서 닫을 때 미저장 칸으로 돌아가고 버린 메모는 다시 열리지 않아요', async () => {
    const { unmount } = render(
      <YouTubePreviewModal exercise={getCurrentExercise()} onClose={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: '수업 메모 편집' }));
    const field = screen.getByLabelText('수업에서 건넬 말');
    field.focus();
    fireEvent.change(field, { target: { value: 'QA 임시 문구' } });
    fireEvent.click(screen.getByRole('button', { name: '참고 영상' }));
    fireEvent.click(screen.getByRole('button', { name: '닫기' }));
    fireEvent.click(screen.getByRole('button', { name: '계속 편집' }));
    await waitFor(() => expect(field).toHaveFocus());
    expect(field).toBeVisible();
    expect(field).toHaveValue('QA 임시 문구');
    fireEvent.click(screen.getByRole('button', { name: '닫기' }));
    fireEvent.click(screen.getByRole('button', { name: '수정 내용 버리고 닫기' }));
    unmount();
    render(<YouTubePreviewModal exercise={getCurrentExercise()} onClose={vi.fn()} />);
    expect(screen.queryByTestId('yt-preview-draft-restored')).toBeNull();
    expect(screen.getByLabelText('수업에서 건넬 말')).not.toHaveValue('QA 임시 문구');
  });
});
