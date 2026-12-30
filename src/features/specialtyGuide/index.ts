import { observationIds } from '../exerciseTheory/observation';
import { SPECIALTY_PILATES_BY_ID } from '../../data/completePilatesSpecialtyRepertoire';
import type { PilatesExercise } from '../../types/pilates';
import type { ExercisePracticeGuide } from '../../utils/exercisePracticeGuide';
import type { RegisteredNotes } from './types';
import classical34 from './notes/classical-34';
import spineCorrectorArc from './notes/spine-corrector-arc';
import splitPedalChair from './notes/split-pedal-chair';
import jumpboardCardio from './notes/jumpboard-cardio';
import cadillacTowerMastery from './notes/cadillac-tower-mastery';
import prenatalPostnatal from './notes/prenatal-postnatal';
import boneSafeNeutral from './notes/bone-safe-neutral';
import jointGentleCare from './notes/joint-gentle-care';
import sportGolfRunner from './notes/sport-golf-runner';
import classicalReformerOrder from './notes/classical-reformer-order';
import smallClassicalPedopull from './notes/small-classical-pedopull';
import highElectricArmChair from './notes/high-electric-arm-chair';
import suspensionKonnectorMotr from './notes/suspension-konnector-motr';
import slowMicroCarriageBurn from './notes/slow-micro-carriage-burn';
import spiralWaveFascia from './notes/spiral-wave-fascia';
import stottBasiPrecision from './notes/stott-basi-precision';
import wundaLadderCadillacVault from './notes/wunda-ladder-cadillac-vault';
import wallHomePropSculpt from './notes/wall-home-prop-sculpt';
import barreAthleticCircuit from './notes/barre-athletic-circuit';
import seniorDeskDailyReset from './notes/senior-desk-daily-reset';

// Artwork anchors are shared by unrelated movements and cannot identify a lesson.
const notes: RegisteredNotes = {
  ...classical34,
  ...spineCorrectorArc,
  ...splitPedalChair,
  ...jumpboardCardio,
  ...cadillacTowerMastery,
  ...prenatalPostnatal,
  ...boneSafeNeutral,
  ...jointGentleCare,
  ...sportGolfRunner,
  ...classicalReformerOrder,
  ...smallClassicalPedopull,
  ...highElectricArmChair,
  ...suspensionKonnectorMotr,
  ...slowMicroCarriageBurn,
  ...spiralWaveFascia,
  ...stottBasiPrecision,
  ...wundaLadderCadillacVault,
  ...wallHomePropSculpt,
  ...barreAthleticCircuit,
  ...seniorDeskDailyReset,
};

