import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INITIAL_EXERCISES } from '../../data/pilatesCatalog';
import { studioInstructorStore } from '../../utils/skinnedHumanoidRetargeter';
import { exportStudioMotionGlb } from './index';
import { MotionDownload } from './MotionDownload';

vi.mock('../../data/universal3dExerciseRigs', () => ({ hasDedicated3DExerciseRig: () => true }));
vi.mock('../exerciseTheory/demonstration', () => ({ matchesRegisteredInstructions: () => true }));
vi.mock('../../utils/apparatusDynamicGlbLoader', () => ({
  getCachedApparatusDynamicAsset: () => ({}),
  preloadApparatusDynamicGlb: vi.fn(),
}));
vi.mock('../../utils/skinnedHumanoidRetargeter', async () => {
  const { createInstructorStore } = await import('../instructors/instructorStore');
  return {
    studioInstructorStore: createInstructorStore((bytes: ArrayBuffer) => ({
      guideSourceGlb: bytes,
      hasGuideBindPose: true,
    })),
  };
});
vi.mock('./index', () => ({ exportStudioMotionGlb: vi.fn() }));

const [first, second] = INITIAL_EXERCISES;
const saved = vi.fn<(filename: string) => void>();
const makeFile = vi.mocked(exportStudioMotionGlb);

beforeEach(async () => {
  vi.stubGlobal('fetch', async () => new Response(new Uint8Array([1])));
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL() {
        return 'blob:test-motion';
      }
      static revokeObjectURL() {}
    },
  );
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved(this.download);
  });
  studioInstructorStore.reset(null);
  await studioInstructorStore.select('rose');
  makeFile.mockResolvedValue(new Uint8Array([1]));
});
afterEach(() => {
  cleanup();
  studioInstructorStore.reset(null);
  localStorage.removeItem('pilates-flow.studio.instructor.v1');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

async function start() {
  let release!: (bytes: Uint8Array<ArrayBuffer>) => void;
  makeFile.mockReturnValueOnce(
    new Promise((resolve) => {
      release = resolve;
    }),
  );
  const ui = render(<MotionDownload exercise={first} />);
  fireEvent.click(screen.getByText('3D 동작 저장'));
  fireEvent.click(screen.getByRole('button'));
  await waitFor(() => expect(makeFile).toHaveBeenCalledTimes(1));
  expect(screen.getByRole('button')).toBeDisabled();
  return {
    ...ui,
    finish: () =>
      act(async () => {
        release(new Uint8Array([2]));
      }),
  };
}

describe('3D 동작 저장', () => {
  it('동작을 바꾸면 앞서 만들던 파일을 버리고 새 동작만 저장한다', async () => {
    const ui = await start();
    ui.rerender(<MotionDownload exercise={second} />);
    expect(screen.getByRole('button')).toBeEnabled();
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(saved).toHaveBeenCalledWith('pilates-' + second.id + '-rose.glb'));
    await ui.finish();
    expect(saved).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent('다운로드를 시작');
    ui.rerender(<MotionDownload exercise={first} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
  it('강사 변경 중에 끝난 이전 요청은 저장하지 않는다', async () => {
    const ui = await start();
    await act(async () => {
      await studioInstructorStore.select('mint');
    });
    await ui.finish();
    expect(saved).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).toBeEnabled();
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(saved).toHaveBeenCalledWith('pilates-' + first.id + '-mint.glb'));
  });
  it('닫은 화면에서 생성이 끝나도 다운로드하지 않는다', async () => {
    const ui = await start();
    ui.unmount();
    await ui.finish();
    expect(saved).not.toHaveBeenCalled();
  });
  it('파일 생성이 실패하면 같은 선택으로 재시도할 수 있다', async () => {
    makeFile.mockRejectedValueOnce(new Error('export'));
    render(<MotionDownload exercise={first} />);
    fireEvent.click(screen.getByText('3D 동작 저장'));
    fireEvent.click(screen.getByRole('button'));
    await screen.findByText(/동작 파일을 만들지 못했어요/);
    expect(screen.getByRole('button')).toBeEnabled();
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
  });
});
