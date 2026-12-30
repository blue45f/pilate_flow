import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampleBlenderExercisePose } from './exercise-pose.mjs';

const times = { start: 0, middle: 1, end: 0.42 };
const base = Object.freeze({
  id: 'original-mat-band-row',
  apparatus: 'mat',
  props: ['theraband'],
  bodyPosition: 'seated',
  footbar: 'none',
  headrest: 'flat',
  box: 'none',
});
const variation = Object.freeze({
  ...base,
  id: 'original-mat-band-row--var-circle',
  props: ['magic-circle', 'theraband'],
});

test('선택한 항목의 그림 경로는 유지하고 자세와 소도구는 재생할 원형에서 가져온다', () => {
  const calls = [];
  const resolve = (selected) => {
    assert.equal(selected, variation);
    return base;
  };
  const pose = sampleBlenderExercisePose(
    variation,
    times,
    (exercise, phase, returning) => {
      assert.equal(exercise, base);
      calls.push([phase, returning]);
      return { rigId: 'mat-band-row', chest: [0, 0, phase], withTheraband: true };
    },
    resolve,
  );
  assert.deepEqual(calls, [
    [0, false],
    [1, false],
    [0.42, true],
  ]);
  assert.equal(pose.id, variation.id);
  assert.equal(pose.demonstrationId, base.id);
  assert.equal(pose.rigId, 'mat-band-row');
  assert.deepEqual(pose.props, ['theraband']);
  assert.deepEqual(variation.props, ['magic-circle', 'theraband']);
  assert.deepEqual(pose.phases.end, { chest: [0, 0, 0.42], withTheraband: true });
});

test('별도 시범이나 직접 편집한 항목은 기존 내보내기 형식과 설정을 보존한다', () => {
  const sample = (item, phase) => ({ rigId: item.id, chest: [0, phase, 0] });
  const actual = sampleBlenderExercisePose(variation, times, sample, (item) => item);
  assert.deepEqual(actual, sampleBlenderExercisePose(variation, times, sample));
  assert.equal('demonstrationId' in actual, false);
  assert.deepEqual(actual.props, variation.props);
});

test('기구가 다른 자세를 섞어 그리지 않는다', () => {
  assert.throws(
    () =>
      sampleBlenderExercisePose(
        variation,
        times,
        () => assert.fail(),
        () => ({ ...base, apparatus: 'chair' }),
      ),
    /Incompatible demonstration apparatus/,
  );
});
