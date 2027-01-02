import { openAdvancedWorkbench } from './workbenchControls';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { saveLocalPhotoAsset } from '../utils/localMediaStorage';
import { INITIAL_EXERCISES } from '../data/pilatesCatalog';
import { RECOVERY_STORAGE_KEY } from '../lib/recoveryStorageGuard';
import { exerciseSchema } from '../schemas/cloudBackupSchema';
import { usePilatesStore } from '../store/usePilatesStore';
import { createEmptyInstructorSchedule } from '../types/instructorSchedule';
import {
  addMovementIdeaToCurrentClass,
  captureCurrentClassHierarchySnapshot,
  clearIdeaWorkingBuffer,
  getMovementIdeaMeta,
  getHumanDraftForIdeaExercise,
  getMovementIdeaMetaMap,
  getSavedReusableBlocks,
  inferApparatusFromIdeaLine,
  inferBodyPositionFromIdeaLine,
  isMovementIdeaExercise,
  moveIdeaReusableBlockItem,
  readIdeaWorkingBuffer,
  readMovementIdeaDraft,
  resetMovementIdeaStateForTests,
  saveMovementIdeaToStore,
  saveMovementIdeaWorkingBuffer,
  syncMovementIdeaAccountScope,
} from '../utils/movementIdeaDraft';

const ACTIVE_OWNER_KEY = `${RECOVERY_STORAGE_KEY}:active-owner`;

const originalStore = usePilatesStore.getState();
const originalWidth = window.innerWidth;

function resize(width: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  fireEvent(window, new Event('resize'));
}

beforeEach(() => {
  localStorage.clear();
  resetMovementIdeaStateForTests();
  clearIdeaWorkingBuffer();
  resize(390);
  usePilatesStore.setState(
    {
      ...originalStore,
      activeTab: 'workbench',
      activeSteps: [],
      activeTitle: '모바일 창작 흐름 검수 수업',
      activeTargetMinutes: 50,
      activeApparatus: 'reformer',
      activeLevel: '1.0',
      ownedEquipment: ['mat', 'reformer', 'chair'],
      ownedApparatus: ['mat', 'reformer', 'chair'],
      ownedProps: [],
      exercises: structuredClone(INITIAL_EXERCISES),
      instructorSchedule: createEmptyInstructorSchedule(),
      historyLogs: [],
      savedSequences: [],
      draftCriteria: {
        apparatus: 'reformer',
        availableEquipment: ['reformer'],
        ownedApparatus: ['reformer'],
        level: '1.0',
        focusPreset: 'full-body',
        preferredProps: ['none'],
        excludeDaysWindow: 14,
        targetMinutes: 50,
        defaultLayer: 'standard',
      },
      lastCriteria: null,
      generationError: null,
      saveFeedback: null,
      persistenceError: null,
    },
    true,
  );
});

afterEach(() => {
  cleanup();
  resetMovementIdeaStateForTests();
  clearIdeaWorkingBuffer();
  localStorage.clear();
  usePilatesStore.setState(originalStore, true);
  resize(originalWidth);
  vi.restoreAllMocks();
});

