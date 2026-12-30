import { describe, expect, it } from 'vitest';
import type { PilatesExercise } from '../types/pilates';
import {
  ALL_INTERNALIZED_BY_ID,
  CATALOG_SEEDS,
  inferMovementCareTags,
} from './completePilatesSpecialtyRepertoire';
import { getExerciseEquipment } from './equipmentCatalog';
import { basicDemonstrationIds } from '../features/exerciseTheory/basicDemonstrations';
import { observationIds } from '../features/exerciseTheory/observation';
import { matchesRegisteredInstructions } from '../features/exerciseTheory/demonstration';
import { studioSetupKind } from '../features/exerciseTheory/equipment';
import { GLOBAL_CRAWLED_REPERTOIRE_EXERCISES } from './globalCrawledRepertoirePack';
import { INITIAL_EXERCISES, INITIAL_MOVEMENT_SEEDS } from './pilatesCatalog';
import { newCatalogEntry, reviewedStudioLanguage } from './reviewedStudioLanguage';
import type { WorldPilatesExercise } from './worldPilatesRepertoire1000';

const source = [...ALL_INTERNALIZED_BY_ID.values()];
const rows = source.map(reviewedStudioLanguage);
const local = [...INITIAL_EXERCISES, ...GLOBAL_CRAWLED_REPERTOIRE_EXERCISES];
const find = (id: string) => rows.find((item) => item.id === id)!;
const family = (prefix: string) => rows.filter((item) => item.id.startsWith(prefix));

function lessonText(item: PilatesExercise) {
  return [
    item.nameKo,
    item.breathPattern,
    ...item.cues,
    item.precautions,
    ...Object.values(item.layers),
  ].join(' ');
}

function allText(item: WorldPilatesExercise) {
  const a = item.anatomyInsight;
  return [
    lessonText(item),
    ...a.benefitsKo,
    a.springMechanicsKo,
    ...a.commonFaultsKo.flatMap(({ fault, fixCue }) => [fault, fixCue]),
  ].join(' ');
}

const claims =
  /폭격|매운맛|슬리밍|아키타입|불태|거북목|교정|치료|처방|골다공|디스크|초보자도 안전|안전하게|부담 없이|통증 없이|감압|견인|회원님|전 구간 일정한|극대|보장|완벽|무중력|진단|힙업|정점 홀드|\d+%|재활|회전근개 손상 시|증후군|열일한|순수한|[12][BRY]\b/;

