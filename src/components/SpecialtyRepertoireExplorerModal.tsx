import React, { useMemo, useState } from 'react';
import { Activity, Check, Compass, Plus, Search } from 'lucide-react';
import { ExerciseMotionArtwork } from './ExerciseMotionArtwork';
import { LightDismissDialog } from './LightDismissDialog';
import { APPARATUS_LABELS } from '../data/pilatesCatalog';
import {
  MOVEMENT_CARE_TAG_LABELS,
  SPECIALTY_DOMAIN_META,
  SPECIALTY_PILATES_EXERCISES,
  type MovementCareTag,
  type SpecialtyDomainId,
  type SpecialtyPilatesExercise,
} from '../data/completePilatesSpecialtyRepertoire';
import { usePilatesStore } from '../store/usePilatesStore';
import type { PilatesExercise } from '../types/pilates';
import { matchesDiscoverySearch } from '../utils/discoverySearch';
import { isImeComposing } from '../utils/imeGuard';
import { isRestStep } from '../utils/sequenceEngine';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';
import '../styles/realtime-ai-coach.css';

export interface SpecialtyRepertoireExplorerModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onOpenExerciseDetail?: (exercise: PilatesExercise) => void;
  readonly onOpenAiCoachForExercise?: (exercise: PilatesExercise) => void;
}

const DOMAIN_KEYS = Object.keys(SPECIALTY_DOMAIN_META) as SpecialtyDomainId[];

const QUICK_CARE_FILTERS: readonly { id: 'all' | MovementCareTag; labelKo: string }[] = [
  { id: 'all', labelKo: '전체 배려 조건' },
  { id: 'wrist-friendly', labelKo: '손목 편안' },
  { id: 'neck-friendly', labelKo: '목 긴장 완화' },
  { id: 'low-back-neutral', labelKo: '허리 중립' },
  { id: 'prenatal-friendly', labelKo: '산전 배려' },
  { id: 'postnatal-core', labelKo: '산후 중심선' },
  { id: 'bone-safe-neutral', labelKo: '중립 체중 지지' },
  { id: 'cardio-jumpboard', labelKo: '점프보드' },
  { id: 'golf-rotation', labelKo: '골프 회전' },
  { id: 'runner-stability', labelKo: '러너 안정화' },
];

