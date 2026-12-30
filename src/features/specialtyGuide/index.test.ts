import { describe, expect, it } from 'vitest';
import {
  ALL_INTERNALIZED_PILATES_EXERCISES,
  SPECIALTY_PILATES_BY_ID,
  SPECIALTY_PILATES_EXERCISES,
} from '../../data/completePilatesSpecialtyRepertoire';
import type { PilatesExercise } from '../../types/pilates';
import { specialtyGuide } from './index';
import type { RegisteredNotes } from './types';

const course = SPECIALTY_PILATES_EXERCISES;
const bases = course.filter((exercise) => exercise.variationKind === 'archetype');
const circle = 'specialty-mat-classical-one-leg-circle-control';
const sideLift = 'specialty-mat-bonesafe-mat-side-lying-band-abduction';

function guide(id: string) {
  const source = SPECIALTY_PILATES_BY_ID.get(id);
  if (!source) throw new Error(id);
  const result = specialtyGuide(source);
  if (!result) throw new Error(id);
  return result;
}

describe('전문 동작 지도 문구', () => {
  it('20개 과정의 원형 325개에만 각각 하나의 메모를 둔다', () => {
    const files = import.meta.glob<RegisteredNotes>('./notes/*.ts', {
      eager: true,
      import: 'default',
    });
    expect(Object.keys(files)).toHaveLength(20);
    const registered = Object.entries(files).flatMap(([path, notes]) =>
      Object.keys(notes).map((id) => {
        expect(path, id).toBe(
          './notes/' + SPECIALTY_PILATES_BY_ID.get(id)?.specialtyDomain + '.ts',
        );
        return id;
      }),
    );
    expect(bases).toHaveLength(325);
    expect(registered.sort()).toEqual(bases.map((ex) => ex.id).sort());
    const authored = bases.map((ex) => guide(ex.id));
    expect(new Set(authored.map((item) => item.benefit)).size).toBe(325);
    for (const index of [0, 1, 2]) {
      expect(new Set(authored.map((item) => item.steps[index])).size).toBe(325);
    }
  });

  it('3,008개 중 해당 1,256개만 연결하고 클론도 동일하게 안내한다', () => {
    const all = ALL_INTERNALIZED_PILATES_EXERCISES;
    expect(all).toHaveLength(3008);
    expect(course).toHaveLength(1256);
    expect(
      all
        .filter(specialtyGuide)
        .map((x) => x.id)
        .sort(),
    ).toEqual(course.map((x) => x.id).sort());
    const grouped: Record<string, number> = {};
    for (const ex of course) {
      const copy = structuredClone(ex);
      const before = JSON.stringify(copy);
      const result = guide(ex.id);
      expect(specialtyGuide(copy), ex.id).toEqual(result);
      expect(JSON.stringify(copy), ex.id).toEqual(before);
      grouped[ex.variationKind] = (grouped[ex.variationKind] ?? 0) + 1;
      expect(result.steps, ex.id).toHaveLength(ex.tier === 'atomic' ? 3 : 4);
      expect(result.focus, ex.id).toMatch(/^[가-힣 ·]+$/);
      for (const line of [result.benefit, ...result.steps, result.breath]) {
        expect(line, ex.id).toMatch(/^.{8,75}요\.$/);
        expect(line, ex.id).not.toMatch(
          /치료|진단|처방|교정|완치|배가? 더|1mm|칼로리|다이어트|수업 메모|무조건|예방|타오르|불태|근막|절대|\d+점|닻을|지퍼|날개짓|진행합니다|[→!]/,
        );
      }
    }
    expect(grouped).toEqual({
      archetype: 325,
      'regression-supported': 325,
      'isometric-hold': 325,
      'prop-mini-ball': 85,
      'tempo-pulse': 196,
    });
  });

  it('그림의 부모나 비슷한 이름으로 동작을 추측하지 않는다', () => {
    const source = SPECIALTY_PILATES_BY_ID.get(circle)!;
    const changes: Partial<PilatesExercise>[] = [
      { id: source.parentArchetypeId },
      { id: circle + '--unknown' },
      { isCustom: true },
      { nameKo: '내 동작' },
      { nameEn: 'Custom' },
      { apparatus: 'chair' },
      { requiredEquipment: [] },
      { movementFamily: '변경' },
      { blockCategory: 'cooldown' },
      { level: '2.0' },
      { spinalPlanes: ['extension'] },
      { bodyPosition: 'kneeling' },
      { targetMuscles: [] },
      { props: ['theraband'] },
      { cues: ['새 안내'] },
      { precautions: '변경' },
      { layers: { ...source.layers, standard: '내 안내' } },
      { springs: '새 스프링' },
      { box: 'long-box' },
      { headrest: 'up' },
      { footbar: 'high' },
      { breathPattern: '변경' },
      { isUnilateral: !source.isUnilateral },
      { tempo: 'athletic-burn' },
    ];
    for (const change of changes)
      expect(specialtyGuide({ ...source, ...change }), JSON.stringify(change)).toBeUndefined();
    const variation = SPECIALTY_PILATES_BY_ID.get(sideLift + '--micro-pulse')!;
    expect(specialtyGuide({ ...variation, cues: ['수업 준비'] })).toBeUndefined();
  });

  it('방향과 호흡은 동작마다 따로 안내한다', () => {
    const oneLeg = guide(circle);
    expect(oneLeg.steps.join(' ')).toMatch(/다섯 번.+방향을 바꿔 다섯 번.+골반/);
    expect(oneLeg.breath).toContain('안쪽 반원');
    expect(guide('specialty-mat-home-mat-standing-pilates-hundred-balance-pump').breath).toContain(
      '다섯 박자',
    );
    expect(guide('specialty-mat-desk-reset-closing-shoulder-drop-calm-exhale').breath).toMatch(
      /3초.+5~6초/,
    );
    expect(
      guide('specialty-reformer-classical-reformer-semi-circle-wave-articulation').breath,
    ).toContain('다리를 펴며 들이쉬고');
    expect(
      guide('specialty-reformer-classical-reformer-semi-circle-arch-articulation').breath,
    ).toContain('골반을 들며 들이쉬고');
  });

  it('추가 박자를 적용할 수 있는 구간과 기본 동작의 리듬을 구분한다', () => {
    expect(guide(sideLift + '--gentle-prep').steps[1]).toMatch(/60~70%.+3초.+6~8회/);
    expect(guide(sideLift + '--eccentric-hold').steps[2]).toMatch(/2초.+4초/);
    expect(guide(sideLift + '--micro-pulse').steps[2]).toMatch(/2cm.+세 번/);
    expect(guide(sideLift + '--micro-pulse').breath).toContain('짧게');
    expect(guide(circle + '--miniball-align').steps[0]).toContain('미니볼');
    expect(guide(circle + '--eccentric-hold').steps.slice(0, 3)).toEqual(guide(circle).steps);
    expect(guide(circle + '--eccentric-hold').steps[3]).toContain('따로');
    for (const ex of course.filter((x) => x.specialtyDomain === 'prenatal-postnatal')) {
      expect(guide(ex.id).steps.join(' '), ex.id).not.toMatch(/2cm|6~8회|반드시|추천|임신|임산부/);
    }
  });

  it('점프에 공중 멈춤·펄스를 넣지 않고 비도약 점프보드 연습도 구분한다', () => {
    const feetStayOnBoard = new Set([
      'specialty-reformer-jumpboard-bridge-against-board-articulation',
      'specialty-reformer-jumpboard-calf-achilles-cooldown-prance',
    ]);
    const airborne = bases.filter(
      (ex) => ex.id.includes('jumpboard-') && !feetStayOnBoard.has(ex.id),
    );
    for (const id of feetStayOnBoard) {
      expect(guide(id + '--eccentric-hold').steps.join(' ')).not.toMatch(/공중|착지/);
    }
    expect(airborne).toHaveLength(11);
    for (const ex of airborne) {
      expect(guide(ex.id + '--eccentric-hold').steps[3]).toContain('공중에서는 멈추지 않아요');
      if (SPECIALTY_PILATES_BY_ID.has(ex.id + '--micro-pulse')) {
        expect(guide(ex.id + '--micro-pulse').steps[3]).toContain('착지하는 동안에는');
      }
    }
    expect(
      guide('specialty-reformer-jumpboard-parallel-soft-landing-control--miniball-align').steps[0],
    ).toContain('공을 내려놔요');
  });

  it('아래쪽 바에 필요한 안전 스트랩과 골반을 드는 리포머 동작의 머리 받침 확인을 보존한다', () => {
    for (const id of [
      'specialty-cadillac-cadillac-bottom-spring-seated-pushthrough',
      'specialty-cadillac-cadillac-tower-prep-hip-decompression',
      'specialty-cadillac-cadillac-side-lying-bottom-bar-adductor-press',
      // The Guillotine's vertical bar is not a bottom-loaded push-through bar.
      'specialty-cadillac-classical-cadillac-pushthrough-monkey-and-tower',
    ]) {
      for (const item of course.filter((x) => x.id.split('--')[0] === id)) {
        expect(guide(item.id).steps.join(' '), item.id).toContain('안전 스트랩');
      }
    }
    for (const item of course.filter((x) => x.id.startsWith('specialty-cadillac-guillotine-tower-'))) {
      const note = guide(item.id).steps.join(' ');
      expect(note, item.id).toMatch(/시범/);
      expect(note, item.id).not.toMatch(/안전 스트랩|위쪽 스프링|아래쪽 스프링/);
      if (item.id.includes('vertical-leg-press')) expect(note).toContain('두 기둥');
    }
    for (const id of [
      'specialty-reformer-classical-reformer-overhead-jackknife-lift',
      'specialty-reformer-classical-reformer-long-spine-massage-straps',
      'specialty-reformer-classical-reformer-semi-circle-wave-articulation',
      'specialty-reformer-classical-reformer-semi-circle-arch-articulation',
      'specialty-reformer-classical-reformer-running-and-pelvic-lift-closing',
    ]) {
      expect(guide(id).steps.join(' '), id).toContain('평평');
    }
  });
});