describe('수업 자료를 등록할 때 안내 문장만 검토한다', () => {
  it('초기 등록 동작과 전체 동작의 ID·출처·기구·분류를 바꾸지 않고 이름을 구분한다', () => {
    expect(source).toHaveLength(3008);
    expect(local).toHaveLength(218);
    const names = new Set<string>();
    for (const [index, original] of source.entries()) {
      const result = rows[index];
      const { nameKo, precautions, cues, layers, breathPattern, anatomyInsight, ...unchanged } =
        result;
      expect(
        { ...original, nameKo, precautions, cues, layers, breathPattern, anatomyInsight },
        result.id,
      ).toEqual(result);
      expect(unchanged.id).toBe(original.id);
      expect(unchanged.props).toBe(original.props);
      expect(unchanged.youtube).toBe(original.youtube);
      expect(anatomyInsight.agonistsKo).toBe(original.anatomyInsight.agonistsKo);
      expect(anatomyInsight.stabilizersKo).toBe(original.anatomyInsight.stabilizersKo);
      expect(anatomyInsight.anatomyVisualZone).toBe(original.anatomyInsight.anatomyVisualZone);
      expect(cues, result.id).toHaveLength(3);
      expect(new Set(cues).size, result.id).toBe(3);
      expect(anatomyInsight.commonFaultsKo, result.id).toHaveLength(2);
      expect(anatomyInsight.benefitsKo.length, result.id).toBeGreaterThanOrEqual(2);
      expect(anatomyInsight.benefitsKo.length, result.id).toBeLessThanOrEqual(3);
      expect(allText(result), result.id).not.toMatch(claims);
      expect(allText(result), result.id).not.toContain('undefined');
      expect(reviewedStudioLanguage(result), result.id).toEqual(result);
      names.add(nameKo.normalize('NFKC').trim().toLowerCase());
    }
    expect(names.size).toBe(rows.length);
    for (const legacy of local) {
      const result = reviewedStudioLanguage(legacy);
      expect(result.nameKo, legacy.id).toBe(find(legacy.id).nameKo);
      expect(lessonText(result), legacy.id).not.toMatch(claims);
      expect(result.cues.length).toBe(legacy.cues.length);
      expect(result.youtube).toBe(legacy.youtube);
    }
  });

  it('원문과 일치하는 줄만 바꾸며 원본, 강사 메모, 사용자 동작과 영상을 보존한다', () => {
    const sample = find('ex-kr-reformer-02');
    const title = '[국내 매운맛] 지영쌤 리포머 런지 & 아라베스크 힙 폭격 시퀀스';
    const caution = '균형 감각이 약한 회원님은 풋바에서 손을 떼지 않고 진행하도록 안내합니다.';
    const customNote = '화요일 수업 · 안쪽 세 번째 자리. ' + caution;
    const initial = {
      ...sample,
      nameKo: title,
      cues: [customNote, '내가 정한 범위', '다음 주 점검'],
      precautions: caution,
      layers: { easy: '지난주와 같은 높이', standard: '발뒤꿈치 확인', hard: customNote },
      breathPattern: '내 호흡에 맞춰 한 번 더',
      customField: { keep: true },
    };
    const before = structuredClone(initial);
    const output = reviewedStudioLanguage(initial);
    expect(initial).toEqual(before);
    expect(output.nameKo).toBe('리포머 런지와 아라베스크');
    expect(output.precautions).toContain('두 손');
    expect(output.cues).toEqual(initial.cues);
    expect(output.breathPattern).toBe(initial.breathPattern);
    expect(output.layers).toEqual(initial.layers);
    expect(output.customField).toBe(initial.customField);
    expect(output.youtube).toBe(initial.youtube);
    expect(reviewedStudioLanguage({ ...initial, precautions: customNote }).precautions).toBe(
      customNote,
    );
    for (const patch of [
      { id: 'custom-reformer' },
      { id: initial.id + '--var-new' },
      { id: initial.id + '--var-pulse--copied' },
      { nameKo: '강사가 기록한 런지' },
      { createdAt: '2026-12-12' },
      { isCustom: true },
      { id: 'constructor' },
      { id: '__proto__' },
    ]) {
      const custom = { ...initial, ...patch };
      expect(reviewedStudioLanguage(custom)).toBe(custom);
    }
    expect(family('ex-kr-reformer-02').length).toBeGreaterThan(1);
    for (const e of family('ex-kr-reformer-02'))
      expect(e.nameKo).toMatch(/^리포머 런지와 아라베스크/);
  });

  it('양발 고리와 매트를 쓰는 하프 행잉은 강사 시범만 안내하며 풀업·회전·반동을 시키지 않는다', () => {
    const id = 'crawled-cadillac-hanging-pullups';
    const examples = family(id);
    expect(examples).toHaveLength(4);
    for (const e of examples) {
      expect(e.nameKo).toMatch(/^캐딜락 하프 행잉/);
      expect(e.precautions).toContain('강사 시범');
      expect(e.precautions).toContain('직접 매달리');
      for (const point of ['윗등', '두 발목', '고리', '매트', '두 팔', '몸 옆', '골반'])
        expect(e.cues.join(' '), e.id).toContain(point);
      expect(lessonText(e)).not.toMatch(
        /당겨|펄스|준비 자세|풀업|회전|상단 바|가슴을 들|Active Hang|홀드/,
      );
      expect(e.anatomyInsight.springMechanicsKo).not.toMatch(/스프링|탄성/);
    }
    const imported = local.find((e) => e.id === id)!;
    expect(reviewedStudioLanguage(imported).nameKo).toBe('캐딜락 하프 행잉');
    const custom = {
      ...imported,
      nameKo: '캐딜락 하프 & 풀 행잉',
      createdAt: '2026-11-13T00:00:00.000Z',
      isCustom: true,
    };
    expect(reviewedStudioLanguage(custom)).toBe(custom);
  });

  it('전용 장치에서 직접 하는 동작과 리포머·매트로 응용한 동작을 변형에서도 구분한다', () => {
    const cases = [
      ['specialty-cadillac-bodhi-', 7, '보디 서스펜션', '독립된 두 줄'],
      ['specialty-reformer-konnector-', 4, '코넥터', '단일 로프'],
      ['specialty-reformer-corealign-', 4, '코어얼라인 응용', '움직이는 판 하나'],
      ['specialty-mat-motr-', 3, 'MOTR 응용', '밴드'],
    ] as const;
    for (const [prefix, baseCount, title, explanation] of cases) {
      const series = family(prefix);
      expect(series.filter((x) => x.tier === 'atomic')).toHaveLength(baseCount);
      expect(series.length).toBeGreaterThan(baseCount);
      for (const e of series) {
        expect(e.nameKo, e.id).toContain(title);
        expect(e.anatomyInsight.springMechanicsKo, e.id).toContain(explanation);
        expect(allText(e), e.id).not.toMatch(
          /캐딜락 상단|롤백 바|캐딜락 수직 기둥|퍼지 루프|전 구간 일정/,
        );
      }
    }
  });

  it('같은 검색 분류 안에서도 슬라이드 바와 타워 몽키, 목 전용 기구가 섞이지 않는다', () => {
    const press = family('specialty-cadillac-guillotine-tower-supine-vertical-leg-press');
    const monkey = family('specialty-cadillac-guillotine-tower-monkey-articulation-stretch');
    const neck = family('specialty-cadillac-neck-stretcher-');
    for (const set of [press, monkey, neck]) expect(set.length).toBeGreaterThan(1);
    for (const e of press) {
      expect(e.anatomyInsight.springMechanicsKo).toContain('기요틴');
      expect(e.precautions).toContain('안전 스트랩');
    }
    for (const e of monkey) {
      expect(e.nameKo).toContain('타워 몽키');
      expect(e.precautions).toContain('강사 시범');
      expect(allText(e)).not.toMatch(/기요틴|슬라이드 바/);
    }
    for (const e of neck) {
      expect(e.precautions).toContain('강사 시범');
      expect(allText(e)).not.toMatch(/뒤통수로 밴드|목을.*젖혀|밴드를 감싸/);
    }
  });
});

