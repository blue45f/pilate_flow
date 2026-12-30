import { teachingView } from '../features/exerciseTheory/presentation';
import { ExercisePracticeGuide } from './ExercisePracticeGuide';
import { PostureAnatomyGuide } from './PostureAnatomyGuide';
import { ApparatusIconBadge } from './ApparatusStudioArtwork';
import { StudioClinicalBriefCard } from './StudioClinicalBriefCard';
import { Studio3DMotionHeroCard } from './Studio3DMotionHeroCard';
import { SpringVisualPills } from './SpringVisualPills';
import { ExerciseKinesiologyCard } from './ExerciseKinesiologyCard';
import { useId, useState, type RefObject } from 'react';
import { ArrowUpRight, Check, ExternalLink, Info, Plus, X } from 'lucide-react';
import { APPARATUS_LABELS, FAVORITE_TAG_META, POSITION_LABELS } from '../data/pilatesCatalog';
import { normalizeReferenceUrlPolicy } from '../features/referenceLinkPolicyCandidate';
import { usePilatesStore } from '../store/usePilatesStore';
import { formatBrandSpringEquivalent } from '../utils/brandSpringConverter';
import { getExerciseEvidence } from '../utils/exerciseEvidence';
import { getExerciseReviewState, isExerciseAutoEligible } from '../utils/exerciseReview';
import type { FavoriteTag, PilatesExercise } from '../types/pilates';
import '../styles/library-inspector-usability.css';
import '../styles/library-favorite-classification.css';

export interface LibraryMovementInspectorProps {
  exercise: PilatesExercise | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
  isInResults: boolean;
  onClose: () => void;
  onOpenDetails: (exercise: PilatesExercise) => void;
  onAdd: (exercise: PilatesExercise) => void;
  addedId: string | null;
}

const LEVEL_LABELS = { '1.0': '기초', '1.5': '중급', '2.0': '심화' };
const FOOTBAR_LABELS: Record<PilatesExercise['footbar'], string> = {
  high: '높게',
  mid: '중간',
  low: '낮게',
  down: '내림',
  none: '사용 안 함',
};
const HEADREST_LABELS: Record<PilatesExercise['headrest'], string> = {
  up: '올림',
  flat: '평평하게',
  down: '내림',
};

