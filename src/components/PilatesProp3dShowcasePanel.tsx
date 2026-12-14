import React, { useState } from 'react';
import { Download } from 'lucide-react';
import {
  PILATES_PROP_GLB_LIST,
  getPilatesPropGlbAsset,
  type PilatesPropGlbId,
} from '../data/pilatesPropGlbManifest';

const STUDIO_CALM_ROOMS: readonly {
  readonly id: string;
  readonly src: string;
  readonly ambientSrc: string;
  readonly labelKo: string;
}[] = [
  {
    id: 'cadillac',
    src: '/images/atelier-editorial/cadillac-calm-seoul.webp',
    ambientSrc: '/images/atelier-editorial/cadillac-ambient-preview.webp',
    labelKo: '캐딜락 자연광 스튜디오',
  },
  {
    id: 'chair',
    src: '/images/atelier-editorial/chair-calm-seoul.webp',
    ambientSrc: '/images/atelier-editorial/chair-ambient-preview.webp',
    labelKo: '운다 체어 석회 벽면 공간',
  },
  {
    id: 'barrel',
    src: '/images/atelier-editorial/barrel-calm-seoul.webp',
    ambientSrc: '/images/atelier-editorial/barrel-ambient-preview.webp',
    labelKo: '래더 바렐 올리브 코너',
  },
  {
    id: 'study',
    src: '/images/atelier-editorial/studio-empty-study.webp',
    ambientSrc: '/images/atelier-editorial/study-ambient-preview.webp',
    labelKo: '강사 시퀀스 준비 테이블',
  },
];

export const PilatesProp3dShowcasePanel: React.FC = () => {
  const [selectedId, setSelectedId] = useState<PilatesPropGlbId>('magic-circle');
  const [showAmbientMotion, setShowAmbientMotion] = useState(false);
  const activeProp = getPilatesPropGlbAsset(selectedId);

  return (
    <details
      className="pf-prop3d-disclosure"
      data-testid="pilates-prop-3d-disclosure"
    >
      <summary className="pf-prop3d-disclosure__summary">
        <span>3D 소도구 실물 모델 &amp; 스튜디오 공간 참고 · 4종 (.glb)</span>
        <span className="pf-prop3d-disclosure__badge">실측 검수 100점 · 바닥 맞춤</span>
      </summary>

      <div className="pf-prop3d-showcase" data-testid="pilates-prop-3d-panel">
        <div
          className="pf-prop3d-selector"
          role="group"
          aria-label="3D 소도구 모델 선택"
        >
          {PILATES_PROP_GLB_LIST.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`pf-prop3d-chip ${selectedId === item.id ? 'is-active' : ''}`.trim()}
              aria-pressed={selectedId === item.id}
              data-testid={`prop-3d-select-${item.id}`}
              onClick={() => setSelectedId(item.id)}
            >
              {item.labelKo.replace(' (.glb)', '')}
            </button>
          ))}
        </div>

        <div className="pf-prop3d-card" data-testid="pilates-prop-3d-active-card">
          <figure className="pf-prop3d-preview">
            <img
              src={activeProp.previewImageUrl}
              alt={`${activeProp.labelKo} 3D 스튜디오 미리보기`}
              loading="lazy"
              decoding="async"
            />
            <figcaption>
              비진단 공간 참고 모델 · {activeProp.dimensionsCmKo}
            </figcaption>
          </figure>

          <div className="pf-prop3d-meta">
            <h4 className="pf-prop3d-meta__title">{activeProp.labelKo}</h4>
            <p className="pf-prop3d-meta__desc">{activeProp.coachingUseKo}</p>
            <p className="pf-prop3d-meta__specs">
              {activeProp.materialSummaryKo}
            </p>
            <p className="pf-prop3d-meta__numbers" data-testid="pilates-prop-3d-stats">
              면 수 {activeProp.triangles.toLocaleString('ko-KR')}개 ·{' '}
              {Math.round(activeProp.fileBytes / 1024)}KB ·{' '}
              {activeProp.drawCalls === 1 ? '단일 재질' : `재질 묶음 ${activeProp.drawCalls}회`}
            </p>
            <a
              href={activeProp.url}
              download={activeProp.fileName}
              className="pf-prop3d-download"
              data-testid={`prop-3d-download-${activeProp.id}`}
            >
              <Download size={14} aria-hidden="true" />
              <span>
                {activeProp.fileName} 받기 ({Math.round(activeProp.fileBytes / 1024)}KB)
              </span>
            </a>
          </div>
        </div>

        <div className="pf-prop3d-selector" role="group" aria-label="스튜디오 공간 참고 보기 방식">
          <button
            type="button"
            className={`pf-prop3d-chip ${showAmbientMotion ? 'is-active' : ''}`.trim()}
            aria-pressed={showAmbientMotion}
            data-testid="pilates-prop-ambient-toggle"
            onClick={() => setShowAmbientMotion((prev) => !prev)}
          >
            {showAmbientMotion ? '자연광 움직임 켜짐' : '자연광 움직임 보기'}
          </button>
        </div>

        <div
          className="pf-prop3d-rooms"
          aria-label="자연광 필라테스 스튜디오 참고 사진"
          data-testid="pilates-prop-studio-rooms"
        >
          {STUDIO_CALM_ROOMS.map((room) => (
            <figure key={room.id} className="pf-prop3d-room-card">
              <img
                src={showAmbientMotion ? room.ambientSrc : room.src}
                alt=""
                loading="lazy"
                decoding="async"
              />
              <figcaption>{room.labelKo} (AI 참고)</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </details>
  );
};