describe('등록용 안내와 수업에 남겨 둔 메모', () => {
  const plan = source.filter((r) => /^(original|expanded)-/.test(r.id));
  const plain = (id: string) => CATALOG_SEEDS.get(id)!;
  it('중복을 걸러 낸 원형과 변형을 모두 쓰고 영상과 기구 설정은 그대로 둔다', () => {
    expect([...ALL_INTERNALIZED_BY_ID.keys()]).toEqual([...CATALOG_SEEDS.keys()]);
    expect(source.filter((r) => r.tier === 'atomic')).toHaveLength(849);
    expect(source.filter((r) => r.tier === 'variation')).toHaveLength(2159);
    for (const row of source) {
      const raw = plain(row.id);
      const base = ALL_INTERNALIZED_BY_ID.get(row.id.split('--')[0])!;
      expect(row.nameKo.replace('MOTR 응용', ''), row.id).not.toMatch(/[a-zA-Z&]/);
      expect(row.favoriteTag, row.id).toBe('none');
      expect(
        [
          row.nameEn,
          row.youtube,
          row.bodyPosition,
          row.apparatus,
          row.requiredEquipment,
          row.props,
        ],
        row.id,
      ).toEqual([
        raw.nameEn,
        raw.youtube,
        raw.bodyPosition,
        raw.apparatus,
        raw.requiredEquipment,
        raw.props,
      ]);
      expect(matchesRegisteredInstructions(row), row.id).toBe(true);
      expect(newCatalogEntry(row), row.id).toEqual(row);
      // Specialty parentArchetypeId can be a related exercise on another apparatus.
      expect(
        [
          row.apparatus,
          row.bodyPosition,
          studioSetupKind(row.id),
          getExerciseEquipment(row).requiredEquipment,
        ],
        row.id,
      ).toEqual([
        base.apparatus,
        base.bodyPosition,
        studioSetupKind(base.id),
        getExerciseEquipment(base).requiredEquipment,
      ]);
    }
  });
  it('기초 동작은 준비·움직임·마무리와 호흡을 구체적으로 적고 시범이 없는 변형은 기본 동작만 쓴다', () => {
    const ordinary = plan.filter((r) => r.tier === 'atomic');
    expect(ordinary).toHaveLength(120);
    expect(plan).toHaveLength(410);
    expect(new Set(ordinary.map((r) => r.breathPattern)).size).toBe(120);
    expect(find('original-reformer-supine-breath').nameKo).toBe('리포머에 누워 숨 쉬며 팔 들기');
    expect(find('original-chair-seated-breath').nameKo).toBe('체어에 앉아 호흡하기');
    expect(find('original-reformer-supine-breath--var-miniball').cues[0]).toContain('무릎 사이');
    expect(find('original-mat-side-leg-lift--var-miniball').cues[0]).toContain('발목 사이');
    expect(find('expanded-reformer-rowing-hug--var-circle').precautions).toContain(
      '스트랩을 내려놓고',
    );
    for (const row of plan) {
      expect(lessonText(row), row.id).not.toMatch(
        /강사 검토 전 계획 자료|높이와 횟수보다|움직임 중 편안한 호흡을|편안한 호흡을 이어가며 힘을 쓰는|돌아올 때도 숨을 참지 않고 천천히 이어 가요|강사와 지지를 늘리고|강사가 확인한 범위에서 복귀 속도나|스프링은 제조사 지침과/,
      );
      expect(row.layers.standard, row.id).toBe(row.cues[1]);
      expect(new Set(Object.values(row.layers)).size, row.id).toBe(3);
      const basic = basicDemonstrationIds.has(row.id);
      expect(row.precautions.startsWith('기본 동작만 연습해요.'), row.id).toBe(basic);
      if (basic) expect(row.cues, row.id).toEqual(find(row.id.split('--')[0]).cues);
    }
    for (const item of family('expanded-reformer-stomach-massage-hands-back')) {
      expect(item.cues[0]).toContain('어깨받침');
      expect(inferMovementCareTags(item)).not.toContain('wrist-friendly');
    }
  });
  it('원문 ID에 리포머가 들어가도 누워서 가슴을 드는 네 가지 수업은 매트 동작으로 안내한다', () => {
    const id = 'ex-global-reformer-02';
    const group = family(id);
    expect(group).toHaveLength(4);
    for (const row of group) {
      expect(row.apparatus).toBe('mat');
      expect(row.bodyPosition).toBe('supine');
      expect(getExerciseEquipment(row).requiredEquipment).toEqual(['mat']);
      expect(row.nameKo).toMatch(/^매트에 누워 가슴 들고 돌리기/);
      expect(lessonText(row)).not.toMatch(/캐리지|리포머|풋바|스트랩|코르셋/);
      expect(row.cues[0]).toContain('뒤통수');
      expect(row.cues[1]).toContain('등 위쪽');
      expect(row.cues[2]).toContain('등');
      expect(row.youtube.videoId).toBe('1WDNTwAUjIw');
      expect(inferMovementCareTags(row)).not.toContain('neck-friendly');
    }
    expect(find(id + '--var-circle').cues[0]).toContain('허벅지 안쪽에 링');
    expect(find(id + '--var-pulse').cues[1]).toContain('들었다 낮춰요');
    expect(find(id + '--var-hold').cues[1]).toContain('숨을 이어 가요');
    expect(plain(id).nameKo).not.toEqual(find(id).nameKo);
  });
  it('강사 이름·메모와 복사한 행은 보존하고 일치하는 원문만 제자리에서 바꾼다', () => {
    const id = 'original-reformer-supine-breath';
    const original = plain(id);
    const sample = INITIAL_MOVEMENT_SEEDS.find((row) => row.id === id)!;
    const rawCopy = JSON.stringify([original, sample]);
    expect(sample.nameKo).toContain('암 아크');
    const own = {
      ...original,
      cues: ['왼팔만 먼저 들어요.', original.cues[1], '시선은 그대로 둬요.'],
      breathPattern: '내쉬며 손등이 닿는지 보세요.',
      precautions: '첫 수업에서 정한 위치를 다시 확인해요.',
      layers: { ...original.layers, easy: '한 손으로 옆구리를 짚어요.' },
    };
    const result = newCatalogEntry(own);
    expect(result.cues).toEqual([own.cues[0], find(id).cues[1], own.cues[2]]);
    expect(result.breathPattern).toBe(own.breathPattern);
    expect(result.precautions).toBe(own.precautions);
    expect(result.layers.easy).toBe(own.layers.easy);
    for (const patch of [
      { id: id + '--var-not-registered' },
      { nameKo: '서진 강사의 호흡 수업' },
      { bodyPosition: 'prone' as const },
      { apparatus: 'mat' as const },
      { isCustom: true },
      { createdAt: '2026-12-30' },
    ]) {
      const edited = { ...original, ...patch };
      expect(newCatalogEntry(edited).nameKo).toBe(edited.nameKo);
    }
    const variant = plain(id + '--var-miniball');
    const movedText = variant.cues[2];
    const displaced = { ...variant, cues: [movedText, '오른쪽부터 연습했어요.', variant.cues[2]] };
    expect(newCatalogEntry(displaced).cues).toEqual([
      movedText,
      displaced.cues[1],
      find(variant.id).cues[2],
    ]);
    expect(JSON.stringify([original, sample])).toBe(rawCopy);
  });
});

