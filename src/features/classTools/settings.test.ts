import { describe, expect, it } from 'vitest';
import { INITIAL_EXERCISES } from '../../data/pilatesCatalog';
import type { SequenceStep } from '../../types/pilates';
import { apparatusName, describeClass, minimizeSpringTransitions } from './settings';

const byId = new Map(INITIAL_EXERCISES.map((ex) => [ex.id, ex]));
const reformer = INITIAL_EXERCISES.find((ex) => ex.apparatus === 'reformer')!;
const mat = INITIAL_EXERCISES.find((ex) => ex.apparatus === 'mat')!;
const step = (
  order: number,
  customSpringOverride: string,
  extra: Partial<SequenceStep> = {},
): SequenceStep => ({
  order,
  stepId: 'seq-' + order,
  exerciseId: reformer.id,
  blockCategory: reformer.blockCategory,
  durationMin: 3,
  selectedLayer: 'standard',
  customSpringOverride,
  ...extra,
});

describe('수업의 설정과 실제 순서', () => {
  it('직접 적은 리포머 설정만 대조하고 잠금과 휴식, 좌우, 메모, 시간을 보존한다', () => {
    const steps = [
      step(1, '1R 1B', { locked: true }),
      step(2, '2R', { classSection: 'main', sideMode: 'left' }),
      step(3, '2 Red', { sideMode: 'right' }),
      step(4, '', { kind: 'rest', exerciseId: '', durationMin: 1 }),
      step(5, '1 Blue + 1 Red', { instructorNote: '지지 확인' }),
      step(6, '2R', { classSection: 'cooldown' }),
    ];
    const previous = structuredClone(steps);
    const preview = minimizeSpringTransitions(steps, byId);
    expect(preview.beforeTransitions).toBe(3);
    expect(preview.afterTransitions).toBe(3);
    expect(preview.reorderedSteps).toEqual(previous);
    expect(steps).toEqual(previous);
    expect(describeClass(steps, byId).rows[3].title).toBe('휴식');
  });
  it('같은 설정의 다른 표기와 미확인 값, 다른 기구, 없는 동작을 교체 횟수로 더하지 않는다', () => {
    const rows = [
      step(1, '1R 1B'),
      step(2, '1 Blue + 1 Red'),
      step(3, '1R (또는 1B)'),
      step(4, '3R'),
      step(5, '1R', { exerciseId: mat.id }),
      step(6, '1R'),
      step(7, '', { exerciseId: 'gone' }),
      step(8, '2R'),
      step(9, '강사가 기구별 설정'),
      step(10, '1R'),
    ];
    const report = describeClass(rows, byId);
    expect(report.springChanges).toBe(0);
    expect(report.rows[2].springNote).toBe('스프링 확인');
    expect(report.rows[4].springNote).toBe('');
    expect(report.rows[6].title).toBe('동작 확인 필요');
    expect(report.planes.map((p) => p.count)).toEqual([0, 0, 0, 0]);
  });
  it('실제 박스·풋바·소도구와 머리받침 제한을 반영하고 다른 기구에는 풋바를 쓰지 않는다', () => {
    const row = step(1, '1B', {
      exerciseId: 'original-reformer-supported-bridge',
      headrestOverride: 'up',
      boxOverride: 'long-box',
      footbarOverride: 'low',
      propOverride: 'mini-ball',
    });
    const report = describeClass([row, step(2, '2R', { exerciseId: mat.id })], byId);
    expect(report.rows[0].summary).toEqual(
      expect.arrayContaining(['롱박스', '풋바 낮게', '미니볼', '머리받침 평평']),
    );
    expect(report.rows[1].summary.join()).not.toMatch(/풋바|머리받침|스프링/);
    expect(apparatusName({ ...mat, requiredEquipment: [] })).toBe('기구 확인 필요');
    expect(apparatusName({ ...mat, id: 'specialty-cadillac-pedopull-foo' })).toBe('페디풀');
  });
  it('쉬거나 이른 구간에 놓았다는 이유로 거꾸로 드는 동작을 준비로 간주하지 않는다', () => {
    const danger = {
      ...reformer,
      id: 'turn',
      nameEn: 'Jackknife',
      blockCategory: 'warmup' as const,
    };
    const catalog = new Map(byId).set(danger.id, danger);
    const hazard = step(2, '1B', { exerciseId: danger.id });
    expect(
      describeClass([step(1, '', { kind: 'rest', exerciseId: '' }), hazard], catalog).rows[1]
        .notice,
    ).toContain('먼저 준비');
    expect(describeClass([step(1, '1R'), hazard], catalog).rows[1].notice).toBe('');
  });
});
