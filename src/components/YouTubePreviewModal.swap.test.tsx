import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { ALL_INTERNALIZED_BY_ID as catalog } from '../data/completePilatesSpecialtyRepertoire';
import { usePilatesStore as store } from '../store/usePilatesStore';
import { YouTubePreviewModal } from './YouTubePreviewModal';

vi.mock('./MotionReferencePlayer', () => ({ MotionReferencePlayer: () => null }));

const reformer = catalog.get('original-reformer-supine-breath')!;
const mat = catalog.get('original-mat-rib-breath')!;
const original = store.getState();
const swap = () => screen.getByRole('button', { name: '+ 대체 동작으로 담기' });

beforeEach(() => {
  sessionStorage.clear();
  store.setState({ exercises: [reformer, mat], activeSteps: [] });
});
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  store.setState(original, true);
});

describe('동작 상세에서 매트 동작으로 바꾸기', () => {
  it('등록에 실패해도 창은 열어 두며 다시 담을 수 있다', () => {
    const close = vi.fn();
    const add = vi
      .fn()
      .mockReturnValueOnce({ success: false, message: '이번 수업은 리포머만 사용해요.' })
      .mockReturnValueOnce({ success: true });
    render(<YouTubePreviewModal exercise={reformer} onClose={close} onAddToSequence={add} />);
    const bar = screen.getByTestId('preview-busy-apparatus-swap');
    expect(within(bar).getByText(mat.nameKo)).toBeVisible();
    fireEvent.click(swap());
    expect(add).toHaveBeenCalledWith(mat.id);
    expect(screen.getByRole('alert')).toHaveTextContent('이번 수업은 리포머만 사용해요.');
    expect(close).not.toHaveBeenCalled();
    fireEvent.click(swap());
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('편집 중인 메모가 있으면 원본과 대체 동작 모두 저장을 기다린다', () => {
    const add = vi.fn();
    render(<YouTubePreviewModal exercise={reformer} onClose={vi.fn()} onAddToSequence={add} />);
    fireEvent.click(screen.getByRole('button', { name: '수업 메모 편집' }));
    fireEvent.change(screen.getByLabelText('수업에서 건넬 말'), {
      target: { value: '어깨를 편하게 두세요.' },
    });
    fireEvent.click(screen.getByRole('button', { name: '동작 따라 하기' }));
    expect(swap()).toBeDisabled();
    expect(swap()).toHaveAccessibleDescription('메모를 먼저 저장하면 수업안에 추가할 수 있어요.');
    fireEvent.click(swap());
    expect(add).not.toHaveBeenCalled();
  });

  it('이미 수업에 있는 동작은 다시 제안하지 않는다', () => {
    store.setState({
      activeSteps: [
        {
          stepId: 'included',
          exerciseId: mat.id,
          order: 1,
          durationMin: 3,
          selectedLayer: 'standard',
          blockCategory: mat.blockCategory,
        },
      ],
    });
    render(<YouTubePreviewModal exercise={reformer} onClose={vi.fn()} onAddToSequence={vi.fn()} />);
    expect(screen.queryByTestId('preview-busy-apparatus-swap')).toBeNull();
  });
});
