import { describe, expect, it } from 'vitest';
import {
  ALL_INTERNALIZED_BY_ID as catalog,
  CATALOG_SEEDS,
} from './completePilatesSpecialtyRepertoire';
import { practiceNotesByExerciseId as notes } from './exercisePracticeNotes';
import { getExercisePracticeGuide } from '../utils/exercisePracticeGuide';
import { demonstrationFor, basicDemonstrationIds } from '../features/exerciseTheory/demonstration';
import { lessonFor } from '../features/exerciseTheory/theory';
import { reviewedStudioLanguage } from './reviewedStudioLanguage';

const name = 'ex-bridging-02';
const parakeet = 'world-cadillac-pushthrough-parakeet';
const tower = 'crawled-cadillac-tower-prep';
const single = 'world-cadillac-pushthrough-single-leg-tower';
const seated = 'crawled-cadillac-rolling-stomach-massage';
const family = (id: string) => [...catalog.values()].filter((row) => row.id.split('--')[0] === id);
const practice = (id: string) => getExercisePracticeGuide(demonstrationFor(catalog.get(id)!));

describe('캐딜락 바의 연결 위치와 지지 방법', () => {
  it('양발 타워 브리지와 상단 스프링 패러킷은 다른 동작으로 설명한다', () => {
    expect(family(name)).toHaveLength(4);
    expect(family(parakeet)).toHaveLength(4);
    for (const entry of [...family(name), ...family(parakeet)]) {
      const bridge = entry.id.split('--')[0] === name;
      const side = bridge ? '하단' : '상단';
      expect(entry.nameKo, entry.id).toContain(bridge ? '양발 타워 브리지' : '푸시스루 바 패러킷');
      expect(entry.nameKo, entry.id).not.toContain(bridge ? '패러킷' : '타워 브리지');
      expect(entry.cues[0], entry.id).toContain(side);
      expect(practice(entry.id).steps[0], entry.id).toContain(side);
      const lesson = lessonFor(entry)!;
      expect(lesson.phases[0], entry.id).toContain(side);
      expect(lesson.phases[0], entry.id).toContain('안전장치');
      expect(
        lesson.sources.some((x) => x.url.includes(bridge ? 'cadillac-safety-chain' : '#page=19')),
        entry.id,
      ).toBe(true);
      expect(entry.nameEn, entry.id).toBe(CATALOG_SEEDS.get(entry.id)?.nameEn);
      expect(entry.springs, entry.id).toBe(CATALOG_SEEDS.get(entry.id)?.springs);
    }
    expect(notes.get(parakeet)?.movement).toContain('무릎');
    expect(notes.get(name)?.movement).not.toContain('무릎');
  });
  it('발을 기둥에 대는 롤다운과 양발·한 발로 푸시스루 바를 받치는 순서를 구분한다', () => {
    const current = [name, parakeet, tower, single, seated].map((id) => notes.get(id)!);
    expect(new Set(current.map((x) => x.setup)).size).toBe(5);
    expect(new Set(current.map((x) => x.movement)).size).toBe(5);
    expect(notes.get(seated)?.setup).toMatch(/두 발을 기둥.*롤다운 바/);
    expect(practice(seated).steps[1]).toContain('두 손');
    expect(practice(seated).steps.join(' ')).not.toMatch(/발로 바|골반을 들/);
    expect(notes.get(tower)?.setup).toContain('두 발 앞쪽');
    expect(notes.get(single)?.check).toContain('강사 시범만');
    expect(notes.get(single)?.movement).toContain('반대쪽 다리');
  });
  it('기본 시범으로 제한한 경우는 도구 사용이나 반동을 추가로 지시하지 않는다', () => {
    const bars = [...catalog.values()].filter(
      (x) =>
        x.id.startsWith('world-cadillac-') &&
        /-(?:pushthrough-(?:seated-forward|cat-stretch|mermaid|standing-squat|supine-footwork|parakeet|press-up|swan-dive)|cadillac-reverse-pushthrough|fusion-mobility-cadillac-spinal-wave)(?:--|$)/.test(
          x.id,
        ),
    );
    expect(bars).toHaveLength(28);
    for (const entry of bars) {
      const side = entry.springs.startsWith('상단') ? '상단' : '하단';
      expect(entry.cues[0], entry.id).toContain(side);
      expect(entry.cues[0], entry.id).toContain('안전장치');
      expect(entry.precautions.includes('기본 동작만'), entry.id).toBe(
        basicDemonstrationIds.has(entry.id),
      );
      if (basicDemonstrationIds.has(entry.id))
        expect(entry.cues, entry.id).toEqual(demonstrationFor(entry).cues);
    }
    expect(
      catalog.get('world-cadillac-pushthrough-seated-forward--var-miniball')?.cues[0],
    ).toContain('무릎 사이');
    expect(
      catalog.get('world-cadillac-pushthrough-standing-squat--var-loopband')?.cues[0],
    ).toContain('무릎 위');
    expect(catalog.get('world-cadillac-cadillac-reverse-pushthrough')?.cues[0]).toContain(
      '바를 등지고',
    );
  });
  it('수정한 안내와 이전 제목, 직접 지정한 기구 설정을 유지한다', () => {
    const seed = CATALOG_SEEDS.get(parakeet)!;
    const revised = {
      ...seed,
      cues: [seed.cues[0], '지난 수업에서 확인한 범위까지만 해요.', seed.cues[2]],
      precautions: '손의 위치부터 같이 확인해요.',
    };
    const reviewed = reviewedStudioLanguage(revised);
    expect(reviewed.cues[0]).toBe(catalog.get(parakeet)?.cues[0]);
    expect(reviewed.cues[1]).toBe(revised.cues[1]);
    expect(reviewed.precautions).toBe(revised.precautions);
    const spring = { ...seed, springs: '직접 확인' };
    expect(reviewedStudioLanguage(spring).springs).toBe(spring.springs);
    expect(reviewedStudioLanguage(spring).nameKo).toBe(seed.nameKo);
    const saved = {
      ...catalog.get(name)!,
      nameKo: '캐딜락 패러킷 · 양발로 바를 짚고 골반 들기',
      cues: ['첫 시간에 확인한 지점까지만 보기'],
    };
    expect(reviewedStudioLanguage(saved).nameKo).toBe(saved.nameKo);
    expect(getExercisePracticeGuide(saved).steps).toEqual(saved.cues);
    expect(lessonFor(saved)).toBeUndefined();
  });
});
