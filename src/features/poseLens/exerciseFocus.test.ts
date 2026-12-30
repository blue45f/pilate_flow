import { describe, expect, it } from 'vitest';
import {
  ALL_INTERNALIZED_BY_ID,
  resolveFullUnifiedExercisePool,
} from '../../data/completePilatesSpecialtyRepertoire';
import { INITIAL_EXERCISES } from '../../data/pilatesCatalog';
import { exerciseFocus } from './exerciseFocus';
import { joints, suggestedJoint } from './motion';

function exercise(id: string) {
  const item = ALL_INTERNALIZED_BY_ID.get(id);
  if (!item) throw Error('Unknown exercise fixture ' + id);
  return item;
}

describe('카메라 분석의 관찰 항목', () => {
  it.each([
    ['original-mat-bridge', 'hip', '골반'],
    ['world-mat-shoulder-bridge-classic', 'hip', '골반'],
    ['expanded-mat-hundred', 'shoulder', '리듬'],
    ['expanded-mat-swimming', 'shoulder', '리듬'],
    ['original-mat-knee-fold', 'hip', '허벅지'],
    ['world-mat-toe-taps', 'hip', '허벅지'],
    ['expanded-reformer-elephant', 'hip', '캐리지'],
    ['expanded-mat-leg-pull-front', 'hip', '지지'],
    ['world-reformer-reformer-side-splits-heavy', 'hip', '다리'],
    ['world-chair-chair-reverse-swan', 'hip', '몸통'],
    ['original-reformer-parallel-footwork', 'knee', '무릎'],
    ['world-reformer-footwork-running-prancing', 'ankle', '뒤꿈치'],
    ['world-reformer-jumpboard-parallel-jump', 'knee', '보드'],
    ['specialty-mat-bean-bag-rollup-forearm-wrist-endurance', 'shoulder', '줄'],
    ['world-mat-fusion-mobility-scapular-pushup', 'elbow', '달라지는지'],
    ['original-mat-rib-breath', 'shoulder', '호흡은 측정할 수 없어요'],
  ])('%s의 관찰 관절과 내용이 일치한다', (id, joint, keyword) => {
    const item = exercise(id);
    expect(suggestedJoint(item)).toBe(joint);
    expect(exerciseFocus(item).cue).toContain(keyword);
  });

  it('직접 바꾼 관절에 이전 동작의 안내가 섞이지 않는다', () => {
    const item = exercise('original-mat-bridge');
    const result = exerciseFocus(item, 'elbow');
    expect(result.joint).toBe('elbow');
    expect(result.cue).toContain('팔꿈치');
    expect(result.cue).not.toContain('골반');
  });

  it('수록한 모든 동작에 관찰할 수 있는 한 가지 항목만 보인다', () => {
    const pool = resolveFullUnifiedExercisePool(INITIAL_EXERCISES);
    expect(pool).toHaveLength(3008);
    const prompts = pool.map((item) => exerciseFocus(item));
    const invalid = prompts.filter(
      ({ cue, joint }) =>
        !(joint in joints) ||
        !cue ||
        cue.length > 55 ||
        /진단|처방|치료|점수|완벽|정상|위험|교정|[0-9]+[%°]/.test(cue),
    );
    expect(invalid).toEqual([]);
    expect(new Set(prompts.map(({ joint }) => joint))).toEqual(new Set(Object.keys(joints)));
  });
});