export const SpecialtyRepertoireExplorerModal: React.FC<SpecialtyRepertoireExplorerModalProps> = ({
  open,
  onClose,
  onOpenExerciseDetail,
  onOpenAiCoachForExercise,
}) => {
  const activeSteps = usePilatesStore((s) => s.activeSteps);
  const appendExerciseToSequence = usePilatesStore((s) => s.appendExerciseToSequence);

  const [domainFilter, setDomainFilter] = useState<'all' | SpecialtyDomainId>('all');
  const [careFilter, setCareFilter] = useState<'all' | MovementCareTag>('all');
  const [query, setQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(18);
  const [feedback, setFeedback] = useState<string | null>(null);

  const inSequenceIds = useMemo(
    () => new Set(activeSteps.filter((st) => !isRestStep(st)).map((st) => st.exerciseId)),
    [activeSteps],
  );

  const filtered = useMemo(() => {
    return SPECIALTY_PILATES_EXERCISES.filter((item) => {
      if (domainFilter !== 'all' && item.specialtyDomain !== domainFilter) return false;
      if (careFilter !== 'all' && !item.careTags.includes(careFilter)) return false;
      if (!query.trim()) return true;
      return matchesDiscoverySearch(
        [
          item.nameKo,
          item.nameEn,
          APPARATUS_LABELS[item.apparatus].ko,
          SPECIALTY_DOMAIN_META[item.specialtyDomain].labelKo,
          ...item.targetMuscles,
          ...item.careTags.map((t) => MOVEMENT_CARE_TAG_LABELS[t]),
          item.precautions,
        ],
        query,
      );
    });
  }, [domainFilter, careFilter, query]);

  const handleAdd = (item: SpecialtyPilatesExercise) => {
    ensureWorldExercisesInStore([item]);
    const before = usePilatesStore.getState().activeSteps.length;
    appendExerciseToSequence(item.id, item.blockCategory);
    const after = usePilatesStore.getState();
    if (after.activeSteps.length === before + 1) {
      setFeedback(`‘${item.nameKo}’ 동작을 현재 수업안 끝에 담았습니다.`);
    } else {
      setFeedback(
        after.generationError ??
          `‘${item.nameKo}’ 추가 전 현재 수업의 기구·난이도 조건을 확인해 주세요.`,
      );
    }
  };

  if (!open) return null;

  return (
    <LightDismissDialog
      open={open}
      onClose={onClose}
      title={`20개 전문 영역 · 글로벌 벤치마크 도감 (${SPECIALTY_PILATES_EXERCISES.length}종)`}
      subtitle="클래식 정통 오더, STOTT·BASI 정밀 시리즈, 운다·래더·캐딜락 전체 순서, 월 필라테스·홈 소도구, 바레·애슬레틱 서킷, 시니어·데스크 리셋까지 20개 영역을 모두 내재화했습니다"
      maxWidth="1040px"
    >
      <div className="pf-ai-coach" data-testid="specialty-repertoire-explorer-modal">
        <label className="pf-ai-coach__search-label">
          <Search size={16} strokeWidth={1.6} aria-hidden="true" />
          <span className="sr-only">전문·특수군 확장 동작 검색</span>
          <input
            type="search"
            data-testid="specialty-repertoire-search-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleLimit(18);
            }}
            onKeyDown={(e) => {
              if (isImeComposing(e)) return;
              if (e.key === 'Escape' && query) {
                e.preventDefault();
                setQuery('');
              }
            }}
            placeholder="STOTT, BASI, 월 필라테스, 바레, 시니어, 페드오풀, 코넥터, 손목·허리 편안 검색"
          />
        </label>

        <div className="pf-ai-coach__chip-row" role="group" aria-label="전문 영역 선택">
          <button
            type="button"
            className={`pf-ai-coach__chip ${domainFilter === 'all' ? 'is-active' : ''}`.trim()}
            aria-pressed={domainFilter === 'all'}
            onClick={() => {
              setDomainFilter('all');
              setVisibleLimit(18);
            }}
          >
            전체 컬렉션 ({SPECIALTY_PILATES_EXERCISES.length})
          </button>
          {DOMAIN_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              data-testid={`specialty-domain-chip-${key}`}
              className={`pf-ai-coach__chip ${domainFilter === key ? 'is-active' : ''}`.trim()}
              aria-pressed={domainFilter === key}
              onClick={() => {
                setDomainFilter(key);
                setVisibleLimit(18);
              }}
            >
              {SPECIALTY_DOMAIN_META[key].shortKo}
            </button>
          ))}
        </div>

        <div className="pf-ai-coach__chip-row" role="group" aria-label="관절 및 대상자 배려 필터">
          {QUICK_CARE_FILTERS.map((cf) => (
            <button
              key={cf.id}
              type="button"
              data-testid={`specialty-care-chip-${cf.id}`}
              className={`pf-ai-coach__chip ${careFilter === cf.id ? 'is-active' : ''}`.trim()}
              aria-pressed={careFilter === cf.id}
              onClick={() => {
                setCareFilter(cf.id);
                setVisibleLimit(18);
              }}
            >
              {cf.labelKo}
            </button>
          ))}
        </div>

        {feedback && (
          <p className="pf-ai-coach__status-banner" role="status" aria-live="polite">
            {feedback}
          </p>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '12px',
          }}
        >
          {filtered.slice(0, visibleLimit).map((item) => {
            const added = inSequenceIds.has(item.id);
            return (
              <div
                key={item.id}
                data-testid={`specialty-card-${item.id}`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '12px',
                  borderRadius: '12px',
                  background: '#FAF8F4',
                }}
              >
                <div style={{ display: 'grid', gap: '8px' }}>
                  <div
                    style={{
                      borderRadius: '10px',
                      overflow: 'hidden',
                      aspectRatio: '16 / 10',
                      background: '#F2EEE5',
                    }}
                  >
                    <ExerciseMotionArtwork exercise={item} />
                  </div>
                  <div style={{ display: 'grid', gap: '3px' }}>
                    <span
                      style={{
                        fontSize: '0.8125rem',
                        fontWeight: 600,
                        color: '#355441',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {SPECIALTY_DOMAIN_META[item.specialtyDomain].shortKo} ·{' '}
                      {APPARATUS_LABELS[item.apparatus].ko} · Lv {item.level}
                    </span>
                    <strong style={{ fontSize: '0.9375rem', fontWeight: 600, color: '#1F1B16' }}>
                      {item.nameKo}
                    </strong>
                    <span style={{ fontSize: '0.8125rem', color: '#5C554C', lineHeight: 1.45 }}>
                      {item.cues[0]}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {onOpenAiCoachForExercise && (
                    <button
                      type="button"
                      className="pf-ai-coach__btn-secondary"
                      onClick={() => {
                        ensureWorldExercisesInStore([item]);
                        onOpenAiCoachForExercise(item);
                      }}
                    >
                      <Activity size={14} strokeWidth={1.6} aria-hidden="true" />
                      <span>AI 코치</span>
                    </button>
                  )}
                  {onOpenExerciseDetail && (
                    <button
                      type="button"
                      className="pf-ai-coach__btn-secondary"
                      onClick={() => {
                        ensureWorldExercisesInStore([item]);
                        onOpenExerciseDetail(item);
                      }}
                    >
                      <Compass size={14} strokeWidth={1.6} aria-hidden="true" />
                      <span>3D 상세</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="pf-ai-coach__btn-primary"
                    onClick={() => handleAdd(item)}
                  >
                    {added ? (
                      <Check size={14} strokeWidth={1.7} aria-hidden="true" />
                    ) : (
                      <Plus size={14} strokeWidth={1.7} aria-hidden="true" />
                    )}
                    <span>{added ? '담김' : '수업 추가'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length > visibleLimit && (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button
              type="button"
              className="pf-ai-coach__btn-secondary"
              onClick={() => setVisibleLimit((prev) => prev + 18)}
            >
              <span>
                더 보기 ({Math.min(visibleLimit, filtered.length)} / {filtered.length}종)
              </span>
            </button>
          </div>
        )}
      </div>
    </LightDismissDialog>
  );
};