export function LibraryMovementInspector({
  exercise,
  headingRef,
  isInResults,
  onClose,
  onOpenDetails,
  onAdd,
  addedId,
}: LibraryMovementInspectorProps) {
  const reformerBrand = usePilatesStore((s) => s.reformerBrand);
  const storedFavoriteTag = usePilatesStore((s) =>
    exercise ? s.exercises.find((item) => item.id === exercise.id)?.favoriteTag : undefined,
  );
  const setExerciseFavoriteTag = usePilatesStore((s) => s.setExerciseFavoriteTag);
  const favoriteControlId = useId();
  const favoriteTag = storedFavoriteTag ?? exercise?.favoriteTag ?? 'none';
  const [showReferenceGuide, setShowReferenceGuide] = useState(false);
  const reviewState = exercise ? getExerciseReviewState(exercise) : null;
  const autoEligible = exercise ? isExerciseAutoEligible(exercise) : false;
  const evidence = exercise ? getExerciseEvidence(exercise) : null;
  const isAdded = Boolean(exercise && addedId === exercise.id);
  const preview = exercise && teachingView(exercise);
  const hasSpecificSetup = preview && (preview.observe || preview.setup || preview.illustrate);
  const brandSpring = exercise
    ? formatBrandSpringEquivalent(exercise.springs, reformerBrand, exercise.apparatus)
    : null;

  const safeLinks = evidence
    ? evidence.links.flatMap((link) => {
        const policy = normalizeReferenceUrlPolicy(link.href, {
          embedPolicy: 'external-link-only',
          forbidTimeSeekTransplant: link.kind === 'source',
        });
        if (!policy.ok || !policy.canonicalExternalUrl) return [];
        return [
          {
            kind: link.kind,
            label: link.label,
            href: policy.canonicalExternalUrl,
          },
        ];
      })
    : [];

  const personalReviewBadge =
    reviewState === 'approved'
      ? `내 검토 완료${exercise?.review?.reviewerAlias ? ` (${exercise.review.reviewerAlias})` : ''}`
      : reviewState === 'stale'
        ? '정보 변경 · 재검토 필요'
        : '개인 검토 전';

  const eligibilityBadge = autoEligible
    ? '직접 추가 가능 · 자동 추천 포함'
    : '직접 추가 가능 · 자동 추천 제외';

  const sourceBadge = evidence
    ? `${evidence.source.label} · ${evidence.provenance.shortLabel}`
    : '';

  const sourceSummaryLabel = evidence
    ? evidence.source.publisher
      ? `${evidence.source.publisher} (${evidence.source.label})`
      : `${evidence.provenance.label} (${evidence.source.label})`
    : '';

  const reviewHeadline =
    reviewState === 'approved'
      ? '내 개인 검토 완료 · 직접 추가 및 자동 추천 가능 (외부 인증 아님)'
      : reviewState === 'stale'
        ? '동작 정보 변경됨 · 재검토 필요 (직접 추가 가능 · 자동 추천 제외)'
        : '개인 검토 전 · 직접 추가 가능 (자동 추천·AI 초안 제외)';

  const reviewDetail =
    reviewState === 'approved'
      ? `내가 확인한 수업 계획 메타데이터입니다${exercise?.review?.reviewerAlias ? ` (별칭: ${exercise.review.reviewerAlias})` : ''}. 외부 기관의 자격 인증이나 개별 동작 임상 승인이 아닙니다.`
      : reviewState === 'stale'
        ? '이전 개인 검토 기록 이후 동작 정보가 바뀌어 자동 추천에서 제외되었습니다. 변경 내용을 원문과 대조해 다시 검토하세요.'
        : '아직 이 동작에 내 강사 검토 기록이 없습니다. 검토 전에도 수업안에 직접 추가할 수 있으며, 자동 추천에는 개인 검토 완료 후 포함됩니다.';

  const hasMalformedSourceAttempt = Boolean(
    exercise &&
    safeLinks.length === 0 &&
    (evidence?.source.kind === 'invalid-record' || Boolean(exercise.youtube.url.trim())),
  );

  return (
    <aside
      id="library-movement-inspector"
      className="library-movement-inspector"
      data-empty={!exercise}
      aria-labelledby="library-inspector-heading"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && exercise) {
          event.preventDefault();
          onClose();
        }
      }}
    >
      <div className="library-inspector-header">
        <div className="library-inspector-title-group">
          <span className="library-inspector-step-badge" data-testid="inspector-flow-step-badge">
            {exercise ? '3 세부 안내 확인·수업안 추가' : '2 동작 카드 선택 대기'}
          </span>
          <h2 id="library-inspector-heading" ref={headingRef} tabIndex={-1}>
            선택한 동작 정보
          </h2>
        </div>
        {exercise && (
          <button type="button" onClick={onClose} aria-label="선택한 동작 정보 닫기">
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      {exercise ? (
        <div className="library-inspector-content">
          {!isInResults && (
            <p className="library-inspector-filter-note" role="status">
              현재 검색 결과에 없는 동작입니다. 선택한 정보는 유지했어요.
            </p>
          )}
          <div className="library-inspector-heading-row">
            <ApparatusIconBadge
              apparatus={exercise.apparatus}
              bodyPosition={exercise.bodyPosition}
              size="xs"
              decorative
            />
            <h3>{exercise.nameKo}</h3>
          </div>
          <p className="library-inspector-english">{exercise.nameEn}</p>

          <ExercisePracticeGuide exercise={exercise} />
          <div className="library-inspector-actions library-inspector-actions--top">
            <button
              type="button"
              className="btn-primary"
              data-added={isAdded ? 'true' : 'false'}
              aria-label="선택한 동작 수업안에 추가"
              onClick={() => onAdd(exercise)}
            >
              {isAdded ? (
                <Check size={16} aria-hidden="true" />
              ) : (
                <Plus size={16} aria-hidden="true" />
              )}
              {isAdded ? '추가됨' : '수업안에 추가'}
            </button>
            <button type="button" className="btn-secondary" onClick={() => onOpenDetails(exercise)}>
              {preview?.observe ? '강사 시범 보기' : '동작 따라 하기'} <ArrowUpRight size={16} aria-hidden="true" />
            </button>
            <span className="sr-only" role="status" aria-live="polite">
              {isAdded ? `${exercise.nameKo} 동작을 수업안에 추가했습니다.` : ''}
            </span>
          </div>

          <div className="library-inspector-favorite-classification">
            <label htmlFor={favoriteControlId}>이 동작의 즐겨찾기 분류</label>
            <select
              id={favoriteControlId}
              value={favoriteTag}
              disabled={storedFavoriteTag === undefined}
              aria-describedby={`${favoriteControlId}-help`}
              onChange={(event) => {
                const tag = event.currentTarget.value;
                if (storedFavoriteTag !== undefined && Object.hasOwn(FAVORITE_TAG_META, tag)) {
                  setExerciseFavoriteTag(exercise.id, tag as FavoriteTag);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') event.stopPropagation();
              }}
            >
              {Object.entries(FAVORITE_TAG_META).map(([tag, meta]) => (
                <option key={tag} value={tag}>
                  {meta.label}
                </option>
              ))}
            </select>
            <p id={`${favoriteControlId}-help`}>
              {storedFavoriteTag === undefined
                ? '라이브러리에 저장된 동작의 즐겨찾기 분류를 바꿀 수 있어요.'
                : '분류한 동작은 즐겨찾기 필터로 다시 찾을 수 있어요.'}
            </p>
          </div>

          {hasSpecificSetup ? (
            preview.setup && <p><strong>{preview.setup.name}</strong> · {preview.setup.note}</p>
          ) : (
          <details key={exercise.id} className="practice-inspector-more">
            <summary>수업 준비와 강도 조절</summary>
            <div className="pf-inspector-3sec-grid" aria-label="선택 동작 핵심 3요소 요약">
              <div className="pf-inspector-3sec-item">
                <span>{exercise.apparatus === 'mat' ? '사용 기구' : '기구 설정'}</span>
                <div>
                  {exercise.springs ? (
                    <SpringVisualPills springs={exercise.springs} />
                  ) : (
                    <strong>{APPARATUS_LABELS[exercise.apparatus].ko}</strong>
                  )}
                  {brandSpring && !brandSpring.isNonSpringApparatus && (
                    <small
                      className="pf-inspector-brand-spring-note"
                      data-testid="inspector-brand-spring-equivalent"
                    >
                      {brandSpring.brandShortLabelKo}: {brandSpring.equivalentLabelKo}
                    </small>
                  )}
                  {exercise.apparatus === 'reformer' && (
                    <small>
                      풋바 {FOOTBAR_LABELS[exercise.footbar]} · 헤드레스트{' '}
                      {HEADREST_LABELS[exercise.headrest]}
                    </small>
                  )}
                </div>
              </div>
              <div className="pf-inspector-3sec-item">
                <span>숨 쉬는 방법</span>
                <strong>{exercise.breathPattern || '흉곽 호흡 유지'}</strong>
              </div>
              {exercise.cues.length > 0 && (
                <div className="pf-inspector-3sec-item is-wide">
                  <span>자세를 잡을 때</span>
                  <p>{exercise.cues.slice(0, 2).join(' · ')}</p>
                </div>
              )}
            </div>

            {exercise.precautions?.trim() && (
              <section className="library-inspector-precautions">
                <h4>
                  {reviewState === 'approved'
                    ? '기존 주의 메모 · 내 검토 확인'
                    : '기존 주의 메모 · 원문 확인 필요'}
                </h4>
                <p>{exercise.precautions}</p>
              </section>
            )}

            <ExerciseKinesiologyCard exercise={exercise} />

            {(exercise.layers.easy.trim() ||
              exercise.layers.standard.trim() ||
              exercise.layers.hard.trim()) && (
              <section
                className="pf-inspector-layers-card"
                data-testid="inspector-layers-progression-card"
                aria-label="회원 수준별 완화·기본·심화 프로그레션 가이드"
              >
                <div className="pf-inspector-layers-card__head">
                  <strong>강도를 바꾸려면</strong>
                  <small>{exercise.isUnilateral ? '좌·우 대칭 수행' : '양쪽 동시 수행'}</small>
                </div>
                <div className="pf-inspector-layers-grid">
                  {exercise.layers.easy.trim() && (
                    <div className="pf-inspector-layer-item is-easy">
                      <span>조금 더 쉽게</span>
                      <p>{exercise.layers.easy}</p>
                    </div>
                  )}
                  {exercise.layers.standard.trim() && (
                    <div className="pf-inspector-layer-item is-standard">
                      <span>기본 자세</span>
                      <p>{exercise.layers.standard}</p>
                    </div>
                  )}
                  {exercise.layers.hard.trim() && (
                    <div className="pf-inspector-layer-item is-hard">
                      <span>조금 더 어렵게</span>
                      <p>{exercise.layers.hard}</p>
                    </div>
                  )}
                </div>
              </section>
            )}
          </details>
          )}
          <details className="practice-inspector-more" key={`review-${exercise.id}`}>
            <summary>수업 메모와 검토 상태</summary>
            <div
              className="library-inspector-fact-strip"
              data-testid="inspector-fact-distinction"
              aria-label="검토 상태·활용 자격·출처 구분"
            >
              <span
                className={`inspector-fact-pill is-review-${reviewState ?? 'pending'}`}
                data-testid="inspector-personal-review-badge"
              >
                {personalReviewBadge}
              </span>
              <span
                className={`inspector-fact-pill ${autoEligible ? 'is-auto-eligible' : 'is-manual-only'}`}
                data-testid="inspector-eligibility-badge"
              >
                {eligibilityBadge}
              </span>
              <span
                className="inspector-fact-pill is-source"
                data-testid="inspector-source-status-badge"
              >
                {sourceBadge}
              </span>
            </div>

            <dl className="library-inspector-spec-list">
              <div>
                <dt>기구</dt>
                <dd>{preview?.setup?.name ?? APPARATUS_LABELS[exercise.apparatus].ko}</dd>
              </div>
              <div>
                <dt>난이도</dt>
                <dd>{LEVEL_LABELS[exercise.level]}</dd>
              </div>
              <div>
                <dt>자세</dt>
                <dd>{POSITION_LABELS[exercise.bodyPosition].ko}</dd>
              </div>
              <div>
                <dt>계획 시간</dt>
                <dd>
                  {exercise.defaultDurationMin}분{exercise.isUnilateral ? ' · 양쪽 포함' : ''}
                </dd>
              </div>
              <div>
                <dt>출처 구분</dt>
                <dd>{sourceSummaryLabel}</dd>
              </div>
            </dl>

            <section
              className="library-inspector-review"
              data-testid="inspector-review-section"
              data-review-state={reviewState ?? 'pending'}
            >
              <h4>개인 검토 상태와 수업 활용</h4>
              <p
                className="library-inspector-review-headline"
                data-testid="inspector-review-status-text"
              >
                {reviewHeadline}
              </p>
              <p className="library-inspector-review-detail">{reviewDetail}</p>
              <p className="library-inspector-safety">
                <Info size={15} aria-hidden="true" />
                실제 수업 전 기구 설정과 회원 컨디션을 직접 확인해 주세요.
              </p>
            </section>
          </details>
          <section
            className="library-inspector-reference-step"
            data-testid="inspector-reference-step"
          >
            <h4>참고한 자료</h4>
            {safeLinks.length > 0 ? (
              <div className="library-inspector-reference-links">
                {safeLinks.map((link) => (
                  <a
                    key={`${link.kind}-${link.href}`}
                    className="btn-secondary library-inspector-source-link"
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>
                      {link.label}
                      {evidence?.source.publisher ? ` · ${evidence.source.publisher}` : ''}
                    </span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                ))}
                <p className="library-inspector-reference-note">
                  자료를 누르면 원문이 새 창에서 열려요.
                </p>
              </div>
            ) : (
              <p className="library-inspector-no-source" data-testid="inspector-no-external-source">
                {hasMalformedSourceAttempt
                  ? '등록된 출처·영상 주소 형식을 확인할 수 없어 외부 링크를 열지 않습니다. 전체 정보·개인 검토에서 주소를 확인하세요.'
                  : '연결된 외부 원문 링크 없음'}
              </p>
            )}
          </section>

          {!hasSpecificSetup && <details
            className="library-inspector-reference-details"
            open={showReferenceGuide}
            onToggle={(event) => setShowReferenceGuide(event.currentTarget.open)}
          >
            <summary>도해·기구 설정 참고</summary>
            {showReferenceGuide && (
              <>
                <Studio3DMotionHeroCard exercise={exercise} compact />
                <StudioClinicalBriefCard exercise={exercise} compact showNoteComparison />
                <PostureAnatomyGuide exercise={exercise} compact />
              </>
            )}
          </details>}
        </div>
      ) : (
        <p className="library-inspector-empty">목록에서 궁금한 동작을 골라 보세요.</p>
      )}
    </aside>
  );
}
