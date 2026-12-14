export type PilatesPropGlbId =
  | 'magic-circle'
  | 'foam-roller'
  | 'cork-block-strap'
  | 'oak-ankle-wedge';

export interface PilatesPropGlbMeta {
  readonly id: PilatesPropGlbId;
  readonly linkedGuidePropId: string;
  readonly labelKo: string;
  readonly materialSummaryKo: string;
  readonly url: string;
  readonly fileName: string;
  readonly previewImageUrl: string;
  readonly fileBytes: number;
  readonly triangles: number;
  readonly vertices: number;
  readonly drawCalls: number;
  readonly dimensionsCmKo: string;
  readonly glbForgeScore: number;
  readonly mobileHeroScore: number;
  readonly sha256: string;
  readonly generator: 'Meshy AI + Blender 5.3.0';
  readonly coachingUseKo: string;
}

export const PILATES_PROP_GLB_MANIFEST: Readonly<Record<PilatesPropGlbId, PilatesPropGlbMeta>> =
  Object.freeze({
    'magic-circle': {
      id: 'magic-circle',
      linkedGuidePropId: 'magic-circle',
      labelKo: '매직 서클 · 보태니컬 링 (.glb)',
      materialSummaryKo: '매트 유리섬유 링 + 미색 성형 폼 핸들 · 경량 3D 재질',
      url: '/models/pilates-studio/prop-magic-circle.glb',
      fileName: 'prop-magic-circle.glb',
      previewImageUrl: '/images/atelier-props/prop-magic-circle-3d.webp',
      fileBytes: 174584,
      triangles: 10540,
      vertices: 9922,
      drawCalls: 1,
      dimensionsCmKo: '37 × 38 × 4 cm',
      glbForgeScore: 100,
      mobileHeroScore: 100,
      sha256: '6b6db0536ba2f2103ef21ccd66ecbb5da1b83e889ea5483c97d24f44f9b9e22c',
      generator: 'Meshy AI + Blender 5.3.0',
      coachingUseKo: '내전근 등척성 정렬, 팔 앞뒤 안정화 및 호흡 리듬 피드백용 표준 링 규격',
    },
    'foam-roller': {
      id: 'foam-roller',
      linkedGuidePropId: 'foam-roller',
      labelKo: '세이지 EVA 폼롤러 90cm (.glb)',
      materialSummaryKo: '고밀도 EVA 세이지 폼 + 우드 그레인 코어 · 경량 3D 재질',
      url: '/models/pilates-studio/prop-sage-foam-roller.glb',
      fileName: 'prop-sage-foam-roller.glb',
      previewImageUrl: '/images/atelier-props/prop-sage-foam-roller-3d.webp',
      fileBytes: 195152,
      triangles: 11995,
      vertices: 10956,
      drawCalls: 1,
      dimensionsCmKo: '90 × 38 × 38 cm(모델 스케일)',
      glbForgeScore: 100,
      mobileHeroScore: 100,
      sha256: 'ea7db1e0218c7b10ada48224430849dead22bd22d2a40064f824e606fca1c957',
      generator: 'Meshy AI + Blender 5.3.0',
      coachingUseKo: '척추 세로 정렬, 흉추 신전 및 근막 이완 구간 보조용 풀사이즈 원통 모델',
    },
    'cork-block-strap': {
      id: 'cork-block-strap',
      linkedGuidePropId: 'mini-ball',
      labelKo: '코르크 블록 & 코튼 스트랩 (.glb)',
      materialSummaryKo: '포르투갈 천연 코르크 + 무표백 코튼 웨빙 · 경량 3D 재질',
      url: '/models/pilates-studio/prop-cork-block-strap.glb',
      fileName: 'prop-cork-block-strap.glb',
      previewImageUrl: '/images/atelier-props/prop-cork-block-strap-3d.webp',
      fileBytes: 361432,
      triangles: 10552,
      vertices: 9973,
      drawCalls: 1,
      dimensionsCmKo: '23 × 11 × 17 cm',
      glbForgeScore: 100,
      mobileHeroScore: 100,
      sha256: '30699bdd790b84ce195b12216611f75033da8a9ecdcd9584ab328b9c6c0bdd72',
      generator: 'Meshy AI + Blender 5.3.0',
      coachingUseKo: '좌골 높이 보정, 손목 신전 완화 및 햄스트링 가동 범위 보조 세팅용 모델',
    },
    'oak-ankle-wedge': {
      id: 'oak-ankle-wedge',
      linkedGuidePropId: 'bosu',
      labelKo: '화이트오크 종아리·손목 웨지 (.glb)',
      materialSummaryKo: '유럽산 화이트오크 + 베이지 스웨이드 경사 패드 · 경량 3D 재질',
      url: '/models/pilates-studio/prop-oak-ankle-wedge.glb',
      fileName: 'prop-oak-ankle-wedge.glb',
      previewImageUrl: '/images/atelier-props/prop-oak-ankle-wedge-3d.webp',
      fileBytes: 253976,
      triangles: 10357,
      vertices: 8320,
      drawCalls: 1,
      dimensionsCmKo: '25 × 20 × 38 cm',
      glbForgeScore: 100,
      mobileHeroScore: 100,
      sha256: 'c77621e206624028e4549b79b3d590965c84e53c2a97c113d346fe35501b3e93',
      generator: 'Meshy AI + Blender 5.3.0',
      coachingUseKo: '손목 과신전 경감(플랭크·네발 기기) 및 발목 배측굴곡 보정용 경사 블록 모델',
    },
  });

export const PILATES_PROP_GLB_LIST: readonly PilatesPropGlbMeta[] = Object.freeze(
  Object.values(PILATES_PROP_GLB_MANIFEST),
);

export function getPilatesPropGlbAsset(id: PilatesPropGlbId): PilatesPropGlbMeta {
  return PILATES_PROP_GLB_MANIFEST[id];
}
