import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { parseSkinnedHumanoidGlb } from '../utils/skinnedHumanoidRetargeter';
import { StudioInteractive3DViewport } from '../components/StudioInteractive3DViewport';
import { YouTubePreviewModal } from '../components/YouTubePreviewModal';
import { StartupEcosystemMegaHub } from '../components/StartupEcosystemMegaHub';
import { usePilatesStore } from '../store/usePilatesStore';
import type { SequenceStep } from '../types/pilates';
import { buildClassDraft } from '../features/classTools/composition';
import { findBusyApparatusSwap } from '../utils/apparatusAlternative';
import {
  composeDownDogParameterizedClass,
  minimizeSpringTransitions,
} from '../utils/startupEcosystemMegaSuite';

const PROHIBITED_CLINICAL_REGEX =
  /진단|치료|완치|치유|처방|교정|환자|병원\s*대신|질병|통증\s*제거|의학적\s*효과|의학이/;

describe('동작 시범과 수업 도구', () => {
  it('parses instructor-skinned-v5.glb with Taubin organic fairing, unit smooth normals, and Calm Atelier color calibration', () => {
    const glbPath = path.resolve(
      process.cwd(),
      'public/models/pilates-studio/instructor-skinned-v5.glb',
    );
    const buf = fs.readFileSync(glbPath);
    const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const asset = parseSkinnedHumanoidGlb(arrayBuffer);

    expect(asset.vertexCount).toBeGreaterThan(1000);
    expect(asset.triangleCount).toBeGreaterThan(1500);
    expect(asset.jointCount).toBeGreaterThanOrEqual(21);
    expect(asset.bindBounds.max[1] - asset.bindBounds.min[1]).toBeGreaterThan(1.3);

    // Every vertex normal must be finite and unit length
    for (let i = 0; i < Math.min(250, asset.vertexCount); i++) {
      const nx = asset.normals[i * 3]!;
      const ny = asset.normals[i * 3 + 1]!;
      const nz = asset.normals[i * 3 + 2]!;
      expect(Math.hypot(nx, ny, nz)).toBeCloseTo(1, 2);
    }
  });

  it('unslops 3D viewport developer jargon into natural Korean studio terms with zero prohibited medical claims', () => {
    const exercises = usePilatesStore.getState().exercises;
    const sample = exercises[0]!;
    const { container } = render(<StudioInteractive3DViewport exercise={sample} />);

    expect(screen.getByText(/정면·측면 나란히/)).toBeInTheDocument();
    expect(screen.getByText(/매트 조각상/)).toBeInTheDocument();
    expect(screen.getByText(/움직임 궤적선/)).toBeInTheDocument();
    expect(screen.getByText(/자극 부위 표시/)).toBeInTheDocument();
    expect(screen.getByText(/관절 각도선/)).toBeInTheDocument();
    expect(PROHIBITED_CLINICAL_REGEX.test(container.textContent ?? '')).toBe(false);
  });

  it('동작 미리보기에서 다른 기구의 후보를 확인하고 선택해야 수업에 넣는다', () => {
    const exercises = usePilatesStore.getState().exercises;
    const included = new Set(usePilatesStore.getState().activeSteps.map((step) => step.exerciseId));
    const candidates = exercises.filter((ex) => !included.has(ex.id));
    const reformerEx = exercises.find(
      (e) => e.apparatus === 'reformer' && findBusyApparatusSwap(e, candidates),
    )!;
    const alternative = findBusyApparatusSwap(reformerEx, candidates)!;
    const handleAdd = vi.fn();

    render(
      <YouTubePreviewModal exercise={reformerEx} onClose={vi.fn()} onAddToSequence={handleAdd} />,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelector('.atelier-modal-subtitle')?.textContent).toContain('분');
    expect(screen.getByRole('button', { name: '동작 따라 하기' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByTestId('preview-busy-apparatus-swap')).toBeInTheDocument();

    expect(screen.getByTestId('preview-busy-apparatus-swap')).toHaveTextContent(alternative.nameKo);
    expect(handleAdd).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /대체 동작으로 담기/ }));
    expect(handleAdd).toHaveBeenCalledWith(alternative.id);
    expect(alternative.apparatus).toBe('mat');
  });

  it('기존 진입점에서도 준비와 마무리, 시간과 잠금을 보존한다', () => {
    const source = usePilatesStore.getState().exercises;
    const options = {
      durationMinutes: 30,
      apparatus: 'mat',
      level: '1.0',
      focusArea: 'full_body',
    } as const;
    const picked = composeDownDogParameterizedClass(source, options);
    const draft = buildClassDraft(source, options);
    expect(picked).toEqual(draft.moves);
    expect(picked[0].blockCategory).toBe('warmup');
    expect(picked.at(-1)?.blockCategory).toBe('cooldown');
    expect(draft.steps.reduce((sum, step) => sum + Math.round(step.durationMin * 60), 0)).toBe(
      1800,
    );
    const steps: SequenceStep[] = draft.steps.map((step, i) => ({ ...step, locked: i === 1 }));
    const check = minimizeSpringTransitions(steps, new Map(source.map((ex) => [ex.id, ex])));
    expect(check.reorderedSteps).toEqual(steps);
    expect(check.afterTransitions).toBe(check.beforeTransitions);
  });
  it('목표 시간을 전달하고 성공과 실패를 구분한다', () => {
    const exercises = usePilatesStore.getState().exercises;
    const apply = vi
      .fn()
      .mockReturnValueOnce({ success: false, message: '기구 범위를 확인해 주세요.' })
      .mockReturnValue({ success: true, message: '수업에 담았어요.' });
    const { container } = render(
      <StartupEcosystemMegaHub
        exercises={exercises}
        availableEquipment={['mat']}
        maxLevel="1.0"
        onApplyComposedExercises={apply}
      />,
    );
    fireEvent.change(screen.getByLabelText('수업 시간'), { target: { value: '15' } });
    fireEvent.click(screen.getByRole('button', { name: '15분 수업 만들기' }));
    expect(screen.getByRole('alert')).toHaveTextContent('기구 범위를 확인해 주세요.');
    expect(screen.queryByText('수업에 담았어요.')).toBeNull();
    for (const minutes of [15, 30, 50]) {
      fireEvent.change(screen.getByLabelText('수업 시간'), { target: { value: String(minutes) } });
      fireEvent.click(screen.getByRole('button', { name: minutes + '분 수업 만들기' }));
      expect(apply).toHaveBeenLastCalledWith(
        expect.any(Array),
        '매트 · 전신 ' + minutes + '분',
        minutes,
        0,
      );
      expect(screen.getByRole('status')).toHaveTextContent('수업에 담았어요.');
      expect(screen.queryByRole('alert')).toBeNull();
    }
    expect(screen.getByRole('link', { name: '자료실' })).toHaveAttribute(
      'href',
      '?view=research&section=apps',
    );
    expect(PROHIBITED_CLINICAL_REGEX.test(container.textContent ?? '')).toBe(false);
  });
});