describe('1-line movement idea creation, progressive try-out notes, and class integration', { timeout: 15000 }, () => {
  it('keeps the instructor atlas free of review banners while permitting composition and teaching without approval gates', async () => {
    render(<App />);
    fireEvent.click(within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /동작 라이브러리/,
    }));
    await screen.findByRole('heading', { name: '동작 라이브러리', level: 1 }, { timeout: 6000 });
    expect(screen.queryByLabelText('강사 검토 안내')).not.toBeInTheDocument();
    expect(screen.queryByText('자료·모션의 검토 상태 안내')).not.toBeInTheDocument();

    // The mobile quick palette returns an empty class to preparation, then permits
    // teaching an added movement without any review or approval gate.
    fireEvent.click(screen.getByRole('button', { name: '빠른 이동 및 동작 검색 열기' }));
    let palette = screen.getByTestId('studio-command-palette');
    fireEvent.click(within(palette).getByRole('button', { name: /수업 준비하기/ }));
    expect(usePilatesStore.getState().activeTab).toBe('workbench');
    expect(screen.queryByTestId('studio-command-palette')).not.toBeInTheDocument();

    const unreviewedExercise = usePilatesStore
      .getState()
      .exercises.find((item) => item.id === 'ex-straps-01')!;
    expect(unreviewedExercise.review).toBeUndefined();
    act(() => {
      usePilatesStore.getState().appendExerciseToSequence(unreviewedExercise.id);
    });
    expect(usePilatesStore.getState().activeSteps).toHaveLength(1);
    expect(usePilatesStore.getState().activeSteps[0]?.exerciseId).toBe(unreviewedExercise.id);
    fireEvent.click(within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /동작 라이브러리/,
    }));
    expect(usePilatesStore.getState().activeTab).toBe('atlas');

    fireEvent.click(screen.getByRole('button', { name: '빠른 이동 및 동작 검색 열기' }));
    palette = screen.getByTestId('studio-command-palette');
    expect(within(palette).getByRole('button', { name: /수업 준비하기/ })).toBeEnabled();
    // The inversion in this sequence needs a warm-up, regardless of review status.
    act(() => {
      const state = usePilatesStore.getState();
      state.appendExerciseToSequence('original-reformer-supine-breath');
      state.moveStep(1, 'up');
    });
    expect(usePilatesStore.getState().activeSteps[0]?.exerciseId).toBe('original-reformer-supine-breath');
    const startClass = within(palette).getByRole('button', { name: /수업 진행하기/ });
    expect(startClass).toBeEnabled();
    fireEvent.click(startClass);
    expect(usePilatesStore.getState().activeTab).toBe('stage');
    expect(
      usePilatesStore.getState().exercises.find((item) => item.id === unreviewedExercise.id)?.review,
    ).toBeUndefined();
  });

  it('exposes movement creation in the topbar and core destinations in mobile navigation', () => {
    render(<App />);
    const mobileNav = screen.getByRole('navigation', { name: '모바일 주 메뉴' });
    fireEvent.click(screen.getByLabelText('화면 전환과 설정'));
    expect(screen.getByRole('button', { name: '새 동작 메모' })).toBeVisible();
    expect(within(mobileNav).getByRole('button', { name: '작성' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(mobileNav).getByRole('button', { name: '저장' })).toBeVisible();
    expect(within(mobileNav).getByRole('button', { name: '동작' })).toBeVisible();
    expect(within(mobileNav).getByRole('button', { name: '일정' })).toBeVisible();
    expect(within(mobileNav).getAllByRole('button')).toHaveLength(4);
  });

  it('takes the user directly to the reflection disclosure when reopening a saved idea from the sheet', async () => {
    const result = saveMovementIdeaToStore({ ideaLine: '합성 QA 초안 · 실제 수업용 아님' });
    expect(result.ok).toBe(true);
    render(<App />);
    fireEvent.click(screen.getByLabelText('화면 전환과 설정'));
    fireEvent.click(screen.getByRole('button', { name: '새 동작 메모' }));
    const dialog = screen.getByRole('dialog', { name: /새 동작 메모/ });
    const reopen = within(dialog).getByRole('button', { name: '다시 열기 · 느낌/수정 추가' });
    reopen.focus();
    fireEvent.click(reopen);
    const summary = within(dialog).getByText('직접 해본 느낌 · 수정할 점 · 사진').closest('summary');
    expect(summary?.parentElement).toHaveAttribute('open');
    await waitFor(() => expect(summary).toHaveFocus());
    expect(within(dialog).getByLabelText('한 줄 아이디어')).toHaveValue('합성 QA 초안 · 실제 수업용 아님');
  });

  it('keeps current photo references when a caller omits the photo field', () => {
    const ideaLine = '합성 QA 기존 사진 유지';
    const original = saveMovementIdeaToStore({ ideaLine, photoDataUrl: 'data:image/png;base64,c3ludGhldGlj' });
    expect(original.draft?.photoReferences).toHaveLength(1);
    const changed = saveMovementIdeaToStore({ existingExerciseId: original.exercise?.id, ideaLine });
    expect(changed.draft?.photoReferences).toEqual(original.draft?.photoReferences);
    expect(changed.meta?.photoDataUrl).toBe(original.meta?.photoDataUrl);
  });

  it('restores a legacy cache-only photo through the actual idea editor and preserves absent working-buffer fields', async () => {
    const ideaLine = '합성 QA 레거시 사진';
    const original = saveMovementIdeaToStore({ ideaLine });
    const exercise = original.exercise!;
    const legacy = { ...exercise, photoReferencesSnapshot: undefined };
    usePilatesStore.setState((state) => ({ exercises: state.exercises.map((item) => item.id === legacy.id ? legacy : item) }));
    resetMovementIdeaStateForTests();
    const photo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    await saveLocalPhotoAsset(legacy.id, photo);
    expect(getMovementIdeaMeta(legacy).photoDataUrl).toBeUndefined();
    localStorage.setItem('pilates-flow-movement-idea-buffer-v1', JSON.stringify({ editingExerciseId: legacy.id, ideaLine, updatedAt: new Date().toISOString() }));
    expect(readIdeaWorkingBuffer().photoDataUrl).toBeUndefined();
    render(<App />);
    fireEvent.click(screen.getByLabelText('화면 전환과 설정'));
    fireEvent.click(screen.getByRole('button', { name: '새 동작 메모' }));
    const dialog = screen.getByRole('dialog', { name: /내 동작 메모 수정/ });
    const reflection = within(dialog).getByText('직접 해본 느낌 · 수정할 점 · 사진').closest('details');
    if (!reflection?.open) fireEvent.click(within(dialog).getByText('직접 해본 느낌 · 수정할 점 · 사진'));
    await waitFor(() => expect(within(dialog).getByAltText('내 동작 참고 스케치 미리보기')).toHaveAttribute('src', photo));
    fireEvent.change(within(dialog).getByLabelText('변형 구분 이름'), { target: { value: '합성 변형' } });
    fireEvent.click(within(dialog).getByTestId('idea-fork-variant'));
    const fork = usePilatesStore.getState().exercises.find((item) => isMovementIdeaExercise(item) && item.id !== legacy.id)!;
    expect(getMovementIdeaMeta(fork).photoDataUrl).toBe(photo);
    expect(getHumanDraftForIdeaExercise(fork.id)?.photoReferences.at(-1)?.localRefUri).toBe(photo);
    expect(getMovementIdeaMeta(legacy).photoDataUrl).toBeUndefined();
    fireEvent.click(within(dialog).getByRole('button', { name: '사진 지우기' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '수정 내용 저장' }));
    expect(getMovementIdeaMeta(fork).photoDataUrl).toBe('');
    const sourceCard = [...within(dialog).getByLabelText('내가 저장한 새 동작 메모').querySelectorAll<HTMLElement>('.pf-idea-saved-card')]
      .find((card) => card.querySelector('strong')?.textContent?.startsWith(legacy.nameKo + ' (v'));
    expect(sourceCard).toBeDefined();
    fireEvent.click(within(sourceCard!).getByRole('button', { name: '다시 열기 · 느낌/수정 추가' }));
    await waitFor(() => expect(within(dialog).getByAltText('내 동작 참고 스케치 미리보기')).toHaveAttribute('src', photo));
    fireEvent.click(within(dialog).getByRole('button', { name: '수정 내용 저장' }));
    expect(getMovementIdeaMeta(legacy).photoDataUrl).toBe(photo);
    fireEvent.click(within(dialog).getByRole('button', { name: '사진 지우기' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '수정 내용 저장' }));
    expect(getMovementIdeaMeta(legacy).photoDataUrl).toBe('');
    await waitFor(() => expect(within(dialog).queryByAltText('내 동작 참고 스케치 미리보기')).toBeNull());
  });

  it('keeps the source photo and draft revision if exercise update fails while clearing', () => {
    const ideaLine = '합성 QA 사진 실패 복구';
    const original = saveMovementIdeaToStore({ ideaLine, photoDataUrl: 'data:image/png;base64,c3ludGhldGlj' });
    const id = original.exercise!.id;
    const before = getHumanDraftForIdeaExercise(id)!;
    const spy = vi.spyOn(usePilatesStore, 'setState').mockImplementationOnce(() => { throw new Error('simulated write'); });
    const failed = saveMovementIdeaToStore({ existingExerciseId: id, ideaLine, photoDataUrl: '' });
    spy.mockRestore();
    expect(failed.ok).toBe(false);
    expect(getHumanDraftForIdeaExercise(id)).toEqual(before);
    expect(saveMovementIdeaToStore({ existingExerciseId: id, ideaLine }).draft?.photoReferences).toEqual(before.photoReferences);
  });

  it('removes only the current photo references, retaining previous revisions and linked class notes', async () => {
    const ideaLine = '합성 QA 사진 삭제 · 실제 수업용 아님';
    render(<App />);
    fireEvent.click(screen.getByLabelText('화면 전환과 설정'));
    fireEvent.click(screen.getByRole('button', { name: '새 동작 메모' }));
    const dialog = screen.getByRole('dialog', { name: /새 동작 메모/ });
    fireEvent.change(within(dialog).getByLabelText('한 줄 아이디어'), { target: { value: ideaLine } });
    fireEvent.click(within(dialog).getByText('직접 해본 느낌 · 수정할 점 · 사진'));
    fireEvent.change(within(dialog).getByLabelText('직접 해본 느낌'), { target: { value: '합성 QA 느낌' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '예시 자세 스케치 넣기' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '초안 저장' }));
    const exercise = usePilatesStore.getState().exercises.find(isMovementIdeaExercise)!;
    const original = getHumanDraftForIdeaExercise(exercise.id)!;
    expect(original.photoReferences).toHaveLength(1);
    act(() => { addMovementIdeaToCurrentClass(exercise.id); });
    const linked = usePilatesStore.getState().activeSteps[0];
    fireEvent.click(within(dialog).getByRole('button', { name: '사진 지우기' }));
    await waitFor(() => expect(within(dialog).queryByAltText('내 동작 참고 스케치 미리보기')).toBeNull());
    fireEvent.click(within(dialog).getByRole('button', { name: '수정 내용 저장' }));
    const saved = getHumanDraftForIdeaExercise(exercise.id)!;
    expect(saved.photoReferences).toEqual([]);
    expect(saved.feelLogs).toEqual(original.feelLogs);
    expect(saved.revisionHistory.slice(0, original.revisionHistory.length)).toEqual(original.revisionHistory);
    expect(original.photoReferences).toHaveLength(1);
    const after = usePilatesStore.getState().activeSteps[0];
    expect(after.stepId).toBe(linked.stepId);
    expect(after.exerciseId).toBe(exercise.id);
    expect(after.instructorNote).toBe(linked.instructorNote);
    expect(after.exerciseSnapshot?.photoReferencesSnapshot).toEqual([]);
    const backup = JSON.parse(usePilatesStore.getState().exportBackup()).data;
    expect(backup.humanMovementDrafts.find((entry: {id: string}) => entry.id === exercise.id).photoReferences).toEqual([]);
    expect(backup.exercises.find((entry: {id: string}) => entry.id === exercise.id).photoReferencesSnapshot).toEqual([]);
    expect(saveMovementIdeaToStore({ existingExerciseId: exercise.id, ideaLine }).draft?.photoReferences).toEqual([]);
  });

  it('provides one save action pair and four optional sections without a duplicate action card', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText('화면 전환과 설정'));
    fireEvent.click(screen.getByRole('button', { name: '새 동작 메모' }));
    const dialog = screen.getByRole('dialog', { name: '새 동작 메모' });
    expect(within(dialog).getAllByRole('button', { name: '초안 저장' })).toHaveLength(1);
    expect(within(dialog).getAllByRole('button', { name: '저장하고 수업에 넣기' })).toHaveLength(1);
    expect(dialog.querySelector('.pf-idea-primary-actions')).toBeNull();
    expect(dialog.querySelectorAll('.pf-idea-progressive-section')).toHaveLength(4);
    expect(dialog.querySelectorAll('.pf-idea-progressive-section[open]')).toHaveLength(0);
    expect(within(dialog).getByText('개인 아이디어 메모 · 안전성 검증 아님')).toBeVisible();
    fireEvent.click(within(dialog).getByRole('button', { name: '초안 저장' }));
    expect(within(dialog).getByLabelText('한 줄 아이디어')).toHaveAttribute('aria-invalid', 'true');
    expect(within(dialog).getByRole('alert')).toBeVisible();
  });

  it('completes the full mobile journey: 1-line idea save -> reopen -> add feeling/adjustments/sketch -> edit -> add to class without requiring anatomy or block hierarchy', async () => {
    render(<App />);

    await openAdvancedWorkbench();

    // 1. Open the movement creator from the topbar
    fireEvent.click(screen.getByLabelText('화면 전환과 설정'));
    fireEvent.click(screen.getByRole('button', { name: '새 동작 메모' }));

    const dialog = screen.getByRole('dialog', { name: /새 동작 메모/ });
    expect(dialog).toBeVisible();

    // Verify honest distinction between subjective feeling and objective verification
    expect(within(dialog).getByLabelText('창작 메모 안내')).toHaveTextContent(
      /주관적 체감을 기록하는 공간입니다\. 객관적 운동 효과 판정, 안전성 보장, 또는 전문가 검증을 뜻하지 않습니다/,
    );

    // 2. Save with ONLY a 1-line idea (no classification, anatomy, or formal name required)
    const ideaInput = within(dialog).getByLabelText('한 줄 아이디어');
    fireEvent.change(ideaInput, {
      target: { value: '풋바를 밀며 한 팔씩 천장으로 길게 뻗어 흉추 회전 느끼기' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: '초안 저장' }));

    expect(within(dialog).getByRole('status')).toHaveTextContent(/한 줄 초안을 저장했습니다/);

    const savedExercises = usePilatesStore.getState().exercises.filter(isMovementIdeaExercise);
    expect(savedExercises).toHaveLength(1);
    const created = savedExercises[0]!;
    expect(created.review).toBeUndefined();
    expect(readMovementIdeaDraft(created)?.ideaLine).toBe(
      '풋바를 밀며 한 팔씩 천장으로 길게 뻗어 흉추 회전 느끼기',
    );
    expect(readMovementIdeaDraft(created)?.triedByInstructor).toBe(false);

    // Close the sheet
    fireEvent.click(within(dialog).getByRole('button', { name: /나중에 이어서 쓰기/ }));
    expect(screen.queryByRole('dialog', { name: /새 동작 메모/ })).not.toBeInTheDocument();

    // 3. Reopen the saved draft from the retained advanced workbench
    const ideaSection = screen.getByRole('region', { name: '내 새 동작 메모' });
    expect(ideaSection).toHaveTextContent('풋바를 밀며 한 팔씩 천장으로 길게 뻗어');
    fireEvent.click(within(ideaSection).getByRole('button', { name: /다시 열기/ }));

    const reopenedDialog = screen.getByRole('dialog', { name: /내 동작 메모 수정/ });
    expect(within(reopenedDialog).getByLabelText('한 줄 아이디어')).toHaveValue(
      '풋바를 밀며 한 팔씩 천장으로 길게 뻗어 흉추 회전 느끼기',
    );

    // 4. Progressively add subjective feeling, adjustment note, and local sketch after trying
    fireEvent.click(
      within(reopenedDialog).getByRole('button', { name: '+ 호흡 연결이 자연스러움' }),
    );
    const feelingInput = within(reopenedDialog).getByLabelText('직접 해본 느낌');
    fireEvent.change(feelingInput, {
      target: { value: '호흡 연결이 자연스러움 · 갈비뼈 옆선이 시원하게 열림' },
    });

    const adjustmentInput = within(reopenedDialog).getByLabelText('수정할 점');
    fireEvent.change(adjustmentInput, {
      target: { value: '승모근이 긴장되지 않게 시선은 사선 아래로 낮추기' },
    });

    fireEvent.click(within(reopenedDialog).getByRole('button', { name: '예시 자세 스케치 넣기' }));

    // Save the updated notes
    fireEvent.click(within(reopenedDialog).getByRole('button', { name: '수정 내용 저장' }));
    expect(within(reopenedDialog).getByRole('status')).toHaveTextContent(
      /수정 내용을 저장했습니다/,
    );

    const updated = usePilatesStore.getState().exercises.find((item) => item.id === created.id)!;
    expect(updated.review).toBeUndefined();
    const updatedDraft = readMovementIdeaDraft(updated)!;
    expect(updatedDraft.triedByInstructor).toBe(true);
    expect(updatedDraft.subjectiveFeeling).toContain('갈비뼈 옆선이 시원하게 열림');
    expect(updatedDraft.adjustmentNote).toContain('시선은 사선 아래로 낮추기');
    expect(updatedDraft.photoDataUrl).toMatch(/^data:image\/svg\+xml/);

    // 5. Add directly to the current class (even if apparatus differs from draftCriteria)
    fireEvent.click(within(reopenedDialog).getAllByRole('button', { name: '수업에 넣기' })[0]!);

    const stateAfterAdd = usePilatesStore.getState();
    expect(stateAfterAdd.exercises.find((item) => item.id === created.id)?.review).toBeUndefined();
    expect(stateAfterAdd.activeSteps).toHaveLength(1);
    expect(stateAfterAdd.activeSteps[0]?.exerciseId).toBe(created.id);
    expect(stateAfterAdd.activeSteps[0]?.instructorNote).toContain('[느낌]');
    expect(stateAfterAdd.activeSteps[0]?.instructorNote).toContain('[수정]');

    // Sheet closes on add and step is rendered in the sequence with honest non-verified badge
    const sequenceRegion = screen.getByRole('region', { name: '오늘의 시퀀스' });
    expect(sequenceRegion).toHaveTextContent('내 창작 메모 · 전문가 검증 아님');
  });

  it('preserves unsaved draft text across Escape/back close, cancel, simulated save error, and prevents duplicate creation on rapid repeated clicks', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText('화면 전환과 설정'));
    fireEvent.click(screen.getByRole('button', { name: '새 동작 메모' }));

    let dialog = screen.getByRole('dialog', { name: /새 동작 메모/ });
    const ideaInput = within(dialog).getByLabelText('한 줄 아이디어');
    fireEvent.change(ideaInput, {
      target: { value: '뒤로가기 후에도 보존되어야 하는 새 동작 메모 초안' },
    });

    // Buffer should hold the unsaved text
    expect(readIdeaWorkingBuffer()?.ideaLine).toBe(
      '뒤로가기 후에도 보존되어야 하는 새 동작 메모 초안',
    );

    // 1. Close via Escape / close button without saving
    fireEvent.click(within(dialog).getByRole('button', { name: '닫기' }));
    expect(screen.queryByRole('dialog', { name: /새 동작 메모/ })).not.toBeInTheDocument();

    // Reopen -> unsaved text is still preserved!
    fireEvent.click(screen.getByLabelText('화면 전환과 설정'));
    fireEvent.click(screen.getByRole('button', { name: '새 동작 메모' }));
    dialog = screen.getByRole('dialog', { name: /새 동작 메모/ });
    expect(within(dialog).getByLabelText('한 줄 아이디어')).toHaveValue(
      '뒤로가기 후에도 보존되어야 하는 새 동작 메모 초안',
    );

    // 2. Simulate save failure -> shows alert and keeps the user's input intact
    const addCustomSpy = vi
      .spyOn(usePilatesStore.getState(), 'addCustomExercise')
      .mockImplementationOnce(() => {
        throw new Error('simulated storage write failure');
      });
    fireEvent.click(within(dialog).getByRole('button', { name: '초안 저장' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      /저장에 실패했습니다\. 작성 중인 내용은 이 화면에 그대로 보관되어 있습니다/,
    );
    expect(within(dialog).getByLabelText('한 줄 아이디어')).toHaveValue(
      '뒤로가기 후에도 보존되어야 하는 새 동작 메모 초안',
    );
    addCustomSpy.mockRestore();

    // 3. Rapid repeated save calls with identical content are deduplicated (idempotency)
    let firstSave!: ReturnType<typeof saveMovementIdeaToStore>;
    let secondSave!: ReturnType<typeof saveMovementIdeaToStore>;
    act(() => {
      firstSave = saveMovementIdeaToStore({
        ideaLine: '연속 클릭 중복 방지 테스트 동작 아이디어',
        workingTitle: '',
        subjectiveFeeling: '',
        adjustmentNote: '',
        photoDataUrl: '',
        apparatus: 'mat',
        durationMin: 3,
      });
      secondSave = saveMovementIdeaToStore({
        ideaLine: '연속 클릭 중복 방지 테스트 동작 아이디어',
        workingTitle: '',
        subjectiveFeeling: '',
        adjustmentNote: '',
        photoDataUrl: '',
        apparatus: 'mat',
        durationMin: 3,
      });
    });
    expect(firstSave.ok).toBe(true);
    expect(secondSave.ok).toBe(true);
    expect(secondSave.exercise?.id).toBe(firstSave.exercise?.id);
    const matching = usePilatesStore
      .getState()
      .exercises.filter((item) => item.cues.includes('연속 클릭 중복 방지 테스트 동작 아이디어'));
    expect(matching).toHaveLength(1);
  });

  it('supports progressive variant & version management: Easy/Hard variation notes, revision history rollback, and variant forking without altering original draft', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText('화면 전환과 설정'));
    fireEvent.click(screen.getByRole('button', { name: '새 동작 메모' }));

    const dialog = screen.getByRole('dialog', { name: /새 동작 메모/ });

    // 1. Save v1 with 1-line idea only
    fireEvent.change(within(dialog).getByLabelText('한 줄 아이디어'), {
      target: { value: 'v1 원본 아이디어: 롱박스 위에서 한 다리 뻗으며 골반 안정화' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: '초안 저장' }));

    const originalEx = usePilatesStore.getState().exercises.find(isMovementIdeaExercise)!;
    expect(readMovementIdeaDraft(originalEx)?.revision).toBe(1);

    // 2. Update idea and add Easy/Hard variations -> creates new revision(s)
    fireEvent.change(within(dialog).getByLabelText('한 줄 아이디어'), {
      target: { value: 'v2 수정 아이디어: 롱박스 위에서 양팔 앞으로 뻗으며 한 다리 신전' },
    });
    fireEvent.change(within(dialog).getByLabelText('쉬운 변형 메모'), {
      target: { value: '발끝을 바닥에 살짝 터치한 상태로 가동범위 절반만 진행' },
    });
    fireEvent.change(within(dialog).getByLabelText('심화 변형 메모'), {
      target: { value: '정점에서 3초 홀드 후 호흡 2회 유지' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: '수정 내용 저장' }));

    const afterUpdateMeta = readMovementIdeaDraft(
      usePilatesStore.getState().exercises.find((item) => item.id === originalEx.id)!,
    )!;
    expect(afterUpdateMeta.revision).toBeGreaterThanOrEqual(2);
    expect(afterUpdateMeta.easyVariation).toContain('가동범위 절반만 진행');
    expect(afterUpdateMeta.hardVariation).toContain('3초 홀드');

    // 3. Non-destructive rollback to v1 from revision history UI
    const revisionBox = within(dialog).getByLabelText('초안 버전 이력');
    expect(revisionBox).toBeInTheDocument();
    fireEvent.click(within(revisionBox).getByRole('button', { name: 'v1 버전으로 복원' }));

    expect(within(dialog).getByLabelText('한 줄 아이디어')).toHaveValue(
      'v1 원본 아이디어: 롱박스 위에서 한 다리 뻗으며 골반 안정화',
    );
    const afterRestoreMeta = readMovementIdeaDraft(
      usePilatesStore.getState().exercises.find((item) => item.id === originalEx.id)!,
    )!;
    expect(afterRestoreMeta.ideaLine).toBe(
      'v1 원본 아이디어: 롱박스 위에서 한 다리 뻗으며 골반 안정화',
    );
    // All previous revisions are preserved non-destructively
    expect(afterRestoreMeta.revisionHistory?.length).toBeGreaterThanOrEqual(3);

    // 4. Fork a new independent variant draft from the current draft
    fireEvent.change(within(dialog).getByLabelText('변형 구분 이름'), {
      target: { value: '초보자 지지면 확장 변형' },
    });
    fireEvent.click(within(dialog).getByTestId('idea-fork-variant'));

    const allIdeaExercises = usePilatesStore.getState().exercises.filter(isMovementIdeaExercise);
    expect(allIdeaExercises).toHaveLength(2);
    const forkedEx = allIdeaExercises.find((item) => item.id !== originalEx.id)!;
    expect(forkedEx.review).toBeUndefined();
    const forkedMeta = readMovementIdeaDraft(forkedEx)!;
    expect(forkedMeta.parentDraftId).toBe(originalEx.id);
    expect(forkedMeta.variantLabelKo).toBe('초보자 지지면 확장 변형');
    expect(forkedMeta.revision).toBe(1);

    // Modifying the forked variant does not alter the original draft
    fireEvent.change(within(dialog).getByLabelText('한 줄 아이디어'), {
      target: { value: '파생 변형 전용 아이디어: 핸드스트랩을 잡고 보조 지지' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: '수정 내용 저장' }));

    const untouchedOriginal = usePilatesStore
      .getState()
      .exercises.find((item) => item.id === originalEx.id)!;
    expect(readMovementIdeaDraft(untouchedOriginal)?.ideaLine).toBe(
      'v1 원본 아이디어: 롱박스 위에서 한 다리 뻗으며 골반 안정화',
    );
  });

  it('supports progressive 4-tier hierarchy (동작 -> 재사용 블록 -> 시퀀스 -> 수업), sub-timing summation, order/reps/L-R, block copy isolation, and past class snapshot immutability', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText('화면 전환과 설정'));
    fireEvent.click(screen.getByRole('button', { name: '새 동작 메모' }));

    const dialog = screen.getByRole('dialog', { name: /새 동작 메모/ });

    // 1. Progressive UX check: hierarchy section is collapsed by default so beginners only see 1-line idea
    const timeBreakdownRegion = within(dialog).getByTestId('idea-time-breakdown');
    const hierarchyDetails = timeBreakdownRegion.closest('details');
    expect(hierarchyDetails).not.toHaveAttribute('open');

    // 2. Configure movement #1 with sub-timing, repetitions, sets, and left-then-right sideMode
    fireEvent.change(within(dialog).getByLabelText('한 줄 아이디어'), {
      target: { value: '사이드 라잉 한 다리 서클 감각 익히기' },
    });
    fireEvent.change(within(dialog).getByLabelText('임시 이름'), {
      target: { value: '사이드 서클 초안' },
    });
    fireEvent.change(within(dialog).getByLabelText('예상 시간 (분)'), {
      target: { value: '4' },
    });
    fireEvent.change(within(dialog).getByLabelText('설명 시간 (초)'), {
      target: { value: '25' },
    });
    fireEvent.change(within(dialog).getByLabelText('전환 시간 (초)'), {
      target: { value: '15' },
    });
    fireEvent.change(within(dialog).getByLabelText('반복 횟수'), {
      target: { value: '8' },
    });
    fireEvent.change(within(dialog).getByLabelText('세트 수'), {
      target: { value: '2' },
    });
    fireEvent.change(within(dialog).getByLabelText('좌우 수행 방식'), {
      target: { value: 'left-then-right' },
    });

    // Verify live sub-timing summation: 4min (240s) = 200s movement + 25s explanation + 15s transition
    expect(timeBreakdownRegion).toHaveTextContent('총 240초 (4분)');
    expect(timeBreakdownRegion).toHaveTextContent('순수 동작 200초 + 설명 25초 + 전환 15초');

    // 3. Create a ReusableBlock from movement #1
    fireEvent.change(within(dialog).getByLabelText('재사용 블록 이름'), {
      target: { value: '고관절·코어 연결 블록' },
    });
    fireEvent.click(within(dialog).getByTestId('create-reusable-block-btn'));

    expect(getSavedReusableBlocks()).toHaveLength(1);
    const createdBlock = getSavedReusableBlocks()[0]!;
    expect(createdBlock.title).toBe('고관절·코어 연결 블록');
    expect(createdBlock.version).toBe(1);

    // 4. Create movement #2 and append it to the same ReusableBlock
    fireEvent.click(within(dialog).getByRole('button', { name: /새 초안 쓰기/ }));
    fireEvent.change(within(dialog).getByLabelText('한 줄 아이디어'), {
      target: { value: '브릿징 정점에서 골반 좌우 틸트 컨트롤' },
    });
    fireEvent.change(within(dialog).getByLabelText('임시 이름'), {
      target: { value: '브릿징 틸트 초안' },
    });
    fireEvent.change(within(dialog).getByLabelText('예상 시간 (분)'), {
      target: { value: '3' },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: '고관절·코어 연결 블록 블록에 현재 동작 추가' }),
    );

    const updatedBlock = getSavedReusableBlocks()[0]!;
    expect(updatedBlock.version).toBe(2);
    expect(updatedBlock.items).toHaveLength(2);

    // Verify block sub-timing summation in UI: 4min + 3min = 7min (420s)
    const blockList = within(dialog).getByTestId('saved-reusable-blocks');
    expect(blockList).toHaveTextContent('총 7분 (420초)');

    // 5. Copy the ReusableBlock into the current class sequence (Sequence tier)
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: '고관절·코어 연결 블록 수업 시퀀스에 블록 복사해 넣기',
      }),
    );

    const stepsAfterBlockInsert = usePilatesStore.getState().activeSteps;
    expect(stepsAfterBlockInsert).toHaveLength(2);
    expect(stepsAfterBlockInsert[0]?.sourceBlockId).toBe(updatedBlock.id);
    expect(stepsAfterBlockInsert[0]?.sourceBlockVersion).toBe(2);
    expect(stepsAfterBlockInsert[0]?.blockInstanceId).toBeTruthy();
    expect(stepsAfterBlockInsert[0]?.sideMode).toBe('left-then-right');
    expect(stepsAfterBlockInsert[0]?.repetitions).toBe(8);
    expect(stepsAfterBlockInsert[0]?.sets).toBe(2);

    // 6. Capture an immutable ClassSequenceSnapshot (Class tier — past class record)
    const pastClassSnapshot = captureCurrentClassHierarchySnapshot('오전 10시 고관절 집중 수업');
    expect(Object.isFrozen(pastClassSnapshot)).toBe(true);
    expect(pastClassSnapshot.steps).toHaveLength(2);
    expect(pastClassSnapshot.timeBreakdown.totalSec).toBe(420);
    const firstStepExerciseId = pastClassSnapshot.steps[0]!.exerciseId;
    const originalSnapshotName = pastClassSnapshot.exerciseSnapshots[firstStepExerciseId]!.nameKo;

    // 7. Mutate the ReusableBlock template order AND mutate the source movement draft afterwards
    act(() => {
      moveIdeaReusableBlockItem(updatedBlock.id, 1, 'up');
      saveMovementIdeaToStore({
        existingExerciseId: firstStepExerciseId,
        ideaLine: '완전히 바뀐 이후 아이디어 텍스트',
        workingTitle: '나중에 바뀐 동작 이름',
        durationMin: 10,
      });
    });

    // Verify block template is now v3 with swapped order
    const blockAfterReorder = getSavedReusableBlocks()[0]!;
    expect(blockAfterReorder.version).toBe(3);
    expect(blockAfterReorder.items[0]?.exerciseId).not.toBe(firstStepExerciseId);

    // Verify sequence steps already inserted in activeSteps were NOT reordered by block template edit
    expect(usePilatesStore.getState().activeSteps[0]?.exerciseId).toBe(firstStepExerciseId);

    // Verify past class snapshot is 100% untouched (immutability guarantee)
    expect(pastClassSnapshot.steps[0]?.exerciseId).toBe(firstStepExerciseId);
    expect(pastClassSnapshot.steps[0]?.durationMin).toBe(4);
    expect(pastClassSnapshot.exerciseSnapshots[firstStepExerciseId]?.nameKo).toBe(
      originalSnapshotName,
    );
    expect(pastClassSnapshot.exerciseSnapshots[firstStepExerciseId]?.ideaLineSnapshot).toBe(
      '사이드 라잉 한 다리 서클 감각 익히기',
    );
  });

  it('isolates movement idea metadata and working buffers per account owner and infers apparatus from 1-line text', () => {
    usePilatesStore.setState({
      activeApparatus: 'mat',
      ownedEquipment: ['mat'],
      draftCriteria: null,
    });

    // Account A saves a 1-line idea mentioning 체어 (chair) without selecting apparatus explicitly
    localStorage.setItem(ACTIVE_OWNER_KEY, 'user-alpha');
    saveMovementIdeaWorkingBuffer({ ideaLine: '알파 강사의 작성 중 버퍼' });
    expect(readIdeaWorkingBuffer().ideaLine).toBe('알파 강사의 작성 중 버퍼');

    const savedAlpha = saveMovementIdeaToStore({
      ideaLine: '체어 페달 프레스 중 흉곽 회전 큐잉',
      subjectiveFeeling: '알파 강사 전용 느낌 기록',
    });
    expect(savedAlpha.ok).toBe(true);
    expect(savedAlpha.exercise?.apparatus).toBe('chair');
    expect(Object.keys(getMovementIdeaMetaMap())).toHaveLength(1);

    // Switch to Account B ('user-beta'): Account A's metadata and working buffer must not leak
    localStorage.setItem(ACTIVE_OWNER_KEY, 'user-beta');
    expect(readIdeaWorkingBuffer().ideaLine).toBe('');
    expect(Object.keys(getMovementIdeaMetaMap())).toHaveLength(0);

    saveMovementIdeaWorkingBuffer({ ideaLine: '베타 강사의 임시 메모' });
    const savedBeta = saveMovementIdeaToStore({
      ideaLine: '캐딜락 롤다운 바 분절 감각 체크',
    });
    expect(savedBeta.ok).toBe(true);
    expect(savedBeta.exercise?.apparatus).toBe('cadillac');
    expect(Object.keys(getMovementIdeaMetaMap())).toHaveLength(1);
    expect(getMovementIdeaMetaMap()[savedAlpha.exercise!.id]).toBeUndefined();

    // Switch back to Account A: Account A's metadata is intact and isolated from Account B
    localStorage.setItem(ACTIVE_OWNER_KEY, 'user-alpha');
    expect(getMovementIdeaMetaMap()[savedAlpha.exercise!.id]?.subjectiveFeeling).toBe(
      '알파 강사 전용 느낌 기록',
    );
    expect(getMovementIdeaMetaMap()[savedBeta.exercise!.id]).toBeUndefined();
  });

  it('infers apparatus from sub-equipment keywords and bodyPosition from posture keywords', () => {
    usePilatesStore.setState({
      activeApparatus: 'mat',
      ownedEquipment: ['mat'],
      draftCriteria: null,
    });

    expect(inferApparatusFromIdeaLine('롱박스 위에서 스완 확장')).toBe('reformer');
    expect(inferApparatusFromIdeaLine('숏박스 라운드 백 복부 연결')).toBe('reformer');
    expect(inferApparatusFromIdeaLine('점프보드 카디오 착지 컨트롤')).toBe('reformer');
    expect(inferApparatusFromIdeaLine('푸시스루 바를 밀며 흉추 신전')).toBe('cadillac');
    expect(inferApparatusFromIdeaLine('트래피즈 레그스프링 서클')).toBe('cadillac');
    expect(inferApparatusFromIdeaLine('스플릿페달 교차 프레스')).toBe('chair');
    expect(inferApparatusFromIdeaLine('스완 바렐 위에서 흉곽 열기')).toBe('barrel');

    expect(inferBodyPositionFromIdeaLine('엎드려 스완 호흡 유지')).toBe('prone');
    expect(inferBodyPositionFromIdeaLine('앉아서 머메이드 측굴 연결')).toBe('seated');
    expect(inferBodyPositionFromIdeaLine('무릎 꿇고 싸이 스트레치')).toBe('kneeling');
    expect(inferBodyPositionFromIdeaLine('옆으로 누워 클램 고관절 외회전')).toBe('side-lying');
    expect(inferBodyPositionFromIdeaLine('서서 런지 정렬 체크')).toBe('standing');
    expect(inferBodyPositionFromIdeaLine('네발 자세에서 버드독 코어 안정화')).toBe('quadruped');
    expect(inferBodyPositionFromIdeaLine('누워서 브릿지 분절')).toBe('supine');

    const saved = saveMovementIdeaToStore({
      ideaLine: '롱박스 위에서 엎드려 스완 신전 감각 찾기',
    });
    expect(saved.ok).toBe(true);
    expect(saved.exercise?.apparatus).toBe('reformer');
    expect(saved.exercise?.bodyPosition).toBe('prone');
  });

  it('syncs activeSteps when editing an idea already in class and clicking 수정 내용 저장, and scrolls to reflection section on draft save', () => {
    const scrollSpy = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollSpy,
    });

    render(<App />);
    fireEvent.click(screen.getByLabelText('화면 전환과 설정'));
    fireEvent.click(screen.getByRole('button', { name: '새 동작 메모' }));
    const dialog = screen.getByRole('dialog', { name: /새 동작 메모/ });

    fireEvent.change(within(dialog).getByLabelText('한 줄 아이디어'), {
      target: { value: '풋바 밀며 골반 중립 유지하기' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: '초안 저장' }));
    expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'nearest' });

    const created = usePilatesStore.getState().exercises.find(isMovementIdeaExercise)!;
    act(() => {
      addMovementIdeaToCurrentClass(created.id);
    });
    expect(usePilatesStore.getState().activeSteps).toHaveLength(1);
    expect(usePilatesStore.getState().activeSteps[0]?.durationMin).toBe(3);

    // Edit feeling, adjustment, and duration then click "수정 내용 저장" (without clicking "수정 후 수업에 반영")
    fireEvent.change(within(dialog).getByLabelText('직접 해본 느낌'), {
      target: { value: '내전근 연결이 먼저 느껴짐' },
    });
    fireEvent.change(within(dialog).getByLabelText('수정할 점'), {
      target: { value: '발뒤꿈치 간격을 주먹 하나로 유지' },
    });
    fireEvent.change(within(dialog).getByLabelText('예상 시간 (분)'), {
      target: { value: '5' },
    });
    fireEvent.change(within(dialog).getByLabelText('반복 횟수'), {
      target: { value: '10' },
    });
    fireEvent.change(within(dialog).getByLabelText('세트 수'), {
      target: { value: '3' },
    });
    fireEvent.change(within(dialog).getByLabelText('좌우 수행 방식'), {
      target: { value: 'left-then-right' },
    });

    fireEvent.click(within(dialog).getByRole('button', { name: '수정 내용 저장' }));

    const syncedStep = usePilatesStore.getState().activeSteps[0]!;
    expect(syncedStep.durationMin).toBe(5);
    expect(syncedStep.repetitions).toBe(10);
    expect(syncedStep.sets).toBe(3);
    expect(syncedStep.sideMode).toBe('left-then-right');
    expect(syncedStep.instructorNote).toContain('[느낌] 내전근 연결이 먼저 느껴짐');
    expect(syncedStep.instructorNote).toContain('[수정] 발뒤꿈치 간격을 주먹 하나로 유지');
    expect(syncedStep.humanDraftRevision).toBeGreaterThanOrEqual(2);
    expect(syncedStep.exerciseSnapshot?.defaultDurationMin).toBe(5);
  });

  it('populates backup snapshot metadata on PilatesExercise, passes cloudBackupSchema, and recovers metadata when localStorage metaMap is empty', () => {
    const saved = saveMovementIdeaToStore({
      ideaLine: '트래피즈에서 롤다운 바 잡고 척추 분절하기',
      workingTitle: '롤다운 분절 변형',
      subjectiveFeeling: '복부 수축이 먼저 들어와야 허리가 편함',
      adjustmentNote: '호흡을 길게 내쉬며 분절 속도 늦추기',
      photoDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    });
    expect(saved.ok).toBe(true);
    const exercise = saved.exercise!;
    expect(exercise.ideaLineSnapshot).toBe('트래피즈에서 롤다운 바 잡고 척추 분절하기');
    expect(exercise.variantLabelKo).toBe('롤다운 분절 변형');
    expect(exercise.feelLogsSnapshot).toHaveLength(1);
    expect(exercise.modificationLogsSnapshot).toHaveLength(1);
    expect(exercise.photoReferencesSnapshot).toHaveLength(1);

    // Must pass cloudBackupSchema exerciseSchema validation
    const parsed = exerciseSchema.safeParse(exercise);
    expect(parsed.success).toBe(true);

    // Simulate restoring backup on a new device where metaMap and humanDraftMap in localStorage are empty
    resetMovementIdeaStateForTests();
    const recoveredMeta = getMovementIdeaMeta(exercise);
    expect(recoveredMeta.ideaLine).toBe('트래피즈에서 롤다운 바 잡고 척추 분절하기');
    expect(recoveredMeta.workingTitle).toBe('롤다운 분절 변형');
    expect(recoveredMeta.subjectiveFeeling).toBe('복부 수축이 먼저 들어와야 허리가 편함');
    expect(recoveredMeta.adjustmentNote).toBe('호흡을 길게 내쉬며 분절 속도 늦추기');
    expect(recoveredMeta.photoDataUrl).toContain('data:image/png;base64,');
  });

  it('migrates anonymous idea keys on sign-in and clears in-memory buffer on sign-out via syncMovementIdeaAccountScope', () => {
    localStorage.removeItem(ACTIVE_OWNER_KEY);
    saveMovementIdeaWorkingBuffer({ ideaLine: '익명 작성 중 버퍼' });
    const anonSaved = saveMovementIdeaToStore({
      ideaLine: '익명 상태에서 저장한 첫 아이디어',
    });
    expect(anonSaved.ok).toBe(true);

    // Transition from anonymous to 'instructor-1'
    localStorage.setItem(ACTIVE_OWNER_KEY, 'instructor-1');
    syncMovementIdeaAccountScope('__anonymous__', 'instructor-1');
    expect(getMovementIdeaMetaMap('instructor-1')[anonSaved.exercise!.id]?.ideaLine).toBe(
      '익명 상태에서 저장한 첫 아이디어',
    );

    // Save buffer under 'instructor-1', then sign out to '__anonymous__'
    saveMovementIdeaWorkingBuffer({ ideaLine: '강사 1의 미저장 버퍼' });
    localStorage.removeItem(ACTIVE_OWNER_KEY);
    syncMovementIdeaAccountScope('instructor-1', '__anonymous__');
    expect(readIdeaWorkingBuffer().ideaLine).toBe('');
  });
});