function sameList(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function matchesSource(item: PilatesExercise, source: PilatesExercise) {
  if (item.isCustom) return false;
  if (item === source) return true;
  return (
    item.nameKo === source.nameKo &&
    item.nameEn === source.nameEn &&
    item.apparatus === source.apparatus &&
    item.bodyPosition === source.bodyPosition &&
    item.movementFamily === source.movementFamily &&
    item.blockCategory === source.blockCategory &&
    item.level === source.level &&
    item.springs === source.springs &&
    item.box === source.box &&
    item.footbar === source.footbar &&
    item.headrest === source.headrest &&
    item.isUnilateral === source.isUnilateral &&
    item.breathPattern === source.breathPattern &&
    item.precautions === source.precautions &&
    item.tempo === source.tempo &&
    sameList(
      item.requiredEquipment ?? [item.apparatus],
      source.requiredEquipment ?? [source.apparatus],
    ) &&
    sameList(item.props, source.props) &&
    sameList(item.cues, source.cues) &&
    sameList(item.targetMuscles, source.targetMuscles) &&
    sameList(item.spinalPlanes, source.spinalPlanes) &&
    item.layers.easy === source.layers.easy &&
    item.layers.standard === source.layers.standard &&
    item.layers.hard === source.layers.hard
  );
}

export function specialtyGuide(exercise: PilatesExercise): ExercisePracticeGuide | undefined {
  const source = SPECIALTY_PILATES_BY_ID.get(exercise.id);
  if (!source || !matchesSource(exercise, source)) return;
  const id = source.id.split('--')[0];
  const note = notes[id];
  if (!note) return;
  const [mode, focus, benefit, setup, action, check, breath] = note;
  const base = { focus, benefit, steps: [setup, action, check], breath };
  if (source.variationKind === 'archetype') return base;
  if (observationIds.has(source.id)) {
    const topic = source.variationKind === 'regression-supported' ? '시작 자세를 먼저 살펴요.'
      : source.variationKind === 'prop-mini-ball' ? '미니볼 없이 몸을 받치는 곳을 봐요.'
        : source.variationKind === 'tempo-pulse' ? '움직임이 짧게 바뀌는 구간을 눈으로 따라가요.'
          : '방향이 바뀌는 순간을 자세히 봐요.';
    return { ...base, steps: [setup, topic, action, check] };
  }

  // The catalog generates timing variants even for jumps and continuous
  // movement. Keep the original cycle intact and defer the point of support.
  const steady = mode === 'move';
  const jump = mode === 'jump';
  const separate = (instruction: string): ExercisePracticeGuide => ({
    ...base,
    steps: [setup, action, check, instruction],
  });
  switch (source.variationKind) {
    case 'regression-supported': {
      const prep = steady
        ? '평소 움직이는 폭의 60~70%에서 시작해요. 3초씩 6~8회가 편한지 먼저 살펴요.'
        : jump
          ? '강사와 발이 닿을 자리를 맞춰요. 먼저 발을 보드에 대고 착지할 때처럼 무릎을 조금 굽혀 봐요.'
          : mode === 'guided'
            ? '강사와 시작 자세부터 확인해요. 편하게 호흡할 수 있는 범위만 작게 연습해요.'
            : '먼저 평소의 60~70%만 움직여요. 횟수를 채우기보다 첫 동작의 흐름을 익혀요.';
      return { ...base, steps: [setup, prep, action, check] };
    }
    case 'isometric-hold': {
      if (!steady)
        return separate(
          jump
            ? '공중에서는 멈추지 않아요. 2초 머물고 4초에 걸쳐 돌아올 구간은 발이 닿은 상태에서 강사와 정해요.'
            : '따로 연습할 때는 강사와 멈출 자리를 정해요. 그곳에서 2초 머물고 4초에 걸쳐 돌아와요.',
        );
      return {
        ...base,
        steps: [setup, action, '숨을 이어 가며 2초 머물러요. 돌아오는 데는 4초를 써요.', check],
      };
    }
    case 'prop-mini-ball':
      return {
        ...base,
        steps: [
          jump
            ? '미니볼을 가볍게 감쌀 위치는 강사와 준비 자세에서 확인해요. 발이 보드에서 떨어지기 전에 공을 내려놔요.'
            : '미니볼은 강사와 위치를 맞춰 가볍게 감싸요. 몸을 받치거나 기구를 잡는 데 방해가 되면 공을 내려놔요.',
          setup,
          action,
          check,
        ],
      };
    case 'tempo-pulse':
      return steady
        ? {
            ...base,
            steps: [
              setup,
              action,
              '동작 끝에서 약 2cm 안으로 세 번만 작게 움직여요. 몸을 튕기지 않아요.',
              check,
            ],
            breath: '작게 움직일 때마다 숨을 짧게 내쉬어요. 중간에 숨을 참지 않아요.',
          }
        : separate(
            jump
              ? '뛰거나 착지하는 동안에는 잘게 움직이지 않아요. 세 번 작게 움직일 자리는 강사와 따로 정해요.'
              : '기본 동작과 따로 연습해요. 반동 없이 작게 세 번 움직일 수 있는 구간을 강사와 먼저 정해요.',
          );
    default:
      return;
  }
}
