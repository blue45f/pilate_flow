import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ALL_INTERNALIZED_BY_ID as catalog } from '../../data/completePilatesSpecialtyRepertoire';
import { hasDedicated3DExerciseRig } from '../../data/universal3dExerciseRigs';
import { sampleStudio3DMotionRig } from '../../utils/studio3dMotionTrack';
import { poseTrace, traceIntervals } from './poseTrace';
import { lessonFor } from './theory';
import ExerciseTheory from './ExerciseTheory';

afterEach(cleanup);

describe('시범 경로와 단계별 설명', () => {
  it('움직임이 보이는 경로만 그리고 모든 표시를 그림 안에 둔다', () => {
    const mismatches: string[] = [];
    let count = 0;
    for (const exercise of catalog.values()) {
      const trace = poseTrace(exercise);
      if (!trace) continue;
      count++;
      const { id } = exercise;
      if (!hasDedicated3DExerciseRig(exercise) || trace.frames.length !== traceIntervals + 1 ||
        trace.path.some(([x,y], i) => !Number.isFinite(x + y) || x < 20 || x > 340 || y < 14 || y > 179 ||
          trace.frames[i][trace.joint] !== trace.path[i])) mismatches.push(id);
      const lesson = lessonFor(exercise)!;
      expect(trace.captions[0]).toBe(lesson.phases[0]);
      expect(trace.captions[traceIntervals / 2]).toBe(lesson.phases[1]);
      expect(trace.captions[traceIntervals]).toBe(lesson.phases[2]);
      expect(trace.path.at(-1), id).toEqual(trace.path[0]);
    }
    expect(mismatches).toEqual([]);
    expect(count).toBeGreaterThan(380);
  }, 30000);

  it('옆으로 누운 다리 스프링과 한 팔 페달은 보정 후 실제 움직이는 쪽에 연결한다', () => {
    for (const suffix of ['up-down', 'front-back']) {
      const exercise = catalog.get('expanded-cadillac-side-leg-springs-' + suffix)!;
      const start = sampleStudio3DMotionRig(exercise, 0);
      const trace = poseTrace(exercise)!;
      expect(trace.joint).toBe('lAnkle');
      for (const t of [0.17, 0.51, 0.92]) {
        const sample = sampleStudio3DMotionRig(exercise, t);
        expect(sample.sideLegSpring).toBe('left');
        expect(sample.trajectoryFocus).toBe('lFoot');
        expect(sample.rFoot).toEqual(start.rFoot);
        expect(sample.lFoot).not.toEqual(start.lFoot);
      }
    }
    const chair = catalog.get('expanded-chair-push-down-one-arm')!;
    expect(poseTrace(chair)!.joint).toBe('lWr');
    expect(sampleStudio3DMotionRig(chair, 1).lHand[2]).toBeLessThan(sampleStudio3DMotionRig(chair, 0).lHand[2]);
  });

  it('팔꿈치·발끝처럼 지점이 다를 때 같은 그림으로 뭉뚱그리지 않는다', () => {
    expect(poseTrace(catalog.get('original-cadillac-table-ankle')!)?.joint).toBe('rToe');
    expect(poseTrace(catalog.get('original-mat-clam')!)?.joint).toBe('rKnee');
    expect(poseTrace(catalog.get('original-mat-rib-breath')!)).toBeUndefined();
    expect(poseTrace({ ...catalog.get('original-mat-clam')!, cues: ['다른 시범'] })).toBeUndefined();
  });

  it('경로를 직접 짚어 설명과 자세를 함께 바꾸고 원리로 돌아온다', () => {
    const exercise = catalog.get('expanded-reformer-elephant')!;
    const lesson = lessonFor(exercise)!;
    render(<ExerciseTheory exercise={exercise} />);
    fireEvent.click(screen.getByRole('button', { name: '발목 경로 보기' }));
    const diagram = screen.getByRole('img', { name: /발목 · 옆에서 본 경로/ });
    const scrubber = screen.getByRole('slider', { name: '발목 경로 살펴보기' });
    const peak = diagram.innerHTML;
    expect(scrubber).toHaveAttribute('aria-valuetext', lesson.phases[1]);
    for (const endpoint of [0, 100]) {
      fireEvent.change(scrubber, { target: { value: endpoint } });
      expect(diagram.innerHTML).not.toEqual(peak);
      expect(scrubber).toHaveAttribute('aria-valuetext', lesson.phases[endpoint ? 2 : 0]);
    }
    fireEvent.click(screen.getByRole('button', { name: '원리 그림 보기' }));
    expect(screen.queryByRole('slider')).toBeNull();
    expect(screen.getByRole('img', { name: /탄성력/ })).toBeVisible();
  });
});