describe('저장되어 있던 기초 수업과 영상의 등록 문구', () => {
  const previous = source.filter(
    (r) =>
      /^(ex|crawled)-/.test(r.id) &&
      !['ex-global-reformer-02', 'crawled-cadillac-hanging-pullups'].includes(r.id.split('--')[0]),
  );
  const observeOnly = new Set([
    'ex-kr-reformer-02',
    'crawled-reformer-short-spine-massage',
    'crawled-reformer-tendon-stretch',
    'crawled-reformer-snake-twist',
    'crawled-reformer-russian-splits',
  ]);
  it('호흡이나 복귀 문구를 반복하지 않고, 영상과 기본 목록에서 같은 지지점을 쓴다', () => {
    expect(previous.filter((r) => r.tier === 'atomic')).toHaveLength(96);
    expect(previous.filter((r) => r.tier === 'variation')).toHaveLength(223);
    for (const item of previous) {
      const id = item.id.split('--')[0];
      const basic = basicDemonstrationIds.has(item.id);
      const observe = observeOnly.has(id);
      expect(lessonText(item), item.id).not.toMatch(
        /[a-zA-Z%&]|리듬에 맞춰|높이와 횟수보다|기구가 멈춘 상태에서 강사와 몸을|다음 단계로 넘어가기 전에 강사와 지지와|돌아올 때도 숨을 참지 않고|시작하세요|강사 검토 전 계획/,
      );
      expect(new Set(Object.values(item.layers)).size, item.id).toBe(3);
      expect(item.breathPattern, item.id).not.toEqual(CATALOG_SEEDS.get(item.id)?.breathPattern);
      expect(item.precautions.includes('강사 시범만 관찰'), item.id).toBe(observe);
      expect(item.precautions.startsWith('기본 동작만 연습해요.'), item.id).toBe(basic && !observe);
      if (basic) expect(item.cues, item.id).toEqual(find(id).cues);
      if (item.tier === 'variation' || id.startsWith('crawled-') || observe)
        expect(item.layers.standard, item.id).toBe(item.cues[1]);
      if (item.tier === 'atomic') {
        const shorter = local.find((r) => r.id === item.id)!;
        expect(shorter.cues, item.id).toEqual(item.cues.slice(0, shorter.cues.length));
        expect(shorter.breathPattern, item.id).toBe(item.breathPattern);
        expect(shorter.precautions, item.id).toBe(item.precautions);
      }
    }
  });
  it('지지하는 발과 손이 달라지는 수업에서 지지 위치와 순서를 지킨다', () => {
    expect(find('ex-lower-04').cues[0]).toContain('위쪽 발에만');
    expect(find('ex-lower-04').cues[2]).toContain('허벅지 바깥');
    expect(find('ex-lower-02').cues[1]).toContain('한 발은 발판에, 한 발은 캐리지에');
    expect(find('ex-bridging-01').cues[2]).toContain('캐리지를 당긴 뒤 등부터');
    expect(find('ex-kr-reformer-01').cues[1]).toContain('캐리지가 멈추고 머리받침');
    expect(find('crawled-reformer-front-splits').cues[0]).toContain('앞발을 풋바');
    expect(find('crawled-reformer-russian-splits').cues[0]).toContain('뒷발을 풋바');
    expect(find('crawled-reformer-side-arm-rotation--var-circle').cues[0]).toContain(
      '스트랩을 내려놓고',
    );
    expect(find('crawled-barrel-arc-thoracic-opener--var-miniball').cues[0]).toContain('무릎 사이');
    for (const prefix of ['crawled-reformer-tendon-stretch', 'crawled-chair-pull-up-hamstring3']) {
      for (const r of family(prefix))
        expect(inferMovementCareTags(r), r.id).not.toContain('wrist-friendly');
    }
  });
  it('등록 원문과 다른 호흡, 주의, 단계, 영상과 임의로 붙인 순서는 새 문구로 덮지 않는다', () => {
    const seed = CATALOG_SEEDS.get('crawled-mat-double-leg-stretch')!;
    const edited = {
      ...seed,
      precautions: '왼쪽 어깨 먼저 확인해요.',
      breathPattern: '숨 두 번에 걸쳐 돌아와요.',
      cues: [seed.cues[0], '발바닥은 그대로 둬요.', '지난주 첫 동작까지만 해요.'],
      layers: { ...seed.layers, hard: '다음 시간에 다시 봐요.' },
    };
    const output = reviewedStudioLanguage(edited);
    expect(output.cues[0]).toBe(find(seed.id).cues[0]);
    expect(output.cues.slice(1)).toEqual(edited.cues.slice(1));
    expect(output.precautions).toBe(edited.precautions);
    expect(output.breathPattern).toBe(edited.breathPattern);
    expect(output.layers.hard).toBe(edited.layers.hard);
    const otherVideo = { ...seed, youtube: { ...seed.youtube, videoId: 'new-reference' } };
    expect(reviewedStudioLanguage(otherVideo).cues[0]).toBe(seed.cues[0]);
    const human = { ...seed, sourceOrigin: 'human-created' };
    expect(reviewedStudioLanguage(human)).toBe(human);
  });
});

