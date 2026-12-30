import { describe, expect, it } from 'vitest';
import { STUDIO_BENCHMARKS } from './index';

describe('스튜디오 비교 자료', () => {
  it('앱이나 도구 하나를 한 분야에만 싣는다', () => {
    const categories = Object.fromEntries(
      ['lesson', 'movement', 'capture', 'operations', 'practice'].map((category) => [
        category,
        STUDIO_BENCHMARKS.filter((row) => row.category === category).length,
      ]),
    );
    expect(categories).toEqual({
      lesson: 14,
      movement: 14,
      capture: 18,
      operations: 12,
      practice: 15,
    });
    expect(STUDIO_BENCHMARKS).toHaveLength(73);
    for (const key of ['id', 'name', 'url'] as const) {
      expect(new Set(STUDIO_BENCHMARKS.map((row) => row[key])).size).toBe(STUDIO_BENCHMARKS.length);
    }
  });

  it('검색 결과 주소 대신 공식 소개, 제작사 등록 정보, 연구팀 출처를 연결한다', () => {
    for (const row of STUDIO_BENCHMARKS) {
      const url = new URL(row.url);
      expect(row.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(row.checkedOn).toBe('2026-12-30');
      expect(url.protocol).toBe('https:');
      expect(url.href).not.toMatch(/\/search\?|youtube\.com|reddit\.com|utm_|appyonder|blogspot/);
      if (url.hostname === 'apps.apple.com') expect(url.pathname).toMatch(/\/id\d+$/);
      if (url.hostname === 'play.google.com') expect(url.searchParams.get('id')).toBeTruthy();
      if (url.hostname === 'github.com') expect(url.pathname).toMatch(/^\/[^/]+\/[^/]+$/);
    }
  });

  it('확인한 기능과 강사가 검토할 점을 구분하고 가격과 성능 우위를 주장하지 않는다', () => {
    for (const row of STUDIO_BENCHMARKS) {
      expect(row.features.length).toBeGreaterThanOrEqual(2);
      expect(row.features.length).toBeLessThanOrEqual(4);
      expect(new Set(row.features).size).toBe(row.features.length);
      expect(row.takeaway).toMatch(/(?:세요\.|요\?)$/);
      expect(row.focus.length).toBeLessThanOrEqual(30);
      expect(row.takeaway.length).toBeLessThanOrEqual(50);
      for (const field of [row.focus, ...row.features, row.takeaway]) {
        expect(field.trim()).not.toBe('');
        expect(field).not.toMatch(
          /\$|₩|무료|유료|월정액|최고|최초|정확도|성능 검증|검증 완료|진단|치료/,
        );
      }
    }
  });

  it('동작 관찰 도구와 연구 도구, 확인 보류 항목을 구별한다', () => {
    const byId = new Map(STUDIO_BENCHMARKS.map((item) => [item.id, item]));
    expect(byId.get('kinovea')?.category).toBe('movement');
    expect(byId.get('mediapipe')?.features).toContain('전신 33개 지점');
    expect(byId.get('movenet')?.features).toContain('신체 17개 지점');
    expect(byId.get('opencap')?.features).toContain('스마트폰 두 대 이상');
    expect(byId.get('opencap')?.url).toContain('journals.plos.org');
    expect(byId.get('steezy')?.features).toContain('웹캠 나란히 보기');
    for (const id of ['coachs-eye', 'ubersense', 'pilates-metrics'])
      expect(byId.has(id)).toBe(false);
  });
});