describe('기구 시범과 강사 보조 준비 동작의 메모', () => {
  const world = rows.filter((r) => r.id.startsWith('world-'));
  const observed = world.filter((r) => observationIds.has(r.id));
  const assisted = world.filter(
    (r) =>
      r.tier === 'variation' &&
      observationIds.has(r.id.split('--')[0]) &&
      !observationIds.has(r.id),
  );
  it('시범 92개는 동작 이름과 멈춘 지점을 보여 주고, 횟수나 추가 도구를 지시하지 않는다', () => {
    expect(world).toHaveLength(1015);
    expect(observed.filter((r) => r.tier === 'atomic')).toHaveLength(31);
    expect(observed.filter((r) => r.tier === 'variation')).toHaveLength(61);
    expect(observed.filter((r) => basicDemonstrationIds.has(r.id))).toHaveLength(47);
    for (const entry of observed) {
      const { id, cues, layers, precautions } = entry;
      expect(precautions, id).toContain('강사 시범만');
      expect(cues[0], id).toContain('강사');
      expect(cues, id).toEqual([layers.easy, layers.standard, layers.hard]);
      expect(cues.join(' '), id).not.toMatch(
        /\d+회|\d+초|이어서|반복해요|연습해요|펄스|미니볼|밴드|써클링/,
      );
      if (basicDemonstrationIds.has(id)) expect(cues, id).toEqual(find(id.split('--')[0]).cues);
    }
    const circles = find('world-reformer-reformer-corkscrew');
    expect(circles.cues[1]).toContain('두 다리');
    expect(circles.cues[2]).toContain('두 발');
    expect(circles.cues.join(' ')).not.toContain('두 팔');
    const pause = find('world-chair-chair-crossover-step-up--var-hold');
    expect(pause.cues[1]).toContain('멈');
  });
  it('관찰만 하는 준비와 강사가 함께 받치는 준비를 구분한다', () => {
    expect(assisted).toHaveLength(18);
    for (const item of assisted) {
      expect(item.id).toMatch(/--var-prep$/);
      expect(item.precautions, item.id).toContain('강사와 준비 동작만');
      expect(item.cues, item.id).toEqual([
        item.layers.easy,
        item.layers.standard,
        item.layers.hard,
      ]);
      expect(item.cues, item.id).not.toEqual(find(item.id.split('--')[0]).cues);
      expect(item.breathPattern, item.id).not.toContain('시범');
    }
    expect(find('world-reformer-reformer-long-spine-massage--var-prep').cues[1]).toContain(
      '골반을 캐리지에 둔 채',
    );
    expect(find('world-chair-chair-prone-hamstring-curl--var-prep').precautions).toContain(
      '페달 없이',
    );
    const hanging = find('world-cadillac-cadillac-hanging-back-extension--var-prep');
    expect(hanging.cues[1]).toContain('고리를 쓰지 않고');
    expect(hanging.cues[0]).toContain('두 발로 서서');
    expect(hanging.breathPattern).toContain('두 발을 딛고');
    expect(find('world-reformer-longbox-swan-dive--var-prep').breathPattern).toContain(
      '두 손을 풋바에 둔 채',
    );
  });
  it('구 기요틴 ID의 타워 동작은 두 발로 푸시스루 바를 받치는 데까지만 설명한다', () => {
    const id = 'world-cadillac-cadillac-guillotine';
    expect(family(id)).toHaveLength(4);
    for (const row of family(id)) {
      expect(row.nameKo).not.toContain('기요틴');
      if (row.id.endsWith('--var-prep')) {
        expect(row.cues[1]).toContain('골반을 테이블에');
        expect(row.precautions).toContain('강사가 바를 함께 받치고');
      } else {
        expect(row.cues[0]).toContain('두 발 앞쪽');
        expect(row.nameKo).toContain('푸시스루 바');
        expect(row.cues.join(' ')).not.toMatch(/한 발|한쪽 발|미니볼/);
      }
    }
  });
  it('원본 호흡 자리를 현재 호흡으로 맞추되 개인 문구와 직접 만든 데이터는 그대로 둔다', () => {
    for (const row of world) {
      if (observationIds.has(row.id.split('--')[0])) continue;
      const raw = CATALOG_SEEDS.get(row.id)!;
      if (raw.layers.standard.includes(' 기본 수행 — '))
        expect(row.layers.standard, row.id).toBe(row.breathPattern);
    }
    const raw = CATALOG_SEEDS.get('world-reformer-reformer-overhead')!;
    const edited = {
      ...raw,
      breathPattern: '첫 호흡은 편하게 쉬어요.',
      precautions: '보조 선생님과 함께 봐요.',
      cues: [raw.cues[0], raw.cues[0], '오늘은 여기까지 봐요.'],
      layers: { ...raw.layers, hard: '다음 시간에 다시 보기' },
    };
    const result = reviewedStudioLanguage(edited);
    expect(result.cues[0]).toBe(find(raw.id).cues[0]);
    expect(result.cues.slice(1)).toEqual(edited.cues.slice(1));
    expect(result.layers.hard).toBe(edited.layers.hard);
    expect(result.precautions).toBe(edited.precautions);
    expect(result.breathPattern).toBe(edited.breathPattern);
    const own = { ...raw, sourceOrigin: 'human-created' };
    expect(reviewedStudioLanguage(own)).toBe(own);
  });
});
