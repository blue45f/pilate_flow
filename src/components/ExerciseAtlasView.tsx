import { useShallow } from 'zustand/react/shallow';
import { EquipmentChoice } from './EquipmentChoice';
import { useManagedRaf } from '../hooks/useManagedRaf';
import { isImeComposing } from '../utils/imeGuard';
import { MobileSubPageBar } from './MobileSubPageBar';
import type { MotionDraftId } from '../models/types';
import {
  MOTION_PATTERN_REFERENCES,
  getMotionPatternReferences,
} from '../data/motionPatternReferences';
import type { MotionPatternReference } from '../data/motionPatternReferences';
import { resolveFullUnifiedExercisePool } from '../data/completePilatesSpecialtyRepertoire';
import { hasOwnMotion, teachingView } from '../features/exerciseTheory/presentation';
import { ALL_INTERNALIZED_BY_ID } from '../data/completePilatesSpecialtyRepertoire';
import { formatPlannedMinutes } from '../utils/durationFormat';
import { groupAtlasResults, optionName } from '../features/exerciseTheory/atlasFamilies';
import '../styles/atlas-families.css';
import { isReferenceClass } from '../utils/exerciseAuthoring';
import { matchesDiscoverySearch } from '../utils/discoverySearch';
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  MoreHorizontal,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  ExternalLink,
  FileText,
  GraduationCap,
  Heart,
  Info,
  Layers,
  Nfc,
  Plus,
  Play,
  Search,
  SlidersHorizontal,
  X,
  Youtube,
  LayoutGrid,
} from 'lucide-react';
import {
  APPARATUS_LABELS,
  CANONICAL_BLOCKS,
  FAVORITE_TAG_META,
  POSITION_LABELS,
} from '../data/pilatesCatalog';
import { getMovementProvenance } from '../data/movementProvenance';
import { PUBLIC_REFERENCES } from '../data/publicReferences';
import {
  ALL_VERIFIED_PUBLIC_REFERENCES,
  EXPANDED_OFFICIAL_REFERENCES,
  SOURCE_CATALOG_SUMMARY,
  type VerifiedPublicReference,
} from '../data/verifiedReferences';
import reviewQueueCsvUrl from '../data/sourceCatalog/review-queue.csv?url';
import {
  EQUIPMENT_OPTION_BY_ID,
  EQUIPMENT_OPTIONS,
  PROP_OPTION_BY_ID,
  PROP_OPTIONS,
  getEquipmentFamilies,
  getExerciseEquipment,
} from '../data/equipmentCatalog';
import { matchesLibraryEquipment } from '../data/libraryEquipmentFilters';
import { getExerciseReviewState, isExerciseAutoEligible } from '../utils/exerciseReview';
import {
  addMovementIdeaToCurrentClass,
  isMovementIdeaExercise,
  readMovementIdeaDraft,
} from '../utils/movementIdeaDraft';
import { PfAiStatusBadge, PfBadge, PfButton, PfMovementCard } from '../design-system';
import { usePilatesStore } from '../store/usePilatesStore';
import type {
  ApparatusType,
  AutoGenerateCriteria,
  BodyPosition,
  ClassBlockCategory,
  DifficultyLevel,
  FavoriteTag,
  PilatesExercise,
  PropType,
  SequenceStep,
} from '../types/pilates';
import {
  exerciseMatchesCriteria,
  formatSecondsToMMSS,
  getExerciseLastTaughtInfo,
  getMovementKey,
  getSequenceDurations,
  isRestStep,
} from '../utils/sequenceEngine';
import { MotionPatternPreview, MotionPatternThumbnail } from './MotionPatternPreview';
import { getCatalogContinuousMotionAsset } from '../data/catalogMotionAssets';
import { getExpandedMovementVisualBinding } from '../data/expandedMovementVisualBindings';
import { CatalogMotionInteractivePlayer } from './CatalogMotionInteractivePlayer';
import { ExerciseMotionArtwork } from './ExerciseMotionArtwork';
import { hasDirectExerciseArtwork } from '../utils/exerciseArtworkCache';

import { PilatesVideoLibrary } from './PilatesVideoLibrary';
import { VERIFIED_YOUTUBE_VIDEO_POOL } from '../data/exerciseYouTubeCatalog';
import { ApparatusIconBadge } from './ApparatusStudioArtwork';
import { ApparatusVisualGuideRibbon } from './ApparatusVisualGuideRibbon';
import { KinematicSchematicShowcase } from './KinematicSchematicShowcase';
import { SpringVisualPills } from './SpringVisualPills';
import { BRAND_SPRING_OPTIONS, formatBrandSpringEquivalent } from '../utils/brandSpringConverter';
import { EquipmentDiscoveryScope } from './EquipmentDiscoveryScope';
import { CourseReferenceBrowser } from './CourseReferenceBrowser';
import { SourceNoteDialog } from './SourceNoteDialog';
import '../styles/design-tokens.css';
import '../styles/flow-atlas.css';
import '../styles/library.css';
import '../styles/library-learning.css';
import '../styles/motion-library.css';
import '../styles/library-asset-status.css';
import '../styles/library-concept-layout.css';
import '../styles/studio-smart-tools-rail.css';
import './ExerciseAtlasView.usability.css';
import { LibraryMovementInspector } from './LibraryMovementInspector';
import { GlobalRepertoirePackExplorer } from './GlobalRepertoirePackExplorer';
import {
  CRAWLED_YOUTUBE_DISCOVERY_POOL,
  GLOBAL_CRAWLED_REPERTOIRE_EXERCISES,
} from '../data/globalCrawledRepertoirePack';
import {
  WORLD_PILATES_BY_ID,

  type WorldPilatesExercise,
} from '../data/worldPilatesRepertoire1000';
import {
  CURATED_MULTI_WEEK_PROGRAMS,
  type MultiWeekProgram,
} from '../utils/composableHierarchyEngine';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';
import { COURSE_REFERENCES } from '../data/courseReferences';
import {
  ATLAS_DISCOVERY_RECOVERY_KEY,
  INITIAL_ATLAS_FILTERS as INITIAL_FILTERS,
  useAtlasFilterEngine,
} from '../hooks/useAtlasFilterEngine';
import {
  DIFFICULTY_FILTER_OPTIONS,
  formatDifficultyMeta,
} from '../utils/instructorUxHelpers';
import { EditorialApparatusImage, MovementWorkspaceCover } from './EditorialApparatusCard';
import { PilatesFundamentalsDrawer } from './IntuitiveAnatomyGuideCard';
import { LightDismissDialog } from './LightDismissDialog';
import { DualScreenNfcPanel } from './DualScreenNfcPanel';
import { MovementMasteryStudioPanel } from './MovementMasteryStudioPanel';

const LazyRealTimeAiCoachDialog = lazy(() =>
  import('./RealTimeAiCoachStudio').then((m) => ({ default: m.RealTimeAiCoachDialog })),
);
const LazySpecialtyExplorerModal = lazy(() =>
  import('./SpecialtyRepertoireExplorerModal').then((m) => ({
    default: m.SpecialtyRepertoireExplorerModal,
  })),
);

export { ATLAS_DISCOVERY_RECOVERY_KEY };

interface ExerciseAtlasViewProps {
  onOpenYouTubePreview: (exercise: PilatesExercise) => void;
  onOpenIdeaSheet?: (exercise?: PilatesExercise | null) => void;
  onOpenClipper: () => void;
  onOpenStudy?: (exerciseId?: string) => void;
  onOpenMotionDrafts?: (draftId?: MotionDraftId) => void;
  /** Direct entry for advanced library workflows; everyday browsing starts in the catalog. */
  initialView?: 'catalog' | 'tools';
}

const LEVEL_NAMES = { '1.0': '입문 ★☆☆', '1.5': '중급 ★★☆', '2.0': '심화 ★★★' };
const APPARATUS_CRITERIA_LABELS: Record<ApparatusType | 'mixed', string> = {
  mat: '매트',
  reformer: '리포머',
  cadillac: '캐딜락',
  chair: '체어',
  barrel: '바렐',
  mixed: '혼합 기구',
};
const MAX_COMPARE_ITEMS = 3;
const PATTERN_STUDIES = [
  ...MOTION_PATTERN_REFERENCES.filter((reference) => reference.family === 'authoring-batch'),
  ...MOTION_PATTERN_REFERENCES.filter((reference) => reference.family !== 'authoring-batch'),
];
const PATTERNS_PER_PAGE = 4;

const SOURCE_CHECK_LABELS = {
  'official-source-checked': '공식 출처 확인',
  'partial-playback-checked': '영상 부분 확인',
  'korean-candidate': '국내 후보',
};

const equipmentLabel = (id: string) => EQUIPMENT_OPTION_BY_ID.get(id)?.labelKo || id;
const propLabel = (id: PropType) => PROP_OPTION_BY_ID.get(id)?.labelKo || id;
const toggleSelection = <T extends string>(items: T[], value: T): T[] =>
  items.includes(value) ? items.filter((item) => item !== value) : [...items, value];

interface SequenceMovementEntry {
  step: SequenceStep;
  orderNumber: number;
  exercise: PilatesExercise | null;
}

type CardSequenceReadiness =
  | { status: 'in-sequence'; orderNumber: number; label: string }
  | {
      status: 'family-conflict';
      conflictOrderNumber: number;
      conflictNameKo: string;
      label: string;
    }
  | { status: 'criteria-mismatch'; reason: string; label: string }
  | { status: 'ready'; label: string };

function evaluateCardSequenceReadiness(
  exercise: PilatesExercise,
  sequenceEntries: readonly SequenceMovementEntry[],
  criteria: AutoGenerateCriteria,
  ownedEquipment: readonly string[],
  ownedProps: readonly PropType[],
): CardSequenceReadiness {
  const matchedEntry = sequenceEntries.find((entry) => entry.step.exerciseId === exercise.id);
  if (matchedEntry) {
    return {
      status: 'in-sequence',
      orderNumber: matchedEntry.orderNumber,
      label: `수업안 포함 · #${matchedEntry.orderNumber}`,
    };
  }
  if (isMovementIdeaExercise(exercise)) {
    return { status: 'ready', label: '내 창작 메모 · 바로 추가 가능' };
  }
  const movementKey = getMovementKey(exercise);
  const familyConflict = sequenceEntries.find(
    (entry) =>
      entry.exercise &&
      entry.exercise.id !== exercise.id &&
      getMovementKey(entry.exercise) === movementKey,
  );
  if (familyConflict && familyConflict.exercise) {
    return {
      status: 'family-conflict',
      conflictOrderNumber: familyConflict.orderNumber,
      conflictNameKo: familyConflict.exercise.nameKo,
      label: `동일 계열 포함됨 · #${familyConflict.orderNumber} ${familyConflict.exercise.nameKo}`,
    };
  }
  const equipmentMeta = getExerciseEquipment(exercise);
  const missingOwnedEq = equipmentMeta.requiredEquipment.some((id) => !ownedEquipment.includes(id));
  const missingOwnedProps = equipmentMeta.requiredProps.some((prop) => !ownedProps.includes(prop));
  if (!exerciseMatchesCriteria(exercise, criteria) || missingOwnedEq || missingOwnedProps) {
    let reason = '현재 수업 조건 확인';
    if (!equipmentMeta.requirementsKnown) {
      reason = '요구 조건 확인 필요';
    } else if (criteria.apparatus !== 'mixed' && exercise.apparatus !== criteria.apparatus) {
      reason = `수업 기구 확인 · 현재 ${APPARATUS_CRITERIA_LABELS[criteria.apparatus]}`;
    } else if (Number(exercise.level) > Number(criteria.level)) {
      reason = `난이도 확인 · 최대 Lv ${criteria.level}`;
    } else if (
      missingOwnedEq ||
      !equipmentMeta.requiredEquipment.every((id) =>
        (criteria.availableEquipment ?? []).includes(id),
      )
    ) {
      reason = `사용 기구 확인 · ${equipmentMeta.requiredEquipment.map(equipmentLabel).join('·')}`;
    } else if (
      missingOwnedProps ||
      !exercise.props.every((prop) => prop === 'none' || criteria.preferredProps.includes(prop))
    ) {
      reason = `소도구 확인 · ${equipmentMeta.requiredProps.map(propLabel).join('·')}`;
    }
    return {
      status: 'criteria-mismatch',
      reason,
      label: reason,
    };
  }
  return { status: 'ready', label: '현재 수업 조건 일치' };
}

interface RequirementFilterProps {
  equipment: string[];
  props: PropType[];
  onEquipmentChange: (items: string[]) => void;
  onPropsChange: (items: PropType[]) => void;
}
const RequirementFilters: React.FC<RequirementFilterProps> = ({
  equipment,
  props,
  onEquipmentChange,
  onPropsChange,
}) => (
  <div className="library-requirement-filters">
    <fieldset>
      <legend>기구 · 여러 개 선택</legend>
      <div className="library-multi-chips">
        {EQUIPMENT_OPTIONS.map((item) => (
          <button
            type="button"
            key={item.id}
            aria-pressed={equipment.includes(item.id)}
            className={equipment.includes(item.id) ? 'selected' : ''}
            onClick={() => onEquipmentChange(toggleSelection(equipment, item.id))}
          >
            {item.labelKo}
          </button>
        ))}
      </div>
    </fieldset>
    <fieldset>
      <legend>소도구 · 여러 개 선택</legend>
      <div className="library-multi-chips">
        {PROP_OPTIONS.map((item) => (
          <button
            type="button"
            key={item.id}
            aria-pressed={props.includes(item.id)}
            className={props.includes(item.id) ? 'selected' : ''}
            onClick={() => onPropsChange(toggleSelection(props, item.id))}
          >
            {item.labelKo}
          </button>
        ))}
      </div>
    </fieldset>
    <p>
      선택한 기구 중 하나, 선택한 소도구 중 하나와 일치하는 자료를 찾습니다. 두 조건을 함께 고르면
      둘 다 적용합니다.
    </p>
  </div>
);

const OwnedEquipmentEditor: React.FC = () => {
  const { ownedEquipment, ownedProps, toggleOwnedEquipment, toggleOwnedProp } = usePilatesStore(
    useShallow((s) => ({
      ownedEquipment: s.ownedEquipment,
      ownedProps: s.ownedProps,
      toggleOwnedEquipment: s.toggleOwnedEquipment,
      toggleOwnedProp: s.toggleOwnedProp,
    })),
  );
  return (
    <details className="library-owned-editor">
      <summary>
        <span>
          <SlidersHorizontal size={15} /> 내 보유 장비 설정
        </span>
        <span>
          기구 {ownedEquipment.length} · 소도구{' '}
          {ownedProps.filter((item) => item !== 'none').length}
          <ChevronDown size={14} />
        </span>
      </summary>
      <div>
        <p>
          ‘내 보유 장비’ 범위는 아래 기구와 소도구로 요구 조건을 모두 충족하는 자료를 보여줍니다.
        </p>
        <fieldset>
          <legend>내 기구</legend>
          <div className="equipment-choice-grid">
            {EQUIPMENT_OPTIONS.map((item) => (
              <EquipmentChoice
                key={item.id}
                equipmentId={item.id}
                label={item.labelKo}
                checked={ownedEquipment.includes(item.id)}
                onChange={() => toggleOwnedEquipment(item.id)}
                control="button"
              />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>내 소도구</legend>
          <div className="equipment-choice-grid">
            {PROP_OPTIONS.filter((item) => item.id !== 'none').map((item) => (
              <EquipmentChoice
                key={item.id}
                equipmentId={item.id as Exclude<typeof item.id, 'none'>}
                label={item.labelKo}
                checked={ownedProps.includes(item.id)}
                onChange={() => toggleOwnedProp(item.id)}
                control="button"
              />
            ))}
          </div>
        </fieldset>
        <p>
          기구와 소도구의 전체 요구 조건이 미확인인 자료는 보유 장비 필터에서 제외합니다. 설정은 이
          브라우저에 저장합니다.
        </p>
      </div>
    </details>
  );
};

const formatObservationPoint = (seconds: number) => {
  const fraction = (seconds % 1).toFixed(3).slice(1).replace(/0+$/, '').replace(/\.$/, '');
  return `${formatSecondsToMMSS(seconds)}${fraction}`;
};

const VerifiedReferenceCard: React.FC<{
  reference: VerifiedPublicReference;
  onCreateNote: (reference: VerifiedPublicReference) => void;
}> = ({ reference, onCreateNote }) => (
  <article className={`verified-reference-card reference-${reference.verificationStatus}`}>
    <div className="verified-reference-card-top">
      <span className="verified-reference-publisher">
        {reference.provider === 'youtube' ? <Youtube size={16} /> : <ExternalLink size={14} />}
        {reference.sourceName}
      </span>
      <span className="verified-reference-region">
        {reference.region === 'kr' ? '국내 후보' : '해외 공식 출처'}
      </span>
    </div>
    <div className="verified-reference-status">
      <span>{SOURCE_CHECK_LABELS[reference.verificationStatus]}</span>
      <span>전문가 미검수</span>
    </div>
    <h3>
      <a href={reference.url} target="_blank" rel="noopener noreferrer">
        {reference.title}
        <ArrowUpRight size={15} />
      </a>
    </h3>
    <p className="verified-reference-original-title">{reference.originalTitle}</p>
    <div className="verified-reference-tags">
      <span>
        {reference.scope === 'series'
          ? '시리즈 참조 · 개별 동작 아님'
          : reference.scope === 'full-class'
            ? '전체 수업'
            : reference.scope === 'exercise'
              ? '동작 참조'
              : '일반 교육'}
      </span>
      <span>
        {reference.requiredEquipment.length
          ? reference.requiredEquipment.map(equipmentLabel).join(' · ')
          : '기구 미확인'}
      </span>
      <span>{reference.levelLabel || '난이도 미확인'}</span>
      <span>
        <Clock3 size={11} />
        수업 시간 미확인
      </span>
    </div>
    <dl className="verified-reference-focus">
      <dt>부위 태그</dt>
      <dd>
        {reference.bodyFocus.length ? reference.bodyFocus.join(' · ') : '미확인'}
        <small
          className={
            reference.bodyFocusStatus === 'unreviewed-name-classification' ? 'candidate-tags' : ''
          }
        >
          {reference.bodyFocusStatus === 'publisher-stated'
            ? '공식 본문 기재'
            : reference.bodyFocusStatus === 'unreviewed-name-classification'
              ? '이름으로 추정한 부위'
              : '분류 근거 미확인'}
        </small>
      </dd>
      <dt>소도구</dt>
      <dd>
        {reference.requiredProps.length
          ? reference.requiredProps.map(propLabel).join(' · ')
          : '추가 요구 조건 미확인'}
        {reference.additionalRequirements.length > 0 && (
          <small>별도 액세서리: {reference.additionalRequirements.join(' · ')}</small>
        )}
      </dd>
      <dt>언어</dt>
      <dd>{reference.language}</dd>
      {reference.videoDurationSeconds !== null && (
        <>
          <dt>원본 길이</dt>
          <dd>
            {formatSecondsToMMSS(reference.videoDurationSeconds)}
            <small>원본 웹사이트 영상 길이 · 동작·수업 시간 아님</small>
          </dd>
        </>
      )}
    </dl>
    <p className="verified-reference-requirements unknown">
      전체 기구·소도구 요구 조건 미검수 · 보유 장비 필터 제외
    </p>
    {reference.observationPoints.length > 0 ? (
      <div className="verified-reference-observations">
        <strong>영상 부분 확인 · 관찰 시점</strong>
        {reference.observationPoints.map((point) => (
          <div key={point.seconds}>
            <time>{formatObservationPoint(point.seconds)}</time>
            <span>{point.note}</span>
          </div>
        ))}
        <p>
          실제로 관찰한 시점이며 동작 시작·종료 구간이 아닙니다. 원본 웹사이트 영상에만 해당합니다.
        </p>
      </div>
    ) : (
      <p className="verified-reference-no-timestamps">
        {reference.scope === 'series'
          ? '시리즈 전체 참조 · 개별 동작명·시작·종료 구간 미검수'
          : '영상 시작·종료 구간 미확인 · 원본 링크로 참조'}
      </p>
    )}
    <details className="verified-reference-evidence">
      <summary>
        <span>
          <Info size={12} /> 확인 근거와 권리
        </span>
        <ChevronDown size={12} />
      </summary>
      <p>{reference.verificationNote}</p>
      <dl>
        <dt>기구 분류 근거</dt>
        <dd>{reference.equipmentEvidence.replace('source.video_review', '영상 부분 확인 기록')}</dd>
        <dt>부위 분류 근거</dt>
        <dd>{reference.bodyFocusEvidence}</dd>
        <dt>난이도 근거</dt>
        <dd>{reference.levelEvidence}</dd>
      </dl>
      {reference.instructor && <p>출처가 소개한 강사: {reference.instructor}</p>}
      {reference.credentialEvidence && <p>{reference.credentialEvidence}</p>}
      {reference.credentialEvidenceUrl && (
        <a href={reference.credentialEvidenceUrl} target="_blank" rel="noopener noreferrer">
          교육·자격기관의 소개 확인 <ExternalLink size={11} />
        </a>
      )}
      {reference.credentialLimit && <p>{reference.credentialLimit}</p>}
      {reference.safetyNote && (
        <p>출처 확인 시 기록한 주의사항 · 강사 미검토: {reference.safetyNote}</p>
      )}
      <p>{reference.rightsNote}</p>
      {reference.relatedLinks.map((link) => (
        <p key={link.url}>
          <a href={link.url} target="_blank" rel="noopener noreferrer">
            {link.label} <ExternalLink size={11} />
          </a>
          <small>{link.note}</small>
        </p>
      ))}
      <small>
        확인일 {reference.verifiedAt} · 원본 링크 전용 · 영상 전체 검수 전 · 자동 추천 제외
      </small>
    </details>
    <a
      className="verified-reference-open"
      href={reference.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {reference.scope === 'series' ? '시리즈 원본 보기' : '원본 자료 보기'}
      <ExternalLink size={13} />
    </a>
    <button
      type="button"
      className="btn-secondary verified-reference-create-note"
      onClick={() => onCreateNote(reference)}
      aria-label={`${reference.title} 자료로 내 계획 노트 작성`}
    >
      <FileText size={15} /> 이 자료로 내 계획 노트 작성
    </button>
  </article>
);

const VerifiedReferencesSection: React.FC<{
  onCreateNote: (reference: VerifiedPublicReference) => void;
}> = ({ onCreateNote }) => {
  const { ownedEquipment, ownedProps, exerciseBrowseScope, setExerciseBrowseScope } =
    usePilatesStore(
      useShallow((s) => ({
        ownedEquipment: s.ownedEquipment,
        ownedProps: s.ownedProps,
        exerciseBrowseScope: s.exerciseBrowseScope,
        setExerciseBrowseScope: s.setExerciseBrowseScope,
      })),
    );
  const [search, setSearch] = useState('');
  const [region, setRegion] = useState<'all' | 'kr' | 'global'>('all');
  const [equipment, setEquipment] = useState<string[]>([]);
  const [props, setProps] = useState<PropType[]>([]);
  const [duration, setDuration] = useState('all');
  const [level, setLevel] = useState('all');
  const [bodyFocus, setBodyFocus] = useState('all');
  const [language, setLanguage] = useState('all');
  const ownedOnly = exerciseBrowseScope === 'owned';
  const setOwnedOnly = (owned: boolean) => setExerciseBrowseScope(owned ? 'owned' : 'all');
  const [verification, setVerification] = useState('all');
  const [sourceVisible, setSourceVisible] = useState({
    signature: '',
    limit: 6,
  });
  const reset = () => {
    setSearch('');
    setRegion('all');
    setEquipment([]);
    setProps([]);
    setDuration('all');
    setLevel('all');
    setBodyFocus('all');
    setLanguage('all');
    setVerification('all');
    setSourceVisible({ signature: '', limit: 6 });
  };
  const sourceLevels = [
    ...new Set(
      ALL_VERIFIED_PUBLIC_REFERENCES.flatMap((reference) =>
        reference.levelLabel ? [reference.levelLabel] : [],
      ),
    ),
  ].sort();
  const sourceBodies = [
    ...new Set(ALL_VERIFIED_PUBLIC_REFERENCES.flatMap((reference) => reference.bodyFocus)),
  ].sort();
  const sourceLanguages = [
    ...new Set(
      ALL_VERIFIED_PUBLIC_REFERENCES.flatMap((reference) =>
        reference.language ? [reference.language] : [],
      ),
    ),
  ].sort();
  const filterCount =
    equipment.length +
    props.length +
    [duration, level, bodyFocus, language, verification].filter((item) => item !== 'all').length +
    Number(ownedOnly) +
    Number(region !== 'all') +
    Number(Boolean(search.trim()));
  const references = ALL_VERIFIED_PUBLIC_REFERENCES.filter((reference) => {
    if (region !== 'all' && reference.region !== region) return false;
    if (verification === 'official' && reference.region !== 'global') return false;
    if (verification === 'partial' && reference.verificationStatus !== 'partial-playback-checked')
      return false;
    if (verification === 'candidate' && reference.verificationStatus !== 'korean-candidate')
      return false;
    if (
      !matchesLibraryEquipment(reference, {
        equipment,
        props,
        ownedOnly,
        ownedEquipment,
        ownedProps,
      })
    )
      return false;
    if (duration === 'unknown' && reference.videoDurationSeconds !== null) return false;
    if (!['all', 'unknown'].includes(duration)) {
      if (reference.videoDurationSeconds === null) return false;
      if (duration === 'short' && reference.videoDurationSeconds > 1200) return false;
      if (
        duration === 'medium' &&
        (reference.videoDurationSeconds <= 1200 || reference.videoDurationSeconds > 2700)
      )
        return false;
      if (duration === 'long' && reference.videoDurationSeconds <= 2700) return false;
    }
    if (level === 'unknown' && reference.levelLabel !== null) return false;
    if (!['all', 'unknown'].includes(level) && reference.levelLabel !== level) return false;
    if (bodyFocus === 'unknown' && reference.bodyFocus.length > 0) return false;
    if (!['all', 'unknown'].includes(bodyFocus) && !reference.bodyFocus.includes(bodyFocus))
      return false;
    if (language !== 'all' && reference.language !== language) return false;
    const fields = [
      reference.id,
      reference.title,
      reference.originalTitle || '',
      reference.sourceName,
      reference.language,
      reference.levelLabel || '',
      ...reference.bodyFocus,
      ...reference.requiredEquipment,
      ...reference.requiredEquipment.map(equipmentLabel),
      ...reference.requiredProps,
      ...reference.requiredProps.map(propLabel),
    ];
    return matchesDiscoverySearch(fields, search);
  }).sort((a, b) => Number(a.region !== 'kr') - Number(b.region !== 'kr'));
  const sourceSignature = JSON.stringify({
    search,
    region,
    equipment,
    props,
    duration,
    level,
    bodyFocus,
    language,
    ownedOnly,
    verification,
    ownedEquipment,
    ownedProps,
  });
  const sourceVisibleCount = sourceVisible.signature === sourceSignature ? sourceVisible.limit : 6;
  if (ALL_VERIFIED_PUBLIC_REFERENCES.length === 0) return null;
  return (
    <section className="verified-reference-section" aria-labelledby="verified-reference-heading">
      <header className="verified-reference-header">
        <div>
          <span className="eyebrow">
            공개 참고 모음
          </span>
          <h2 id="verified-reference-heading">
            공개 참고 자료와 국내 후보 <span>{ALL_VERIFIED_PUBLIC_REFERENCES.length}</span>
          </h2>
          <p>
            해외 동작 참조 {SOURCE_CATALOG_SUMMARY.overseasMovementReferences}건 · 시리즈{' '}
            {SOURCE_CATALOG_SUMMARY.overseasSeriesReferences}건 · 확장 공식 교본{' '}
            {EXPANDED_OFFICIAL_REFERENCES.length}건 · 국내 후보{' '}
            {SOURCE_CATALOG_SUMMARY.koreanCandidates}건
          </p>
        </div>
        <span className="verified-reference-use">
          <ExternalLink size={13} /> 원문 링크로 참조
        </span>
      </header>
      <p className="verified-reference-disclaimer">
        <Info size={14} />
        공식 출처 확인과 운동 검수는 다릅니다. 전체 영상 검수 0건, 전문 강사 승인 0건이며 모든 참고
        자료는 자동 추천에서 제외합니다.
      </p>
      <div className="verified-reference-summary">
        <span>공식 출처 확인 21</span>
        <span>부분 관찰 동작 3 · 영상 2</span>
        <span>국내 후보 9</span>
        <span>전문가 승인 0</span>
      </div>
      <details className="source-review-queue">
        <summary>
          <span>전문가 검수 대기 30건</span>
          <ChevronDown size={14} />
        </summary>
        <p>
          원본 재생, 기구·소도구, 난이도와 주의 사항을 강사가 검토한 후 직접 기록하세요. 국내 후보의
          부위는 이름에 따른 미검토 태그입니다. 시리즈는 개별 동작으로 자동 편성하지 않습니다.
        </p>
        <a href={reviewQueueCsvUrl} download="pilates-source-review-queue.csv">
          <FileText size={14} /> 검수 대기표 받기 (CSV)
        </a>
      </details>
      <div className="verified-reference-controls">
        <label className="verified-reference-search">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">공개 참고 자료 검색</span>
          <input
            type="search"
            aria-label="공개 참고 자료 검색"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="채널·영상·기구·부위 검색"
          />
          {search && (
            <PfButton
              variant="icon"
              onClick={() => setSearch('')}
              aria-label="공개 자료 검색어 지우기"
            >
              <X size={14} />
            </PfButton>
          )}
        </label>
        <div className="verified-reference-regions" role="group" aria-label="공개 참고 자료 지역">
          {(
            [
              { key: 'all', label: '전체' },
              { key: 'kr', label: '국내' },
              { key: 'global', label: '해외' },
            ] as const
          ).map((option) => (
            <button
              type="button"
              key={option.key}
              aria-pressed={region === option.key}
              className={region === option.key ? 'selected' : ''}
              onClick={() => setRegion(option.key)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <details className="verified-reference-filter-details">
        <summary>
          <span>
            <SlidersHorizontal size={14} /> 기구·소도구·시간·난이도·부위·언어 필터
            {filterCount > 0 && <b>{filterCount}</b>}
          </span>
          <ChevronDown size={14} />
        </summary>
        <RequirementFilters
          equipment={equipment}
          props={props}
          onEquipmentChange={setEquipment}
          onPropsChange={setProps}
        />
        <div className="verified-reference-selects">
          <label className="form-field">
            <span>원본 영상 길이 · 수업 시간과 별개</span>
            <select value={duration} onChange={(event) => setDuration(event.target.value)}>
              <option value="all">전체 원본 길이</option>
              <option value="short">20분 이하</option>
              <option value="medium">20분 초과–45분</option>
              <option value="long">45분 초과</option>
              <option value="unknown">길이 미확인</option>
            </select>
          </label>
          <label className="form-field">
            <span>출처가 표기한 난이도</span>
            <select value={level} onChange={(event) => setLevel(event.target.value)}>
              <option value="all">전체 난이도</option>
              {sourceLevels.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              <option value="unknown">난이도 미표기</option>
            </select>
          </label>
          <label className="form-field">
            <span>부위 · 국내 후보는 임시 태그</span>
            <select value={bodyFocus} onChange={(event) => setBodyFocus(event.target.value)}>
              <option value="all">전체 집중 부위</option>
              {sourceBodies.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              <option value="unknown">부위 미확인</option>
            </select>
          </label>
          <label className="form-field">
            <span>언어</span>
            <select value={language} onChange={(event) => setLanguage(event.target.value)}>
              <option value="all">전체 언어</option>
              {sourceLanguages.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>확인 범위</span>
            <select value={verification} onChange={(event) => setVerification(event.target.value)}>
              <option value="all">전체 확인 상태</option>
              <option value="official">공식 출처 확인 · 21건</option>
              <option value="partial">영상 부분 확인 · 3건</option>
              <option value="candidate">국내 후보 · 9건</option>
            </select>
          </label>
        </div>
      </details>
      <div className="verified-reference-result-row">
        <label>
          <input
            type="checkbox"
            checked={ownedOnly}
            onChange={(event) => setOwnedOnly(event.target.checked)}
          />{' '}
          내 보유 기구·소도구로 모두 가능한 자료만
        </label>
        <p>
          <strong>{references.length}</strong> / {ALL_VERIFIED_PUBLIC_REFERENCES.length}개 출처
        </p>
        {filterCount > 0 && (
          <button type="button" className="btn-ghost" onClick={reset}>
            조건 초기화 <X size={12} />
          </button>
        )}
      </div>
      {ownedOnly && (
        <p className="verified-reference-owned-note">
          요구 조건이 미확인인 자료는 제외합니다. ‘내 보유 장비 설정’에서 기구와 소도구를 추가할 수
          있어요.
        </p>
      )}
      <div className="verified-reference-grid">
        {references.slice(0, sourceVisibleCount).map((reference) => (
          <VerifiedReferenceCard
            reference={reference}
            key={reference.id}
            onCreateNote={onCreateNote}
          />
        ))}
      </div>
      {references.length > sourceVisibleCount && (
        <div className="library-load-more">
          <p>
            {Math.min(sourceVisibleCount, references.length)} / {references.length}개 참고 자료
          </p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() =>
              setSourceVisible({
                signature: sourceSignature,
                limit: sourceVisibleCount + 6,
              })
            }
          >
            공개 자료 더 보기 <Plus size={14} />
          </button>
        </div>
      )}
      {references.length === 0 && (
        <div className="verified-reference-empty" role="status" aria-live="polite">
          <Search size={22} aria-hidden="true" />
          <p>조건에 맞는 공개 참고 자료가 없어요.</p>
          {(search.trim() || filterCount > 0) && (
            <p className="library-empty-context">
              {search.trim() ? `‘${search.trim()}’ 검색어` : ''}
              {search.trim() && filterCount > Number(Boolean(search.trim())) ? ' · ' : ''}
              {filterCount > Number(Boolean(search.trim()))
                ? `필터 ${filterCount - Number(Boolean(search.trim()))}개 적용 중`
                : ''}
            </p>
          )}
          <div className="verified-reference-empty-actions">
            {search.trim() && (
              <button type="button" className="btn-secondary" onClick={() => setSearch('')}>
                검색어 지우기
              </button>
            )}
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setOwnedOnly(false);
                reset();
              }}
            >
              전체 참고 자료 보기
            </button>
          </div>
        </div>
      )}
      <p className="verified-reference-footer">
        해외 공식 원문 16개에서 참조 21건을 기록했습니다. 국내 후보 9건의 영상·언어·동작 품질은
        미확인입니다. 관찰 시점은 정확한 동작 구간이 아니며 다른 영상에 옮기지 않습니다.
      </p>
    </section>
  );
};

const CATALOG_APPARATUS_ORDER: readonly ApparatusType[] = [
  'mat',
  'reformer',
  'cadillac',
  'chair',
  'barrel',
];

const CATALOG_APPARATUS_FILTERS = CATALOG_APPARATUS_ORDER.map((apparatus) => ({
  apparatus,
  ids: EQUIPMENT_OPTIONS.filter((item) => item.apparatusFamily === apparatus).map(
    (item) => item.id,
  ),
}));

type UnifiedAtlasScope = 'all' | 'demonstration' | '3d-precision' | 'atomic' | 'fusion' | 'programs';



function isPrecision3dExercise(exercise: PilatesExercise): boolean {
  if (!hasDirectExerciseArtwork(exercise)) return false;
  const { demo, illustrate } = teachingView(exercise);
  return demo === exercise && !illustrate;
}

function isAtomicExercise(exercise: PilatesExercise): boolean {
  const world = ALL_INTERNALIZED_BY_ID.get(exercise.id);
  return world ? world.tier === 'atomic' : true;
}

function isFusionExercise(exercise: PilatesExercise): boolean {
  return Boolean(WORLD_PILATES_BY_ID.get(exercise.id)?.schoolTag.startsWith('fusion-'));
}

interface AtlasCatalogCardState {
  inSequence: boolean;
  orderNumber?: number;
  note?: string;
}

interface AtlasEverydayCatalogProps {
  exercises: readonly PilatesExercise[];
  allUnifiedExercises: readonly PilatesExercise[];
  unifiedScope: UnifiedAtlasScope;
  precision3dCount: number;
  atomicCount: number;
  fusionCount: number;
  programCount: number;
  resultCount: number;
  matchCount: number;
  variations: ReadonlyMap<string, readonly PilatesExercise[]>;
  filterKey: string;
  totalCount: number;
  search: string;
  equipment: readonly string[];
  level: string;
  duration: string;
  favoritesOnly: boolean;
  activeFilters: readonly { key: string; label: string; onClear: () => void }[];
  ownedOnly: boolean;
  selectedCount: number;
  plannedMinutes: number;
  addedId: string | null;
  feedback: { success: boolean; message: string } | null;
  brokenPhotoIds: Readonly<Record<string, boolean>>;
  searchRef: React.RefObject<HTMLInputElement | null>;
  gridRef: React.RefObject<HTMLDivElement | null>;
  onSearch: (value: string) => void;
  onSelectUnifiedScope: (scope: UnifiedAtlasScope) => void;
  onApplyProgramWeek1: (program: MultiWeekProgram) => void;
  onSelectEquipment: (ids: string[]) => void;
  onSelectLevel: (level: string) => void;
  onSelectDuration: (duration: string) => void;
  onToggleOwned: () => void;
  onToggleFavorites: () => void;
  onClearSearch: () => void;
  onReset: () => void;
  expandedSearchCount: number;
  onShowAll: (keepSearch?: boolean) => void;
  onOpenTools: (filters?: boolean) => void;
  onReturnToClass: () => void;
  onOpenDetails: (exercise: PilatesExercise) => void;
  onAdd: (exercise: PilatesExercise) => void;
  onToggleFavorite: (exercise: PilatesExercise) => void;
  onPhotoError: (id: string) => void;
  onLoadMore: (focus?: boolean) => void;
  getCardState: (exercise: PilatesExercise) => AtlasCatalogCardState;
  soaTier?: string;
  soaElapsedMs?: number;
}

const ATLAS_UNSLOP_CSS = `
.flow-atlas.flow-atlas--unslop {
  --atlas-ink: #1f1b16;
  --atlas-secondary: #4e473e;
  --atlas-muted: #585046;
  --atlas-line: rgba(31, 27, 22, 0.10);
  --atlas-green: #355441;
  --atlas-green-dark: #2b4736;
  --atlas-soft: #f3f1ea;
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  min-width: 0;
  max-width: 1320px;
  margin: 0 auto;
  color: var(--atlas-ink);
}
.flow-atlas--unslop .flow-atlas__heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
  min-height: 44px;
}
.flow-atlas--unslop .flow-atlas__intro {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 6px 12px;
  min-width: 0;
}
.flow-atlas--unslop h1 {
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.25;
  color: var(--atlas-ink);
  word-break: keep-all;
}
.flow-atlas--unslop .flow-atlas__subcopy {
  color: var(--atlas-muted);
  font-size: 13px;
  font-weight: 400;
  line-height: 1.45;
  word-break: keep-all;
  font-variant-numeric: tabular-nums;
}
.flow-atlas--unslop .flow-atlas__button,
.flow-atlas__tools-return {
  min-height: 44px;
  padding: 8px 14px;
  border-radius: 10px;
  border: 1px solid var(--atlas-line);
  background: #ffffff;
  color: var(--atlas-ink);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.3;
  word-break: keep-all;
  font-variant-numeric: tabular-nums;
  transition: background-color 150ms cubic-bezier(0.22, 1, 0.36, 1), border-color 150ms cubic-bezier(0.22, 1, 0.36, 1), color 150ms cubic-bezier(0.22, 1, 0.36, 1), transform 150ms cubic-bezier(0.22, 1, 0.36, 1);
}
.flow-atlas--unslop .flow-atlas__button:enabled:active {
  transform: scale(0.98);
}
.flow-atlas--unslop .flow-atlas__button--quiet:hover {
  background: #f5f4ee;
  border-color: rgba(53, 84, 65, 0.22);
}
.flow-atlas--unslop .flow-atlas__button--add {
  background: var(--atlas-green);
  border-color: var(--atlas-green);
  color: #ffffff;
}
.flow-atlas--unslop .flow-atlas__card-actions .flow-atlas__button--add {
  background: #f3f0e8;
  border-color: rgba(31, 27, 22, 0.12);
  color: var(--atlas-ink);
}
@media (hover: hover) {
  .flow-atlas--unslop .flow-atlas__card:hover .flow-atlas__card-actions .flow-atlas__button--add:not(.is-added),
  .flow-atlas--unslop .flow-atlas__card-actions .flow-atlas__button--add:not(.is-added):hover {
    background: var(--atlas-green);
    border-color: var(--atlas-green);
    color: #ffffff;
  }
}
.flow-atlas--unslop .flow-atlas__card-actions .flow-atlas__button--add:not(.is-added):focus-visible {
  background: var(--atlas-green);
  border-color: var(--atlas-green);
  color: #ffffff;
}
.flow-atlas--unslop .flow-atlas__button--add:hover {
  background: var(--atlas-green-dark);
  border-color: var(--atlas-green-dark);
}
.flow-atlas--unslop .flow-atlas__button--add.is-added,
.flow-atlas--unslop .flow-atlas__card-actions .flow-atlas__button--add.is-added {
  background: #eef3ed;
  border-color: rgba(53, 84, 65, 0.24);
  color: var(--atlas-green);
}
.flow-atlas--unslop .flow-atlas__search-panel {
  padding: 12px;
  border: 1px solid var(--atlas-line);
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.flow-atlas--unslop .flow-atlas__toolbar-main {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.flow-atlas--unslop .flow-atlas__toolbar-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  min-width: 0;
}
.flow-atlas--unslop .flow-atlas__search-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 300px;
  min-width: 0;
}
.flow-atlas--unslop .flow-atlas__search {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 44px;
  padding: 0 12px;
  border: 1px solid rgba(53, 84, 65, 0.14);
  border-radius: 10px;
  background: #faf9f5;
  color: var(--atlas-muted);
}
.flow-atlas--unslop .flow-atlas__search input {
  height: 42px;
  font-size: 14px;
  color: var(--atlas-ink);
}
.flow-atlas--unslop .flow-atlas__icon-button {
  width: 44px;
  min-width: 44px;
  min-height: 44px;
  margin-right: -8px;
  border-radius: 10px;
}
.flow-atlas--unslop .flow-atlas__browse-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 0;
  flex: 0 1 auto;
  min-width: 0;
}
.flow-atlas--unslop .flow-atlas__chips {
  display: flex;
  flex-wrap: nowrap;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x proximity;
  scrollbar-width: none;
  gap: 6px;
  min-width: 0;
  padding-bottom: 2px;
}
.flow-atlas--unslop .flow-atlas__chips::-webkit-scrollbar,
.flow-atlas--unslop .flow-atlas__scope-row::-webkit-scrollbar {
  display: none;
}
.flow-atlas--unslop .flow-atlas__chips button,
.flow-atlas--unslop .flow-atlas__favorites {
  flex: 0 0 auto;
  scroll-snap-align: start;
  min-height: 44px;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
  color: var(--atlas-secondary);
  white-space: nowrap;
  word-break: keep-all;
  font-variant-numeric: tabular-nums;
  transition: background-color 150ms cubic-bezier(0.22, 1, 0.36, 1), color 150ms cubic-bezier(0.22, 1, 0.36, 1), border-color 150ms cubic-bezier(0.22, 1, 0.36, 1), transform 150ms cubic-bezier(0.22, 1, 0.36, 1);
}
.flow-atlas--unslop .flow-atlas__chips button:active,
.flow-atlas--unslop .flow-atlas__favorites:active,
.flow-atlas--unslop .flow-atlas__scope-chip:active {
  transform: scale(0.98);
}
.flow-atlas--unslop .flow-atlas__chips button[aria-pressed='true'] {
  background: var(--atlas-green);
  color: #ffffff;
}
.flow-atlas--unslop .flow-atlas__scope-row {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x proximity;
  scrollbar-width: none;
  padding: 2px 0;
  min-width: 0;
}
.flow-atlas--unslop .flow-atlas__scope-chip {
  flex: 0 0 auto;
  scroll-snap-align: start;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  padding: 8px 13px;
  border-radius: 10px;
  border: 1px solid rgba(31, 27, 22, 0.12);
  background: #faf8f4;
  color: var(--atlas-secondary);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
  word-break: keep-all;
  font-variant-numeric: tabular-nums;
  transition: background-color 150ms cubic-bezier(0.22, 1, 0.36, 1), border-color 150ms cubic-bezier(0.22, 1, 0.36, 1), color 150ms cubic-bezier(0.22, 1, 0.36, 1), transform 150ms cubic-bezier(0.22, 1, 0.36, 1);
}
.flow-atlas--unslop .flow-atlas__scope-chip:hover {
  border-color: var(--atlas-green);
  color: var(--atlas-ink);
  background: #f3f5ee;
}
.flow-atlas--unslop .flow-atlas__scope-chip[aria-pressed='true'] {
  background: var(--atlas-green);
  border-color: var(--atlas-green);
  color: #ffffff;
}
.flow-atlas--unslop .flow-atlas__count {
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 6px;
  background: var(--atlas-soft);
  font-size: 13px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.flow-atlas--unslop .flow-atlas__inline-filters {
  margin-top: 2px;
  padding-top: 10px;
}
.flow-atlas--unslop .flow-atlas__active-filters {
  margin-top: 0;
  gap: 6px;
}
.flow-atlas--unslop .flow-atlas__active-filters button {
  min-height: 44px;
  padding: 6px 12px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 400;
}
.flow-atlas--unslop .flow-atlas__results-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 0;
  min-height: 44px;
  font-variant-numeric: tabular-nums;
}
.flow-atlas--unslop .flow-atlas__results-bar > p {
  font-size: 13px;
  line-height: 1.45;
  color: var(--atlas-secondary);
  word-break: keep-all;
}
.flow-atlas--unslop .flow-atlas__results-bar strong {
  font-size: 15px;
  font-weight: 600;
  color: var(--atlas-ink);
}
.flow-atlas--unslop .flow-atlas__results-bar p > span {
  display: inline;
  margin-left: 8px;
  color: var(--atlas-muted);
  font-size: 13px;
}
.flow-atlas--unslop .flow-atlas__class-link {
  min-height: 44px;
  padding: 8px 14px;
  border-radius: 10px;
  border: 1px solid rgba(53, 84, 65, 0.16);
  background: #f2f5f0;
  color: var(--atlas-green);
  font-size: 13px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.flow-atlas--unslop .flow-atlas__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  align-items: stretch;
  gap: 16px;
  min-width: 0;
}
.flow-atlas--unslop .flow-atlas__card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid var(--atlas-line);
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  overflow: hidden;
  transition: border-color 150ms cubic-bezier(0.22, 1, 0.36, 1);
}
.flow-atlas--unslop .flow-atlas__card:hover {
  border-color: rgba(53, 84, 65, 0.28);
}
.flow-atlas--unslop .flow-atlas__card.is-in-sequence {
  border-color: rgba(53, 84, 65, 0.42);
}
.flow-atlas--unslop .flow-atlas__art-wrap {
  position: relative;
  min-width: 0;
  aspect-ratio: 16 / 9.5;
  background: #f4f2ea;
  border-bottom: 1px solid rgba(53, 84, 65, 0.08);
}
.flow-atlas--unslop .flow-atlas__art {
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  overflow: hidden;
}
.flow-atlas--unslop .flow-atlas__art > img,
.flow-atlas--unslop .flow-atlas__art .exercise-motion-artwork {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.flow-atlas--unslop .flow-atlas__art .exercise-motion-artwork img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.flow-atlas--unslop .flow-atlas__favorite-button {
  top: 8px;
  right: 8px;
  width: 44px;
  height: 44px;
  border-radius: 10px;
  border: 1px solid rgba(53, 84, 65, 0.12);
  background: rgba(255, 255, 255, 0.94);
  color: var(--atlas-muted);
}
.flow-atlas--unslop .flow-atlas__favorite-button[aria-pressed='true'] {
  color: #a8553a;
  border-color: rgba(168, 85, 58, 0.24);
  background: #ffffff;
}
.flow-atlas--unslop .flow-atlas__added-marker {
  bottom: 8px;
  left: 8px;
  padding: 3px 8px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(53, 84, 65, 0.16);
  color: var(--atlas-green);
  font-size: 13px;
  font-weight: 500;
}
.flow-atlas--unslop .flow-atlas__card-content {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  padding: 12px 12px 8px;
}
.flow-atlas--unslop .flow-atlas__card-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.flow-atlas--unslop .flow-atlas__card-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 6px;
  min-width: 0;
  color: var(--atlas-muted);
  font-size: 13px;
  font-weight: 400;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
}
.flow-atlas--unslop .flow-atlas__card-meta > span + span::before {
  content: '·';
  margin-right: 5px;
  color: #b0b8b2;
}
.flow-atlas--unslop .flow-atlas__origin-tag {
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
}
.flow-atlas--unslop .flow-atlas__origin-tag::before {
  content: none !important;
  margin-right: 0 !important;
}
.flow-atlas--unslop .flow-atlas__origin-tag.is-3d {
  background: #edf4ef;
  color: #244835;
}
.flow-atlas--unslop .flow-atlas__origin-tag.is-fusion {
  background: #f3ede4;
  color: #634922;
}
.flow-atlas--unslop .flow-atlas__preview-affordance {
  flex: 0 0 auto;
  color: var(--atlas-muted);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.35;
  white-space: nowrap;
  transition: color 150ms cubic-bezier(0.22, 1, 0.36, 1);
}
.flow-atlas--unslop .flow-atlas__preview:hover .flow-atlas__preview-affordance {
  color: var(--atlas-green);
}
.flow-atlas--unslop .flow-atlas__card h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: -0.01em;
  color: var(--atlas-ink);
}
.flow-atlas--unslop .flow-atlas__card h2 button {
  min-height: 44px;
  display: flex;
  align-items: center;
  padding: 0;
  white-space: normal;
  word-break: keep-all;
}
.flow-atlas--unslop .flow-atlas__quiet-caption {
  margin: 0;
  min-height: 18px;
  color: var(--atlas-muted);
  font-size: 13px;
  font-weight: 400;
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-variant-numeric: tabular-nums;
}
.flow-atlas--unslop .flow-atlas__quiet-note {
  color: var(--atlas-muted);
}
.flow-atlas--unslop .flow-atlas__card-footer {
  margin-top: auto;
  padding: 0 12px 12px;
}
.flow-atlas--unslop .flow-atlas__card-actions button {
  width: 100%;
  min-height: 44px;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
}
.flow-atlas--unslop .flow-atlas__program-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  min-width: 0;
}
.flow-atlas--unslop .flow-atlas__program-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  border-radius: 16px;
  border: 1px solid var(--atlas-line);
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
  min-width: 0;
  transition: border-color 150ms cubic-bezier(0.22, 1, 0.36, 1);
}
.flow-atlas--unslop .flow-atlas__program-card:hover {
  border-color: rgba(53, 84, 65, 0.3);
}
.flow-atlas--unslop .flow-atlas__program-card h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--atlas-ink);
  word-break: keep-all;
}
.flow-atlas--unslop .flow-atlas__program-sub {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--atlas-secondary);
  word-break: keep-all;
}
.flow-atlas--unslop .flow-atlas__program-weeks {
  margin: 0;
  padding: 10px 12px 10px 26px;
  border-radius: 10px;
  background: #faf8f4;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
  line-height: 1.45;
  color: var(--atlas-secondary);
  font-variant-numeric: tabular-nums;
}
.flow-atlas--unslop .flow-atlas__program-weeks strong {
  font-weight: 600;
  color: var(--atlas-ink);
}
.flow-atlas--unslop .flow-atlas__program-cta {
  width: 100%;
  margin-top: auto;
  min-height: 44px;
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid var(--atlas-green);
  background: var(--atlas-green);
  color: #ffffff;
  font-size: 13px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: background-color 150ms cubic-bezier(0.22, 1, 0.36, 1), transform 150ms cubic-bezier(0.22, 1, 0.36, 1);
}
.flow-atlas--unslop .flow-atlas__program-cta:hover {
  background: var(--atlas-green-dark);
}
.flow-atlas--unslop .flow-atlas__program-cta:active {
  transform: scale(0.98);
}

@media (max-width: 1119px) {
  .flow-atlas--unslop .flow-atlas__toolbar-top {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  .flow-atlas--unslop .flow-atlas__search-row {
    flex: 1 1 auto;
  }
  .flow-atlas--unslop .flow-atlas__browse-row {
    justify-content: space-between;
    flex-wrap: nowrap;
  }
  .flow-atlas--unslop .flow-atlas__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .flow-atlas--unslop .flow-atlas__program-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 600px) and (max-width: 959px) {
  .flow-atlas--unslop .flow-atlas__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
}

@media (pointer: coarse), (max-width: 1023px) {
  .flow-atlas--unslop .flow-atlas__search input {
    font-size: 16px;
  }
}

@media (max-width: 599px) {
  .flow-atlas.flow-atlas--unslop {
    gap: 12px;
  }
  .flow-atlas--unslop .flow-atlas__heading {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .flow-atlas--unslop .flow-atlas__subcopy {
    display: none;
  }
  .flow-atlas--unslop .flow-atlas__search-panel {
    padding: 10px;
  }
  .flow-atlas--unslop .flow-atlas__search-row {
    flex-wrap: nowrap;
    gap: 8px;
  }
  .flow-atlas--unslop .flow-atlas__search {
    flex: 1 1 0;
    width: auto;
    padding-inline: 10px;
  }
  .flow-atlas--unslop .flow-atlas__filter-toggle {
    flex: 0 0 auto;
    padding-inline: 10px;
  }
  .flow-atlas--unslop .flow-atlas__browse-row {
    gap: 6px;
  }
  .flow-atlas--unslop .flow-atlas__grid,
  .flow-atlas--unslop .flow-atlas__program-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .flow-atlas--unslop .flow-atlas__button,
  .flow-atlas--unslop .flow-atlas__chips button,
  .flow-atlas--unslop .flow-atlas__favorites,
  .flow-atlas--unslop .flow-atlas__scope-chip,
  .flow-atlas--unslop .flow-atlas__program-cta {
    transition: none !important;
    transform: none !important;
  }
}
`;

const AtlasEverydayCatalog: React.FC<AtlasEverydayCatalogProps> = ({
  exercises,
  allUnifiedExercises,
  unifiedScope,
  precision3dCount,
  atomicCount,
  fusionCount,
  programCount,
  resultCount,
  matchCount,
  variations,
  filterKey,
  totalCount,
  search,
  equipment,
  level,
  duration,
  favoritesOnly,
  activeFilters,
  ownedOnly,
  selectedCount,
  plannedMinutes,
  addedId,
  feedback,
  brokenPhotoIds,
  searchRef,
  gridRef,
  onSearch,
  onSelectUnifiedScope,
  onApplyProgramWeek1,
  onSelectEquipment,
  onSelectLevel,
  onSelectDuration,
  onToggleOwned,
  onToggleFavorites,
  onClearSearch,
  onReset,
  expandedSearchCount,
  onShowAll,
  onOpenTools,
  onReturnToClass,
  onOpenDetails,
  onAdd,
  onToggleFavorite,
  onPhotoError,
  onLoadMore,
  getCardState,
  soaTier,
  soaElapsedMs,
}) => {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [quickModal, setQuickModal] = useState<
    null | 'mastery' | 'fundamentals' | 'nfc' | 'ai-coach' | 'specialty'
  >(null);
  const [aiCoachTarget, setAiCoachTarget] = useState<PilatesExercise | null>(null);
  const [choice, setChoice] = useState<{ filterKey: string; byId: Record<string, string> }>({
    filterKey, byId: {},
  });
  const selectedById = choice.filterKey === filterKey ? choice.byId : {};
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (
      unifiedScope === 'programs' ||
      resultCount <= exercises.length ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return;
    }
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          onLoadMore(false);
        }
      },
      { rootMargin: '220px 0px' },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [unifiedScope, resultCount, exercises.length, onLoadMore]);
  const selectedApparatus = CATALOG_APPARATUS_FILTERS.find(
    ({ ids }) => ids.length === equipment.length && ids.every((id) => equipment.includes(id)),
  );
  const extraFilters = activeFilters.filter(
    (chip) =>
      chip.key !== 'search' &&
      !(selectedApparatus && chip.key.startsWith('eq-')) &&
      !(filtersOpen && (chip.key === 'level' || chip.key === 'duration')),
  );
  const closeFilters = () => {
    setFiltersOpen(false);
    filterButtonRef.current?.focus();
  };

  const filteredPrograms = useMemo(() => {
    return CURATED_MULTI_WEEK_PROGRAMS.filter((program) => {
      if (selectedApparatus && !program.apparatus.includes(selectedApparatus.apparatus)) {
        return false;
      }
      if (level !== 'all' && program.level !== level) {
        return false;
      }
      return matchesDiscoverySearch(
        [program.titleKo, ...program.apparatus.map((app) => APPARATUS_LABELS[app].ko)],
        search,
        [program.subtitleKo, ...program.weeks.map((week) => week.themeKo)],
      );
    });
  }, [search, selectedApparatus, level]);

  const scopeOptions: readonly {
    readonly id: UnifiedAtlasScope;
    readonly testId: string;
    readonly label: string;
  }[] = [
    {
      id: 'all',
      testId: 'atlas-scope-all',
      label: `전체 ${totalCount.toLocaleString('ko-KR')}`,
    },
    {
      id: 'demonstration',
      testId: 'atlas-scope-demo',
      label: `전용 3D 시범 ${allUnifiedExercises.filter(hasOwnMotion).length.toLocaleString('ko-KR')}`,
    },
    {
      id: '3d-precision',
      testId: 'atlas-scope-3d',
      label: `단계별 그림 ${precision3dCount.toLocaleString('ko-KR')}`,
    },
    {
      id: 'atomic',
      testId: 'atlas-scope-atomic',
      label: `대표 동작 ${atomicCount.toLocaleString('ko-KR')}`,
    },
    {
      id: 'fusion',
      testId: 'atlas-scope-fusion',
      label: `바레·기능성 운동 ${fusionCount.toLocaleString('ko-KR')}`,
    },
    {
      id: 'programs',
      testId: 'atlas-scope-programs',
      label: `4·8주 프로그램 ${programCount}`,
    },
  ];

  const scopeLabel = scopeOptions.find((option) => option.id === unifiedScope)?.label;
  const activeCount = activeFilters.filter((chip) => chip.key !== "search" && !chip.key.startsWith("eq-")).length + Number(ownedOnly) + Number(unifiedScope !== 'all');

  return (
    <section className="flow-atlas flow-atlas--unslop" aria-labelledby="workspace-main-heading">
      <style>{ATLAS_UNSLOP_CSS}</style>
      <MovementWorkspaceCover
        title="동작 라이브러리"
        description="동작을 골라 수업에 담기"
        apparatus={selectedApparatus?.apparatus ?? 'mat'}
      >
        <button
          className="flow-atlas__button flow-atlas__button--quiet"
          type="button"
          data-testid="atlas-open-ai-coach-btn"
          onClick={() => {
            setAiCoachTarget(exercises[0] ?? allUnifiedExercises[0] ?? null);
            setQuickModal('ai-coach');
          }}
        >
          <Activity size={16} strokeWidth={1.5} aria-hidden="true" />
          <span>카메라 분석</span>
        </button>

        <details
          className="atlas-resource-menu"
          name="atelier-menu"
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.currentTarget.open = false;
            event.currentTarget.querySelector('summary')?.focus();
          }}
        >
          <summary aria-label="연습 도구와 자료 더보기" title="연습 도구와 자료 더보기">
            <MoreHorizontal size={20} aria-hidden="true" />
          </summary>
          <nav
            className="pf-smart-tools-rail pf-atlas-quick-hub"
            aria-label="연습 도구와 자료"
            data-testid="atlas-quick-hub"
            onClick={(event) => { if ((event.target as HTMLElement).closest("button")) event.currentTarget.closest("details")?.removeAttribute("open"); }}
          >
        <button
          className="flow-atlas__button flow-atlas__button--quiet"
          type="button"
          data-testid="atlas-open-specialty-btn"
          onClick={() => setQuickModal('specialty')}
        >
          <Layers size={16} strokeWidth={1.5} aria-hidden="true" />
          <span>분야별 동작 찾기</span>
        </button>
        <button
          className="flow-atlas__button flow-atlas__button--quiet"
          type="button"
          onClick={() => onOpenTools()}
        >
          <SlidersHorizontal size={16} strokeWidth={1.5} aria-hidden="true" /> 자료와 고급 도구
        </button>
            <button
              type="button"
              className={`pf-smart-tool-pill ${unifiedScope === 'programs' ? 'is-accent' : ''}`}
              data-testid="atlas-open-programs-btn"
              aria-pressed={unifiedScope === 'programs'}
              onClick={(event) => {
                const menu = event.currentTarget.closest('details');
                if (menu) menu.open = false;
                onSelectUnifiedScope(unifiedScope === 'programs' ? 'all' : 'programs');
                searchRef.current?.focus();
              }}
            >
              <CalendarDays size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>4·8주 프로그램 {programCount}종</span>
            </button>
            <button
              type="button"
              className="pf-smart-tool-pill"
              data-testid="atlas-open-mastery-btn"
              onClick={() => setQuickModal('mastery')}
            >
              <GraduationCap size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>동작 연습</span>
            </button>
            <button
              type="button"
              className="pf-smart-tool-pill"
              data-testid="atlas-open-fundamentals-btn"
              onClick={() => setQuickModal('fundamentals')}
            >
              <BookOpen size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>필라테스 기초 원리</span>
            </button>
            <button
              type="button"
              className="pf-smart-tool-pill"
              data-testid="atlas-open-nfc-tags-btn"
              onClick={() => setQuickModal('nfc')}
            >
              <Nfc size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>기구 NFC · QR</span>
            </button>
          </nav>
        </details>
      </MovementWorkspaceCover>

      <section className="flow-atlas__search-panel" aria-label="동작 검색과 필터">
        <div className="flow-atlas__toolbar-main">
          <div className="flow-atlas__toolbar-top">
            <div className="flow-atlas__search-row">
              <div className="flow-atlas__search" role="search" aria-label="동작 검색창">
                <Search size={16} strokeWidth={1.5} aria-hidden="true" />
                <label className="sr-only" htmlFor="flow-atlas-search">
                  동작 검색
                </label>
                <input
                  id="flow-atlas-search"
                  ref={searchRef}
                  type="search"
                  autoComplete="off"
                  value={search}
                  onChange={(event) => onSearch(event.target.value)}
                  placeholder="동작 이름이나 부위 검색"
                />
                {search ? (
                  <button
                    type="button"
                    className="flow-atlas__icon-button"
                    onClick={onClearSearch}
                    aria-label="검색어 지우기"
                  >
                    <X size={16} strokeWidth={1.5} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
              <button
                className="flow-atlas__button flow-atlas__button--quiet flow-atlas__filter-toggle"
                type="button"
                ref={filterButtonRef}
                aria-expanded={filtersOpen}
                aria-controls="flow-atlas-filters"
                onClick={() => setFiltersOpen((open) => !open)}
              >
                <SlidersHorizontal size={16} strokeWidth={1.5} aria-hidden="true" /> 필터
                {activeCount > 0 ? (
                  <span className="flow-atlas__count">{activeCount}</span>
                ) : null}
                <ChevronDown size={15} strokeWidth={1.5} aria-hidden="true" />
              </button>
              <button
                className="flow-atlas__favorites" aria-label="즐겨찾기" title="즐겨찾기"
                type="button"
                aria-pressed={favoritesOnly}
                onClick={onToggleFavorites}
              >
                <Heart
                  size={15}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  fill={favoritesOnly ? 'currentColor' : 'none'}
                />
                <span>즐겨찾기</span>
              </button>
            </div>
            <div className="flow-atlas__browse-row">
              <div className="flow-atlas__apparatus-picker" role="group" aria-label="기구 선택">
                <button
                  type="button"
                  aria-pressed={equipment.length === 0}
                  onClick={() => onSelectEquipment([])}
                >
                  <span className="flow-atlas__apparatus-visual" aria-hidden="true">
                    <LayoutGrid size={24} />
                  </span>
                  <span>전체</span>
                </button>
                {CATALOG_APPARATUS_FILTERS.map(({ apparatus, ids }) => {
                  const selected = selectedApparatus?.apparatus === apparatus;
                  return (
                    <button
                      key={apparatus}
                      type="button"
                      data-apparatus={apparatus}
                      aria-pressed={selected}
                      onClick={() => onSelectEquipment(selected ? [] : ids)}
                    >
                      <span className="flow-atlas__apparatus-visual" aria-hidden="true">
                        <EditorialApparatusImage apparatus={apparatus} preferPortrait eager alt="" />
                      </span>
                      <span aria-label={APPARATUS_LABELS[apparatus].ko}>{APPARATUS_LABELS[apparatus].short}</span>
                    </button>
                  );
                })}
              </div>

            </div>
          </div>


        </div>
        <div
          id="flow-atlas-filters"
          className="flow-atlas__inline-filters"
          role="group"
          aria-label="추가 검색 조건"
          hidden={!filtersOpen}
          onKeyDown={(event) => {
            if (isImeComposing(event) || event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            closeFilters();
          }}
        >
          <div
            className="flow-atlas__scope-row"
            role="group"
            aria-label="동작 범위 선택"
            data-testid="atlas-unified-scope-row"
          >
            {scopeOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                className="flow-atlas__scope-chip"
                data-testid={option.testId}
                aria-pressed={unifiedScope === option.id}
                onClick={() => onSelectUnifiedScope(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="flow-atlas__filter-fields">
          <div
            className="pf-difficulty-filter-row pf-atlas-difficulty-row"
            role="group"
            aria-label="난이도 빠른 선택"
            data-testid="atlas-difficulty-filter-row"
          >
            {DIFFICULTY_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`pf-difficulty-filter-chip ${level === opt.id ? 'is-active' : ''}`}
                aria-pressed={level === opt.id}
                onClick={() => onSelectLevel(opt.id)}
              >
                {opt.id === 'all' ? '전체 난이도' : opt.labelKo.split(' ')[0]}
              </button>
            ))}
          </div>
            <label>
              동작 시간
              <select value={duration} onChange={(event) => onSelectDuration(event.target.value)}>
                <option value="all">전체 시간</option>
                <option value="short">3분 이하</option>
                <option value="medium">3분 초과~5분</option>
                <option value="long">5분 초과</option>
              </select>
            </label>
            <label className="flow-atlas__owned-filter">
              <input type="checkbox" checked={ownedOnly} onChange={onToggleOwned} />내 보유 장비로
              가능한 동작만
            </label>
          </div>
          <div className="flow-atlas__filter-footer">
            <button
              type="button"
              className="flow-atlas__text-button"
              onClick={() => onOpenTools(true)}
            >
              자세·소도구 등 더 자세한 조건
              <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="flow-atlas__button flow-atlas__button--quiet"
              onClick={closeFilters}
            >
              결과 보기
            </button>
          </div>
        </div>
        {extraFilters.length > 0 || ownedOnly || unifiedScope !== 'all' ? (
          <div className="flow-atlas__active-filters" role="group" aria-label="적용된 검색·필터">
            {unifiedScope !== 'all' && (
              <button type="button" onClick={() => onSelectUnifiedScope('all')} aria-label={`${scopeLabel} 필터 해제`}>
                {scopeLabel} <X size={12} aria-hidden="true" />
              </button>
            )}
            {ownedOnly && !filtersOpen ? (
              <button
                type="button"
                onClick={() => {
                  onToggleOwned();
                  searchRef.current?.focus();
                }}
                aria-label="내 보유 장비 범위 필터 해제"
              >
                내 보유 장비 범위
                <X size={12} strokeWidth={1.5} aria-hidden="true" />
              </button>
            ) : null}
            {extraFilters.map((chip) => (
              <button
                type="button"
                key={chip.key}
                onClick={chip.onClear}
                aria-label={`${chip.label} 필터 해제`}
              >
                {chip.label}
                <X size={12} strokeWidth={1.5} aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              className="flow-atlas__reset"
                  onClick={() => ownedOnly ? onShowAll() : onReset()}
            >
              조건 초기화
            </button>
          </div>
        ) : null}
      </section>



      <div
        className="flow-atlas__results-bar"
        data-testid="atlas-results-summary"
        data-soa-tier={soaTier}
        data-soa-elapsed-ms={soaElapsedMs}
      >
        <p aria-live="polite">
          {unifiedScope === 'programs' ? (
            <><strong>{filteredPrograms.length}</strong>개 프로그램</>
          ) : (
            <>
              <strong>{resultCount.toLocaleString('ko-KR')}</strong>개 동작
              {matchCount > resultCount && <span>변형 포함 {matchCount.toLocaleString('ko-KR')}개</span>}
            </>
          )}
        </p>
        {selectedCount === 0 && <button type="button" className="flow-atlas__class-link" onClick={onReturnToClass}>
          수업 만들기 <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
        </button>}
      </div>

      <div
        className={`flow-atlas__feedback ${feedback?.success === false ? 'is-error' : ''}`}
        role={feedback?.success === false ? 'alert' : 'status'}
        aria-live={feedback?.success === false ? 'assertive' : 'polite'}
      >
        {feedback ? (
          <>
            {feedback.success ? (
              <Check size={16} strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Info size={16} strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>{feedback.message}</span>
          </>
        ) : null}
      </div>

      {unifiedScope === 'programs' ? (
        filteredPrograms.length > 0 ? (
          <div
            className="flow-atlas__program-grid"
            data-testid="atlas-unified-programs-grid"
          >
            {filteredPrograms.map((program) => {
              const diff = formatDifficultyMeta(program.level);
              const apparatusText =
                program.apparatus.length > 1
                  ? program.apparatus.map((app) => APPARATUS_LABELS[app].short).join(' + ')
                  : APPARATUS_LABELS[program.apparatus[0]].short;
              return (
                <article
                  key={program.id}
                  className="flow-atlas__program-card"
                  aria-label={`${program.titleKo} 프로그램`}
                  data-testid={`atlas-program-card-${program.id}`}
                >
                  <div className="flow-atlas__card-meta">
                    <span>
                      {apparatusText} · {program.durationWeeks}주 ({program.targetMinutesPerClass}분)
                    </span>
                    <span className={`pf-difficulty-badge is-${diff.tone}`}>{diff.fullLabel}</span>
                  </div>
                  <h2>{program.titleKo}</h2>
                  <p className="flow-atlas__program-sub">{program.subtitleKo}</p>
                  <ul className="flow-atlas__program-weeks">
                    {program.weeks.slice(0, 4).map((week) => (
                      <li key={week.weekNumber}>
                        <strong>{week.weekNumber}주차</strong> {week.themeKo}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="flow-atlas__program-cta"
                    data-testid={`atlas-apply-program-${program.id}`}
                    onClick={() => onApplyProgramWeek1(program)}
                  >
                    1주차 수업 만들기에 적용
                    <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="flow-atlas__empty" role="status">
            <Search size={28} strokeWidth={1.5} aria-hidden="true" />
            <h2>조건에 맞는 프로그램이 없어요.</h2>
            <p>선택한 기구·난이도 또는 검색어를 초기화하면 13개 커리큘럼을 모두 볼 수 있어요.</p>
            <div>
              <button
                className="flow-atlas__button flow-atlas__button--add"
                type="button"
                onClick={onReset}
              >
                조건 초기화
              </button>
            </div>
          </div>
        )
      ) : exercises.length > 0 ? (
        <div className="flow-atlas__grid" ref={gridRef}>
          {exercises.map((row) => {
            const options = variations.get(row.id);
            const exercise = options?.find(item => item.id === selectedById[row.id]) ?? row;
            const state = getCardState(exercise);
            const favorite = exercise.favoriteTag !== 'none';
            const idea = isMovementIdeaExercise(exercise) ? readMovementIdeaDraft(exercise) : null;
            const photo =
              idea?.photoDataUrl && !brokenPhotoIds[exercise.id] ? idea.photoDataUrl : null;
            const { demo, dedicated, illustrate, observe, setup } = teachingView(exercise);
            const base = demo !== exercise;
            const cue = illustrate ? '원리 그림' : base ? '기본 동작' : dedicated ? '3D' : '참고 자세';
            const previewLabel = idea
              ? photo ? '내 사진과 메모' : '내 동작 메모'
              : illustrate ? '움직임의 원리 그림'
              : base ? `기본 동작 시범 · ${demo.nameKo}`
              : isReferenceClass(exercise) ? '여러 동작을 담은 수업 영상'
              : dedicated ? '이 동작의 3D 시범'
              : '비슷한 동작의 3D 예시';
            const previewHintId = `flow-atlas-preview-${exercise.id}`;
            const shortTitle = setup && exercise.nameKo.startsWith(setup.name + ' ')
              ? exercise.nameKo.slice(setup.name.length + 1) : exercise.nameKo;
            return (
              <article
                className={`flow-atlas__card ${state.inSequence ? 'is-in-sequence' : ''}`}
                key={row.id}
                aria-label={`${exercise.nameKo} 동작`}
                data-exercise-id={exercise.id}
              >
                <div className="flow-atlas__preview">
                  <div className="flow-atlas__art-wrap">
                    <div
                      className="flow-atlas__art"
                      onClick={() => onOpenDetails(exercise)}
                    >
                      {photo ? (
                        <img
                          src={photo}
                          alt=""
                          loading="lazy"
                          onError={() => onPhotoError(exercise.id)}
                        />
                      ) : (
                        <ExerciseMotionArtwork exercise={exercise} hoverPreview />
                      )}
                        {!idea && <span className="pf-unified-card-preview-cue" aria-hidden="true">
                          {dedicated && <Play size={11} fill="currentColor" />} {observe && dedicated ? '시범' : cue}
                        </span>}
                    </div>
                    {state.inSequence ? (
                      <span className="flow-atlas__added-marker">
                        <Check size={12} strokeWidth={1.5} aria-hidden="true" /> 수업에 담김
                      </span>
                    ) : null}
                  </div>
                  <div className="flow-atlas__card-content">
                    <div className="flow-atlas__card-meta-row">
                      <p className="flow-atlas__card-meta">
                        <span>{setup?.name ?? APPARATUS_LABELS[exercise.apparatus].ko}</span>
                        <span
                          className={`pf-difficulty-badge is-${formatDifficultyMeta(exercise.level).tone}`}
                          aria-label={formatDifficultyMeta(exercise.level).ariaLabel}
                        >
                          {formatDifficultyMeta(exercise.level).labelKo}
                        </span>
                        <span>{formatPlannedMinutes(exercise.defaultDurationMin)}</span>

                      </p>
                    </div>
                    <h2>
                      <button
                        type="button"
                        className="flow-atlas__preview-button"
                        onClick={() => onOpenDetails(exercise)}
                        aria-label={`${exercise.nameKo} 미리보기`}
                        aria-describedby={previewHintId}
                      >
                        {shortTitle}
                        <ArrowUpRight size={17} aria-hidden="true" />
                      </button>
                    </h2>
                    <p className={idea || state.note ? "flow-atlas__quiet-caption" : "sr-only"}>
                      <span id={previewHintId} className={idea ? undefined : 'sr-only'}>
                        {previewLabel}
                      </span>

                      {state.note ? (
                        <span className="flow-atlas__quiet-note">{state.note}</span>
                      ) : null}
                    </p>
                  </div>
                </div>
                <div className="flow-atlas__card-footer">
                  <button
                    type="button"
                    className="flow-atlas__favorite-button"
                    aria-pressed={favorite}
                    aria-label={`${exercise.nameKo} 즐겨찾기 ${favorite ? '해제' : '추가'}`}
                    onClick={() => {
                      onToggleFavorite(exercise);
                      if (favoritesOnly && favorite) searchRef.current?.focus();
                    }}
                  >
                    <Heart
                      size={16}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      fill={favorite ? 'currentColor' : 'none'}
                    />
                  </button>
                  <div className="flow-atlas__card-actions" data-choices={options ? '' : undefined}>
                    {options && (
                      <label className="atlas-variation">
                        <span aria-hidden="true">{options.some(o => !o.id.includes('--')) ? '변형 ' + (options.length - 1) : '선택 ' + options.length}</span>
                        <ChevronDown size={14} aria-hidden />
                        <select
                          aria-label={row.nameKo + ' 동작 선택'}
                          value={exercise.id}
                          onChange={event => {
                            const id = event.currentTarget.value;
                            setChoice({ filterKey, byId: { ...selectedById, [row.id]: id } });
                          }}
                        >
                          {options.map(item => <option key={item.id} value={item.id}>{optionName(item)}</option>)}
                        </select>
                      </label>
                    )}
                    <button
                      type="button"
                      className={`flow-atlas__button flow-atlas__button--add ${state.inSequence ? 'is-added' : ''}`}
                      onClick={() => (state.inSequence ? onReturnToClass() : onAdd(exercise))}
                      aria-label={
                        state.inSequence
                          ? `${exercise.nameKo} 담긴 수업안 보기`
                          : `${exercise.nameKo} 수업안에 추가`
                      }
                    >
                      {addedId === exercise.id || state.inSequence ? (
                        <Check size={16} strokeWidth={1.5} aria-hidden="true" />
                      ) : (
                        <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
                      )}
                      {state.inSequence
                        ? '수업안 보기'
                        : addedId === exercise.id
                          ? '추가됨'
                          : '수업에 담기'}
                      {state.inSequence ? (
                        <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
                      ) : null}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="flow-atlas__empty" role="status">
          <Search size={28} strokeWidth={1.5} aria-hidden="true" />
          <h2>조건에 맞는 동작이 없어요.</h2>
              <p>
                {expandedSearchCount
                  ? `전체 목록에 ‘${search.trim()}’ 검색 결과가 ${expandedSearchCount.toLocaleString('ko-KR')}개 있어요.`
                  : search.trim() ? `‘${search.trim()}’ 대신 다른 이름으로 찾아보세요.` : '기구나 난이도 조건을 줄여 보세요.'}
              </p>
          <div>
            {search ? (
              <button
                className="flow-atlas__button flow-atlas__button--quiet"
                type="button"
                onClick={onClearSearch}
              >
                검색어 지우기
              </button>
            ) : null}
            <button
              className="flow-atlas__button flow-atlas__button--add"
              type="button"
                  onClick={() => onShowAll(expandedSearchCount > 0)}
                >
                  {expandedSearchCount ? '전체 목록에서 찾기' : '전체 동작 보기'}
            </button>
          </div>
        </div>
      )}

      {unifiedScope !== 'programs' && resultCount > exercises.length ? (
        <div className="flow-atlas__more">
          <div
            ref={loadMoreSentinelRef}
            data-testid="atlas-progressive-sentinel"
            aria-hidden="true"
            style={{ height: '1px', width: '100%' }}
          />
          <p style={{ fontVariantNumeric: 'tabular-nums' }}>
            {exercises.length.toLocaleString('ko-KR')} / {resultCount.toLocaleString('ko-KR')}개
          </p>
          <button
            type="button"
            className="flow-atlas__button flow-atlas__button--quiet"
            onClick={() => onLoadMore()}
          >
            동작 더 보기 <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {selectedCount > 0 ? (
        <div
          className="pf-atlas-sequence-dock"
          role="region"
          aria-label="현재 구성 중인 시퀀스 요약"
          data-testid="atlas-catalog-sequence-dock"
        >
          <div className="pf-atlas-sequence-dock__summary">
            <span className="pf-atlas-sequence-dock__dot" aria-hidden="true" />
            <strong>동작 {selectedCount}개 담김</strong>
            <span>예상 {formatPlannedMinutes(plannedMinutes)}</span>
          </div>
          <button
            type="button"
            className="pf-atlas-sequence-dock__cta"
            onClick={onReturnToClass}
          >
            <span>내 수업 순서 보기</span>
            <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div className="pf-atlas-fundamentals-wrap">
        <PilatesFundamentalsDrawer />
      </div>

      {quickModal === 'mastery' && (
        <LightDismissDialog
          open
          onClose={() => setQuickModal(null)}
          title="동작 연습"
          className="pf-smart-tool-dialog"
        >
          <MovementMasteryStudioPanel
            exercises={allUnifiedExercises}
            initialExerciseId={exercises[0]?.id ?? allUnifiedExercises[0]?.id}
          />
        </LightDismissDialog>
      )}

      {quickModal === 'fundamentals' && (
        <LightDismissDialog
          open
          onClose={() => setQuickModal(null)}
          title="필라테스 기초 원리 · 호흡 · 중립 골반 · 스프링 역학"
          className="pf-smart-tool-dialog"
        >
          <PilatesFundamentalsDrawer defaultOpen />
        </LightDismissDialog>
      )}

      {quickModal === 'nfc' && (
        <LightDismissDialog
          open
          onClose={() => setQuickModal(null)}
          title="기구 NFC · QR 태그 즉시 실행 & 듀얼 화면"
          className="pf-smart-tool-dialog"
        >
          <DualScreenNfcPanel
            activeApparatus={selectedApparatus?.apparatus ?? 'reformer'}
            snapshot={{
              sequenceTitle: '기구별 즉시 수업 실행',
              stepIndex: 0,
              totalSteps: Math.max(1, selectedCount),
              exerciseId: exercises[0]?.id ?? '',
              exerciseNameKo: exercises[0]?.nameKo ?? '리포머 풋워크',
              apparatus: selectedApparatus?.apparatus ?? 'reformer',
              springs: exercises[0]?.springs || '2R 1B',
              nextExerciseNameKo: exercises[1]?.nameKo ?? '다음 동작',
              nextSprings: exercises[1]?.springs || '1R 1B',
              cueLine: exercises[0]?.cues[0] ?? '편안한 호흡으로 척추 정렬을 준비합니다.',
              timerRemainingSec: 240,
              running: false,
              phaseLabelKo: '기구 준비',
            }}
          />
        </LightDismissDialog>
      )}

      {quickModal === 'ai-coach' && (
        <Suspense fallback={null}>
          <LazyRealTimeAiCoachDialog
            open
            onClose={() => setQuickModal(null)}
            initialExercise={aiCoachTarget ?? exercises[0] ?? allUnifiedExercises[0] ?? null}
          />
        </Suspense>
      )}

      {quickModal === 'specialty' && (
        <Suspense fallback={null}>
          <LazySpecialtyExplorerModal
            open
            onClose={() => setQuickModal(null)}
            onOpenExerciseDetail={(ex) => {
              setQuickModal(null);
              onOpenDetails(ex);
            }}
            onOpenAiCoachForExercise={(ex) => {
              setAiCoachTarget(ex);
              setQuickModal('ai-coach');
            }}
          />
        </Suspense>
      )}
    </section>
  );
};

export const ExerciseAtlasView: React.FC<ExerciseAtlasViewProps> = ({
  onOpenYouTubePreview,
  onOpenIdeaSheet,
  onOpenClipper,
  onOpenStudy,
  onOpenMotionDrafts,
  initialView = 'catalog',
}) => {
  const {
    exercises,
    ownedEquipment,
    ownedProps,
    exerciseBrowseScope,
    setExerciseBrowseScope,
    classGroups,
    historyLogs,
    activeTargetGroupId,
    setActiveTargetGroupId,
    activeApparatus,
    activeLevel,
    activeTargetMinutes,
    lastCriteria,
    draftCriteria,
    appendExerciseToSequence,
    setExerciseFavoriteTag,
    activeSequenceId,
    activeSteps,
    setActiveTab,
    reformerBrand,
    setReformerBrand,
  } = usePilatesStore(
    useShallow((s) => ({
      exercises: s.exercises,
      ownedEquipment: s.ownedEquipment,
      ownedProps: s.ownedProps,
      exerciseBrowseScope: s.exerciseBrowseScope,
      setExerciseBrowseScope: s.setExerciseBrowseScope,
      classGroups: s.classGroups,
      historyLogs: s.historyLogs,
      activeTargetGroupId: s.activeTargetGroupId,
      setActiveTargetGroupId: s.setActiveTargetGroupId,
      activeApparatus: s.activeApparatus,
      activeLevel: s.activeLevel,
      activeTargetMinutes: s.activeTargetMinutes,
      lastCriteria: s.lastCriteria,
      draftCriteria: s.draftCriteria,
      appendExerciseToSequence: s.appendExerciseToSequence,
      setExerciseFavoriteTag: s.setExerciseFavoriteTag,
      activeSequenceId: s.activeSequenceId,
      activeSteps: s.activeSteps,
      setActiveTab: s.setActiveTab,
      reformerBrand: s.reformerBrand,
      setReformerBrand: s.setReformerBrand,
    })),
  );
  const { scheduleRaf } = useManagedRaf();
  const [showAdvancedTools, setShowAdvancedTools] = useState(initialView === 'tools');
  const [unifiedScope, setUnifiedScope] = useState<UnifiedAtlasScope>('all');
  const [collection, setCollection] = useState<
    'notes' | 'repertoire' | 'videos' | 'references' | 'courses'
  >('notes');
  const [sourceToPlan, setSourceToPlan] = useState<VerifiedPublicReference | null>(null);
  const [ownNoteOpen, setOwnNoteOpen] = useState(false);

  const unifiedExercises = useMemo(
    () => resolveFullUnifiedExercisePool(exercises),
    [exercises],
  );

  const unifiedCatalogMetrics = useMemo(() => {
    let precision3dCount = 0;
    let atomicCount = 0;
    let fusionCount = 0;
    for (const item of unifiedExercises) {
      if (isPrecision3dExercise(item)) precision3dCount += 1;
      if (isAtomicExercise(item)) atomicCount += 1;
      if (isFusionExercise(item)) fusionCount += 1;
    }
    return {
      totalCount: unifiedExercises.length,
      precision3dCount,
      atomicCount,
      fusionCount,
      programCount: CURATED_MULTI_WEEK_PROGRAMS.length,
    };
  }, [unifiedExercises]);

  const filterSourceExercises = !showAdvancedTools ? unifiedExercises : exercises;
  const {
    filters,
    setFilters,
    update,
    recent,
    filtered,
    expandedSearchCount,
    soaTelemetry,
    activeFilterCount,
    activeFilterChips,
  } = useAtlasFilterEngine({
    exercises: filterSourceExercises,
    historyLogs,
    activeTargetGroupId,
    exerciseBrowseScope,
    ownedEquipment,
    ownedProps,
  });

  const scopedFiltered = useMemo(() => {
    if (showAdvancedTools || unifiedScope === 'all') return filtered;
    if (unifiedScope === 'demonstration') return filtered.filter(hasOwnMotion);
    if (unifiedScope === '3d-precision') return filtered.filter(isPrecision3dExercise);
    if (unifiedScope === 'atomic') return filtered.filter(isAtomicExercise);
    if (unifiedScope === 'fusion') return filtered.filter(isFusionExercise);
    return [];
  }, [filtered, showAdvancedTools, unifiedScope]);
  const catalog = useMemo(
    () => groupAtlasResults(scopedFiltered, filters.search),
    [scopedFiltered, filters.search],
  );
  const [notesVisible, setNotesVisible] = useState({
    signature: '',
    limit: 12,
  });
  const [showFilters, setShowFilters] = useState(false);
  const [showMotionExamples, setShowMotionExamples] = useState(false);
  const [showApparatusGuide, setShowApparatusGuide] = useState(false);
  const [showPatternDrafts, setShowPatternDrafts] = useState(false);
  const [recentToast, setToast] = useState<{ success: boolean; message: string } | null>(null);
  const [recentAddedId, setAddedId] = useState<string | null>(null);
  const [additionSequenceId, setAdditionSequenceId] = useState<string | null>(null);
  const additionIsCurrent = additionSequenceId === activeSequenceId;
  const addedId =
    additionIsCurrent && activeSteps.some((step) => step.exerciseId === recentAddedId)
      ? recentAddedId
      : null;
  // A restored/replaced class or a removed step must not inherit the previous add's success.
  const toast =
    additionIsCurrent && (!recentToast?.success || addedId !== null) ? recentToast : null;
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>({});
  const [previewReference, setPreviewReference] = useState<MotionPatternReference | null>(null);
  const [previewCatalogMotionId, setPreviewCatalogMotionId] = useState<string | null>(null);
  const [patternPage, setPatternPage] = useState(0);
  const [inspectedExerciseId, setInspectedExerciseId] = useState<string | null>(null);
  const [compareState, setCompareState] = useState<{
    ids: string[];
    expanded: boolean;
    limitNotice: string | null;
  }>({
    ids: [],
    expanded: false,
    limitNotice: null,
  });
  const inspectedExercise =
    exercises.find((exercise) => exercise.id === inspectedExerciseId) ?? null;
  const previewCatalogMotionAsset = useMemo(
    () =>
      getCatalogContinuousMotionAsset(
        exercises.find((exercise) => exercise.id === previewCatalogMotionId),
      ),
    [exercises, previewCatalogMotionId],
  );
  const inspectorHeading = useRef<HTMLHeadingElement>(null);
  const inspectorTrigger = useRef<HTMLButtonElement | null>(null);
  const compareExpandBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastCompareTriggerRef = useRef<HTMLButtonElement | null>(null);

  const inspectExercise = (exercise: PilatesExercise, trigger: HTMLButtonElement) => {
    inspectorTrigger.current = trigger;
    setInspectedExerciseId(exercise.id);
    scheduleRaf(() => {
      inspectorHeading.current?.focus({ preventScroll: true });
      inspectorHeading.current?.scrollIntoView?.({ behavior: 'instant', block: 'nearest' });
    });
  };
  const closeInspector = () => {
    setInspectedExerciseId(null);
    scheduleRaf(() => {
      const trigger = inspectorTrigger.current;
      if (trigger?.isConnected) trigger.focus();
      else searchInput.current?.focus();
    });
  };
  const previewHeading = useRef<HTMLHeadingElement>(null);
  const cardGridRef = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const previewTrigger = useRef<HTMLButtonElement | null>(null);
  const focusSearch = () => scheduleRaf(() => searchInput.current?.focus());
  const resetFilters = () => {
    setFilters({ ...INITIAL_FILTERS });
    setUnifiedScope('all');
    focusSearch();
  };
  const clearSearch = () => {
    update('search', '');
    focusSearch();
  };
  const closePatternPreview = () => {
    setPreviewReference(null);
    setPreviewCatalogMotionId(null);
    scheduleRaf(() => {
      const trigger = previewTrigger.current;
      if (trigger?.isConnected && !trigger.closest('details:not([open])')) {
        trigger.focus({ preventScroll: true });
        trigger.scrollIntoView?.({ behavior: 'instant', block: 'nearest' });
      } else {
        searchInput.current?.focus();
      }
    });
  };

  const sequenceMovementSteps = useMemo<SequenceMovementEntry[]>(
    () =>
      activeSteps
        .filter((step) => !isRestStep(step))
        .map((step, index) => ({
          step,
          orderNumber: index + 1,
          exercise:
            exercises.find((item) => item.id === step.exerciseId) ??
            WORLD_PILATES_BY_ID.get(step.exerciseId) ??
            null,
        })),
    [activeSteps, exercises],
  );
  const selectedCount = sequenceMovementSteps.length;
  const sequenceTotalSeconds = useMemo(
    () => getSequenceDurations(activeSteps).totalSec,
    [activeSteps],
  );

  const effectiveCriteria = useMemo<AutoGenerateCriteria>(() => {
    const source = lastCriteria ?? draftCriteria;
    const stepEquipment = [
      ...new Set(
        activeSteps.flatMap((step) => {
          const item = exercises.find((candidate) => candidate.id === step.exerciseId);
          return item ? getExerciseEquipment(item).requiredEquipment : [];
        }),
      ),
    ];
    const selected =
      source?.availableEquipment ??
      (stepEquipment.length ? stepEquipment : activeApparatus === 'mixed' ? [] : [activeApparatus]);
    return {
      focusPreset: 'full-body',
      excludeDaysWindow: 10,
      defaultLayer: 'standard',
      ...source,
      apparatus: activeSteps.length ? activeApparatus : (source?.apparatus ?? activeApparatus),
      ownedApparatus: getEquipmentFamilies(selected),
      availableEquipment: selected,
      preferredProps: (source?.preferredProps ?? ownedProps).filter(
        (prop) => prop === 'none' || ownedProps.includes(prop),
      ),
      level: activeSteps.length ? activeLevel : (source?.level ?? activeLevel),
      targetGroupId: source?.targetGroupId ?? activeTargetGroupId,
      targetMinutes: activeSteps.length
        ? activeTargetMinutes
        : (source?.targetMinutes ?? activeTargetMinutes),
      restMinutes: activeSteps.length
        ? getSequenceDurations(activeSteps).restSec / 60
        : (source?.restMinutes ?? 0),
    };
  }, [
    activeApparatus,
    activeLevel,
    activeSteps,
    activeTargetGroupId,
    activeTargetMinutes,
    draftCriteria,
    exercises,
    lastCriteria,
    ownedProps,
  ]);

  const comparedExercises = useMemo(
    () =>
      compareState.ids
        .map((id) => exercises.find((item) => item.id === id))
        .filter((item): item is PilatesExercise => Boolean(item)),
    [compareState.ids, exercises],
  );
  const filteredIdSet = useMemo(() => new Set(filtered.map((item) => item.id)), [filtered]);

  const toggleCompareExercise = (exercise: PilatesExercise, trigger: HTMLButtonElement) => {
    lastCompareTriggerRef.current = trigger;
    setCompareState((previous) => {
      const validIds = previous.ids.filter((id) => exercises.some((item) => item.id === id));
      if (validIds.includes(exercise.id)) {
        const nextIds = validIds.filter((id) => id !== exercise.id);
        return {
          ids: nextIds,
          expanded: nextIds.length > 0 ? previous.expanded : false,
          limitNotice: null,
        };
      }
      if (validIds.length >= MAX_COMPARE_ITEMS) {
        return {
          ids: validIds,
          expanded: true,
          limitNotice: `비교함에는 최대 ${MAX_COMPARE_ITEMS}개 동작까지 담을 수 있어요. 먼저 후보 하나를 비운 뒤 선택해 주세요.`,
        };
      }
      const nextIds = [...validIds, exercise.id];
      return {
        ids: nextIds,
        expanded: nextIds.length >= 2 ? true : previous.expanded,
        limitNotice: null,
      };
    });
  };

  const removeComparedExercise = (exerciseId: string) => {
    const remainingCount = comparedExercises.filter((item) => item.id !== exerciseId).length;
    setCompareState((previous) => {
      const validIds = previous.ids.filter((id) => exercises.some((item) => item.id === id));
      const nextIds = validIds.filter((id) => id !== exerciseId);
      return {
        ids: nextIds,
        expanded: nextIds.length > 0 ? previous.expanded : false,
        limitNotice: null,
      };
    });
    scheduleRaf(() => {
      if (remainingCount > 0 && compareExpandBtnRef.current?.isConnected) {
        compareExpandBtnRef.current.focus();
      } else if (lastCompareTriggerRef.current?.isConnected) {
        lastCompareTriggerRef.current.focus();
      } else {
        searchInput.current?.focus();
      }
    });
  };

  const clearComparedExercises = () => {
    setCompareState({ ids: [], expanded: false, limitNotice: null });
    scheduleRaf(() => {
      if (lastCompareTriggerRef.current?.isConnected) {
        lastCompareTriggerRef.current.focus();
      } else {
        searchInput.current?.focus();
      }
    });
  };

  const collapseComparePanel = () => {
    setCompareState((previous) => ({ ...previous, expanded: false, limitNotice: null }));
    scheduleRaf(() => {
      if (compareExpandBtnRef.current?.isConnected) {
        compareExpandBtnRef.current.focus();
      } else {
        searchInput.current?.focus();
      }
    });
  };

  const openPatternPreview = (reference: MotionPatternReference, trigger: HTMLButtonElement) => {
    previewTrigger.current = trigger;
    setPreviewCatalogMotionId(null);
    setPreviewReference(reference);
    scheduleRaf(() => {
      previewHeading.current?.focus();
      previewHeading.current?.scrollIntoView?.({ behavior: 'instant', block: 'nearest' });
    });
  };
  const openCatalogMotionPreview = (exerciseId: string, trigger: HTMLButtonElement) => {
    previewTrigger.current = trigger;
    setPreviewReference(null);
    setPreviewCatalogMotionId(exerciseId);
    scheduleRaf(() => {
      previewHeading.current?.focus();
      previewHeading.current?.scrollIntoView?.({ behavior: 'instant', block: 'nearest' });
    });
  };
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const notesSignature = JSON.stringify({
    filters,
    unifiedScope,
    exerciseBrowseScope,
    ownedEquipment,
    ownedProps,
  });
  const notesVisibleCount = notesVisible.signature === notesSignature ? notesVisible.limit : 12;

  const ensureExercisePersisted = (exercise: PilatesExercise) => {
    const storeExercises = usePilatesStore.getState().exercises;
    if (!storeExercises.some((item) => item.id === exercise.id)) {
      ensureWorldExercisesInStore([exercise]);
    }
  };

  const handleApplyProgramWeek1 = (program: MultiWeekProgram) => {
    const week1 = program.weeks[0];
    if (!week1) return;
    const resolved: WorldPilatesExercise[] = [];
    for (const id of week1.exerciseIds) {
      const worldEx = WORLD_PILATES_BY_ID.get(id);
      if (worldEx) resolved.push(worldEx);
    }
    if (resolved.length === 0) return;

    ensureWorldExercisesInStore(resolved);
    const steps: SequenceStep[] = resolved.map((ex, index) => ({
      stepId: `prog-${program.id}-w1-${index + 1}-${Date.now().toString(36)}`,
      order: index + 1,
      blockCategory: ex.blockCategory,
      exerciseId: ex.id,
      durationMin: ex.defaultDurationMin || 5,
      selectedLayer:
        program.level === '1.0' ? 'easy' : program.level === '2.0' ? 'hard' : 'standard',
      instructorNote: `${program.titleKo} · 1주차 (${week1.themeKo})`,
    }));
    const resolvedApparatus: ApparatusType | 'mixed' =
      program.apparatus.length === 1 ? program.apparatus[0] : 'mixed';

    usePilatesStore.setState({
      activeTitle: `${program.titleKo} · 1주차`,
      activeSubtitle: week1.themeKo,
      activeApparatus: resolvedApparatus,
      activeLevel: program.level,
      activeTargetMinutes: program.targetMinutesPerClass,
      activeSteps: steps,
      activeTab: 'workbench',
    });
  };

  const addExercise = (exercise: PilatesExercise) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setAdditionSequenceId(usePilatesStore.getState().activeSequenceId);
    setAddedId(null);
    setToast(null);
    if (isMovementIdeaExercise(exercise)) {
      const result = addMovementIdeaToCurrentClass(exercise.id);
      setToast({ success: result.ok, message: result.message });
      if (!result.ok) return;
      setAddedId(exercise.id);
      timer.current = setTimeout(() => {
        timer.current = null;
        setToast(null);
        setAddedId(null);
      }, 2600);
      return;
    }
    ensureExercisePersisted(exercise);
    const before = usePilatesStore.getState().activeSteps.length;
    appendExerciseToSequence(exercise.id, exercise.blockCategory);
    const after = usePilatesStore.getState();
    const success =
      after.activeSteps.length === before + 1 &&
      after.activeSteps.at(-1)?.exerciseId === exercise.id;
    setToast({
      success,
      message: success
        ? `${exercise.nameKo} · 현재 수업안에 추가했어요.`
        : after.generationError || '현재 수업 조건을 확인한 뒤 다시 추가해 주세요.',
    });
    if (!success) return;
    setAddedId(exercise.id);
    timer.current = setTimeout(() => {
      timer.current = null;
      setToast(null);
      setAddedId(null);
    }, 2600);
  };

  const hasSearchOrFilters = Boolean(filters.search.trim()) || activeFilterCount > 0;
  const activeFlowStep: 1 | 2 | 3 = inspectedExercise ? 3 : hasSearchOrFilters ? 2 : 1;

  if (!showAdvancedTools) {
    return (
      <AtlasEverydayCatalog
        exercises={catalog.rows.slice(0, notesVisibleCount)}
        variations={catalog.choices}
        filterKey={notesSignature}
        allUnifiedExercises={unifiedExercises}
        unifiedScope={unifiedScope}
        precision3dCount={unifiedCatalogMetrics.precision3dCount}
        atomicCount={unifiedCatalogMetrics.atomicCount}
        fusionCount={unifiedCatalogMetrics.fusionCount}
        programCount={unifiedCatalogMetrics.programCount}
        resultCount={catalog.rows.length}
        matchCount={scopedFiltered.length}
        totalCount={unifiedCatalogMetrics.totalCount}
        search={filters.search}
        equipment={filters.equipment}
        level={filters.level}
        duration={filters.duration}
        favoritesOnly={filters.favorite !== 'all'}
        activeFilters={activeFilterChips.map((chip) => ({
          ...chip,
          onClear: () => {
            chip.onClear();
            focusSearch();
          },
        }))}
        ownedOnly={exerciseBrowseScope === 'owned'}
        selectedCount={selectedCount}
        plannedMinutes={Math.round(sequenceTotalSeconds / 60)}
        addedId={addedId}
        feedback={toast}
        brokenPhotoIds={brokenPhotoIds}
        searchRef={searchInput}
        gridRef={cardGridRef}
        onSearch={(value) => update('search', value)}
        onSelectUnifiedScope={(nextScope) => setUnifiedScope(nextScope)}
        onApplyProgramWeek1={handleApplyProgramWeek1}
        onSelectEquipment={(ids) => update('equipment', ids)}
        onSelectLevel={(value) => update('level', value)}
        onSelectDuration={(value) => update('duration', value)}
        onToggleOwned={() =>
          setExerciseBrowseScope(exerciseBrowseScope === 'owned' ? 'all' : 'owned')
        }
        onToggleFavorites={() => update('favorite', filters.favorite === 'all' ? 'saved' : 'all')}
        onClearSearch={clearSearch}
        onReset={resetFilters}
        expandedSearchCount={expandedSearchCount}
        onShowAll={(keepSearch) => {
          setExerciseBrowseScope('all');
          if (!keepSearch) return resetFilters();
          setFilters({ ...INITIAL_FILTERS, search: filters.search });
          setUnifiedScope('all');
          focusSearch();
        }}
        onOpenTools={(openFilters = false) => {
          if (openFilters) {
            setCollection('notes');
            setShowFilters(true);
          }
          setShowAdvancedTools(true);
          scheduleRaf(() => document.getElementById('workspace-main-heading')?.focus());
        }}
        onReturnToClass={() => setActiveTab('workbench')}
        onOpenDetails={(exercise) => {
          if (isMovementIdeaExercise(exercise) && onOpenIdeaSheet) onOpenIdeaSheet(exercise);
          else onOpenYouTubePreview(exercise);

        }}
        onAdd={addExercise}
        onToggleFavorite={(exercise) => {
          ensureExercisePersisted(exercise);
          setExerciseFavoriteTag(
            exercise.id,
            exercise.favoriteTag === 'none' ? 'signature' : 'none',
          );
        }}
        onPhotoError={(exerciseId) =>
          setBrokenPhotoIds((previous) => ({ ...previous, [exerciseId]: true }))
        }
        onLoadMore={(focus = true) => {
          const firstNewIndex = notesVisibleCount;
          setNotesVisible({ signature: notesSignature, limit: notesVisibleCount + 12 });
          if (!focus) return;
          scheduleRaf(() => {
            const firstNewCard = cardGridRef.current
              ?.querySelectorAll<HTMLElement>('.flow-atlas__card')
              .item(firstNewIndex);
            firstNewCard?.querySelector<HTMLButtonElement>('h2 button')?.focus();
          });
        }}
        getCardState={(exercise) => {
          const readiness = evaluateCardSequenceReadiness(
            exercise,
            sequenceMovementSteps,
            effectiveCriteria,
            ownedEquipment,
            ownedProps,
          );
          return {
            inSequence: readiness.status === 'in-sequence',
            orderNumber: readiness.status === 'in-sequence' ? readiness.orderNumber : undefined,
            note:
              sequenceMovementSteps.length > 0 &&
              (readiness.status === 'criteria-mismatch' || readiness.status === 'family-conflict')
                ? readiness.label
                : undefined,
          };
        }}
        soaTier={soaTelemetry.tier}
        soaElapsedMs={soaTelemetry.elapsedMs}
      />
    );
  }

  return (
    <div
      className="movement-library motion-library library-task-focused flow-atlas-tools"
      data-filters-expanded={showFilters}
    >
      <div className="flow-atlas__tools-top">
        <button
          type="button"
          className="flow-atlas__tools-return"
          onClick={() => {
            setShowAdvancedTools(false);
            setShowPatternDrafts(false);
            setPatternPage(0);
            setPreviewReference(null);
            setPreviewCatalogMotionId(null);
            focusSearch();
          }}
        >
          동작 라이브러리로 돌아가기
        </button>
        <span>자료와 고급 도구</span>
      </div>
      <header className="library-heading">
        <div>
          <span className="eyebrow">동작 사전 · {exercises.length}종</span>
          <h1 id="workspace-main-heading" tabIndex={-1}>
            자료와 고급 도구
          </h1>
          <p className="muted">수집 자료와 검토 기록, 제작 중인 패턴 도해를 살펴보세요</p>
        </div>
        <div className="library-heading-actions">
          {onOpenIdeaSheet && (
            <PfButton variant="secondary" onClick={() => onOpenIdeaSheet(null)}>
              <Plus size={16} /> 한 줄 동작 메모
            </PfButton>
          )}
          <PfButton variant="secondary" onClick={() => setOwnNoteOpen(true)}>
            <Plus size={17} /> 내 동작 직접 등록
          </PfButton>
          <PfButton variant="secondary" onClick={onOpenClipper}>
            <Youtube size={16} /> 유튜브 참조 추가
          </PfButton>
        </div>
      </header>

      <EquipmentDiscoveryScope />
      <div
        className="library-collection-tabs"
        role="tablist"
        aria-label="자료 모음"
        onKeyDown={(event) => {
          if (isImeComposing(event)) return;
          if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
            event.preventDefault();
            const collections = ['notes', 'repertoire', 'videos', 'references', 'courses'] as const;
            const index = collections.indexOf(collection);
            const next =
              event.key === 'Home'
                ? collections[0]
                : event.key === 'End'
                  ? collections[collections.length - 1]
                  : collections[
                      (index + (event.key === 'ArrowRight' ? 1 : collections.length - 1)) %
                        collections.length
                    ];
            setCollection(next);
            document.getElementById(`library-${next}-tab`)?.focus();
          }
        }}
      >
        <button
          type="button"
          role="tab"
          id="library-notes-tab"
          aria-controls="library-notes-panel"
          aria-selected={collection === 'notes'}
          tabIndex={collection === 'notes' ? 0 : -1}
          className={collection === 'notes' ? 'selected' : ''}
          onClick={() => setCollection('notes')}
        >
          동작 노트 <span>{exercises.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          id="library-repertoire-tab"
          aria-controls="library-repertoire-panel"
          aria-selected={collection === 'repertoire'}
          tabIndex={collection === 'repertoire' ? 0 : -1}
          className={collection === 'repertoire' ? 'selected' : ''}
          onClick={() => setCollection('repertoire')}
        >
          확장 도감·영상 <span>{GLOBAL_CRAWLED_REPERTOIRE_EXERCISES.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          id="library-videos-tab"
          aria-controls="library-videos-panel"
          aria-selected={collection === 'videos'}
          tabIndex={collection === 'videos' ? 0 : -1}
          className={collection === 'videos' ? 'selected' : ''}
          onClick={() => setCollection('videos')}
        >
          동작 영상 <span>{VERIFIED_YOUTUBE_VIDEO_POOL.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          id="library-references-tab"
          aria-controls="library-references-panel"
          aria-selected={collection === 'references'}
          tabIndex={collection === 'references' ? 0 : -1}
          className={collection === 'references' ? 'selected' : ''}
          onClick={() => setCollection('references')}
        >
          공개 자료 <span>{ALL_VERIFIED_PUBLIC_REFERENCES.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          id="library-courses-tab"
          aria-controls="library-courses-panel"
          aria-selected={collection === 'courses'}
          tabIndex={collection === 'courses' ? 0 : -1}
          className={collection === 'courses' ? 'selected' : ''}
          onClick={() => setCollection('courses')}
        >
          수업 영상 <span>{COURSE_REFERENCES.length}</span>
        </button>
      </div>
      {collection !== 'notes' && collection !== 'videos' && (
        <p className="library-collection-trust">
          공식 출처 확인 21건 · 국내 후보 9건 · 크롤링 확장 동작{' '}
          {GLOBAL_CRAWLED_REPERTOIRE_EXERCISES.length}종(영상{' '}
          {CRAWLED_YOUTUBE_DISCOVERY_POOL.length}편) · 공개·확장 자료는 검토 전 자동 추천 제외
        </p>
      )}
      {collection === 'videos' ? (
        <div id="library-videos-panel" role="tabpanel" aria-labelledby="library-videos-tab">
          <PilatesVideoLibrary />
        </div>
      ) : collection === 'courses' ? (
        <div id="library-courses-panel" role="tabpanel" aria-labelledby="library-courses-tab">
          <CourseReferenceBrowser />
        </div>
      ) : collection === 'references' ? (
        <div id="library-references-panel" role="tabpanel" aria-labelledby="library-references-tab">
          <VerifiedReferencesSection onCreateNote={setSourceToPlan} />
        </div>
      ) : collection === 'repertoire' ? (
        <div id="library-repertoire-panel" role="tabpanel" aria-labelledby="library-repertoire-tab">
          <GlobalRepertoirePackExplorer onOpenExerciseDetail={onOpenYouTubePreview} />
        </div>
      ) : (
        <div id="library-notes-panel" role="tabpanel" aria-labelledby="library-notes-tab">
          {activeSteps.filter((st) => !isRestStep(st)).length > 0 && (
            <div
              className="atlas-active-sequence-bar"
              data-testid="atlas-active-sequence-bar"
              role="region"
              aria-label="현재 수업 담김 요약"
            >
              <strong>
                현재 수업에 {activeSteps.filter((st) => !isRestStep(st)).length}개 동작 담김
              </strong>
              <PfButton variant="primary" onClick={() => setActiveTab('workbench')}>
                수업 순서·시간 다듬기
              </PfButton>
            </div>
          )}
          <div
            className="atlas-flow-step-bar"
            data-testid="atlas-flow-step-bar"
            data-active-step={String(activeFlowStep)}
            aria-label="라이브러리 탐색 단계 안내"
          >
            <ol className="atlas-flow-step-list">
              <li
                className={`atlas-flow-step ${activeFlowStep === 1 ? 'is-current' : 'is-done'}`}
                data-step="1"
                data-state={activeFlowStep === 1 ? 'current' : 'done'}
                aria-current={activeFlowStep === 1 ? 'step' : undefined}
              >
                <span className="atlas-flow-step-label">1 기구·검색어로 좁히기</span>
                <span className="atlas-flow-step-meta">
                  {hasSearchOrFilters
                    ? `조건 ${activeFilterChips.length}개 적용`
                    : '기구·부위·키워드 선택'}
                </span>
              </li>
              <li
                className={`atlas-flow-step ${
                  activeFlowStep === 2
                    ? 'is-current'
                    : activeFlowStep > 2
                      ? 'is-done'
                      : 'is-upcoming'
                }`}
                data-step="2"
                data-state={
                  activeFlowStep === 2 ? 'current' : activeFlowStep > 2 ? 'done' : 'upcoming'
                }
                aria-current={activeFlowStep === 2 ? 'step' : undefined}
              >
                <span className="atlas-flow-step-label">2 동작 카드 선택</span>
                <span className="atlas-flow-step-meta">
                  {inspectedExercise
                    ? `${inspectedExercise.nameKo} 선택됨`
                    : `후보 ${filtered.length}개 중 선택`}
                </span>
              </li>
              <li
                className={`atlas-flow-step ${activeFlowStep === 3 ? 'is-current' : 'is-upcoming'}`}
                data-step="3"
                data-state={activeFlowStep === 3 ? 'current' : 'upcoming'}
                aria-current={activeFlowStep === 3 ? 'step' : undefined}
              >
                <span className="atlas-flow-step-label">3 세부 안내 확인·수업안 추가</span>
                <span className="atlas-flow-step-meta">
                  {inspectedExercise ? '안내창에서 주의점·시간 확인' : '선택 후 세부 안내 확인'}
                </span>
              </li>
            </ol>
            {hasSearchOrFilters && filtered.length > 0 && (
              <button
                type="button"
                className="btn-secondary atlas-flow-reset-button"
                onClick={resetFilters}
              >
                검색·필터 초기화 <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>
          {inspectedExercise && (
            <div className="pf-auto-mobile-only">
              <MobileSubPageBar
                ariaLabel="동작 목록과 선택 동작 정보 전환"
                activeId="inspector"
                options={[
                  { id: 'list', label: '동작 목록으로 돌아가기', badge: filtered.length },
                  { id: 'inspector', label: `선택됨 · ${inspectedExercise.nameKo.slice(0, 10)}` },
                ]}
                onSelect={(id) => {
                  if (id === 'list') closeInspector();
                }}
              />
            </div>
          )}
          <section className="library-tools panel" aria-label="동작 검색과 필터">
            <div className="library-search-row" role="search" aria-label="동작 검색창">
              <label className="library-search">
                <Search size={19} aria-hidden="true" />
                <span className="sr-only" id="atlas-search-input-label">
                  동작 검색
                </span>
                <input
                  ref={searchInput}
                  type="search"
                  aria-label="동작 검색"
                  value={filters.search}
                  onChange={(event) => update('search', event.target.value)}
                  placeholder="한글·영문 이름, 부위·기구·소도구로 검색"
                />
                {filters.search && (
                  <PfButton
                    variant="icon"
                    onClick={clearSearch}
                    aria-label="검색어 지우기"
                    aria-describedby="atlas-search-input-label"
                  >
                    <X size={15} />
                  </PfButton>
                )}
              </label>
              <PfButton
                variant="secondary"
                className={`library-filter-button ${showFilters ? 'is-active' : ''}`}
                onClick={() => setShowFilters(!showFilters)}
                aria-expanded={showFilters}
                aria-controls="library-filters"
              >
                <SlidersHorizontal size={16} /> 필터{' '}
                {activeFilterCount > 0 && (
                  <span className="library-count">{activeFilterCount}</span>
                )}
                <ChevronDown size={14} />
              </PfButton>
            </div>
            <div className="library-apparatus-tabs" role="group" aria-label="기구 선택">
              <button
                type="button"
                className={filters.equipment.length === 0 ? 'selected' : ''}
                aria-pressed={filters.equipment.length === 0}
                onClick={() => update('equipment', [])}
              >
                <ApparatusIconBadge apparatus="all" size="xs" decorative /> 전체 기구{' '}
                <span>{exercises.length}</span>
              </button>
              {EQUIPMENT_OPTIONS.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={filters.equipment.includes(item.id) ? 'selected' : ''}
                  aria-pressed={filters.equipment.includes(item.id)}
                  onClick={() => update('equipment', toggleSelection(filters.equipment, item.id))}
                >
                  <ApparatusIconBadge apparatus={item.id} size="xs" decorative /> {item.labelKo}
                </button>
              ))}
              <button
                type="button"
                className={`library-favorite-tab ${filters.favorite === 'saved' ? 'selected' : ''}`}
                aria-pressed={filters.favorite === 'saved'}
                onClick={() => update('favorite', filters.favorite === 'saved' ? 'all' : 'saved')}
              >
                <Heart size={14} fill={filters.favorite === 'saved' ? 'currentColor' : 'none'} />{' '}
                즐겨찾기
              </button>
            </div>
            {activeFilterChips.length > 0 && (
              <div className="library-active-filters" role="group" aria-label="적용된 검색·필터">
                {activeFilterChips.map((chip) => (
                  <button
                    type="button"
                    key={chip.key}
                    className="library-active-filter-chip"
                    onClick={() => {
                      chip.onClear();
                      focusSearch();
                    }}
                    aria-label={`${chip.label} 필터 해제`}
                  >
                    <span>{chip.label}</span>
                    <X size={12} aria-hidden="true" />
                  </button>
                ))}
                {activeFilterChips.length >= 2 && (
                  <button
                    type="button"
                    className="library-active-filter-clear-all"
                    onClick={resetFilters}
                  >
                    전체 해제
                  </button>
                )}
              </div>
            )}
            {showFilters && (
              <p className="library-filter-explanation">
                기구는 여러 개 선택할 수 있어요. 선택 기구 중 하나와 일치하는 동작을 찾으며, ‘내
                보유 장비만’은 모든 요구 조건을 확인합니다.
              </p>
            )}
            {showFilters && (
              <div id="library-filters" className="library-expanded-filters">
                <label className="form-field">
                  <span>동작 부위·구간</span>
                  <select
                    value={filters.block}
                    onChange={(event) => update('block', event.target.value as ClassBlockCategory)}
                  >
                    <option value="all">전체 부위·구간</option>
                    {CANONICAL_BLOCKS.map((block) => (
                      <option key={block.category} value={block.category}>
                        {block.nameKo}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>몸의 자세</span>
                  <select
                    value={filters.position}
                    onChange={(event) => update('position', event.target.value as BodyPosition)}
                  >
                    <option value="all">전체 자세</option>
                    {Object.entries(POSITION_LABELS).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.ko}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>난이도</span>
                  <select
                    value={filters.level}
                    onChange={(event) => update('level', event.target.value as DifficultyLevel)}
                  >
                    <option value="all">전체 난이도</option>
                    <option value="1.0">기초 · Lv 1.0</option>
                    <option value="1.5">중급 · Lv 1.5</option>
                    <option value="2.0">심화 · Lv 2.0</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>계획 시간</span>
                  <select
                    value={filters.duration}
                    onChange={(event) => update('duration', event.target.value)}
                  >
                    <option value="all">전체 시간</option>
                    <option value="short">3분 이하</option>
                    <option value="medium">3분 초과~5분</option>
                    <option value="long">5분 초과</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>수행 대칭 방식</span>
                  <select
                    aria-label="수행 대칭 방식"
                    value={filters.sides}
                    onChange={(event) =>
                      update(
                        'sides',
                        event.target.value as 'all' | 'unilateral' | 'bilateral',
                      )
                    }
                  >
                    <option value="all">전체 수행 방식</option>
                    <option value="unilateral">단측 대칭 · 좌/우 번갈아</option>
                    <option value="bilateral">양쪽 동시 수행</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>내 강사 검토 상태</span>
                  <select
                    value={filters.review}
                    onChange={(event) => update('review', event.target.value)}
                  >
                    <option value="all">전체 검토 상태</option>
                    <option value="approved">내 검토 기록 있음 · 자격 인증 미확인</option>
                    <option value="pending">내 검토 전 · 직접 구성 가능 (자동 추천 제외)</option>
                    <option value="stale">정보 변경 · 재검토 필요</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>모션 제작 초안</span>
                  <select
                    value={filters.motionDraft}
                    onChange={(event) => update('motionDraft', event.target.value)}
                  >
                    <option value="all">전체 제작 상태</option>
                    <option value="proposal">관련 제작 초안 있음 · 정식 미연결</option>
                    <option value="none">관련 제작 초안 없음</option>
                  </select>
                </label>
                <fieldset className="library-note-props">
                  <legend>소도구 · 여러 개 선택</legend>
                  <div className="library-multi-chips">
                    {PROP_OPTIONS.map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        aria-pressed={filters.props.includes(item.id)}
                        className={filters.props.includes(item.id) ? 'selected' : ''}
                        onClick={() => update('props', toggleSelection(filters.props, item.id))}
                      >
                        {item.labelKo}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label className="form-field">
                  <span>즐겨찾기 분류</span>
                  <select
                    value={filters.favorite}
                    onChange={(event) => update('favorite', event.target.value)}
                  >
                    <option value="all">전체</option>
                    <option value="saved">즐겨찾기 전체</option>
                    {(
                      Object.entries(FAVORITE_TAG_META) as [
                        FavoriteTag,
                        (typeof FAVORITE_TAG_META)[FavoriteTag],
                      ][]
                    )
                      .filter(([key]) => key !== 'none')
                      .map(([key, meta]) => (
                        <option key={key} value={key}>
                          {meta.label}
                        </option>
                      ))}
                  </select>
                </label>
                <div className="library-check-filters">
                  <label>
                    <input
                      type="checkbox"
                      checked={exerciseBrowseScope === 'owned'}
                      onChange={(event) =>
                        setExerciseBrowseScope(event.target.checked ? 'owned' : 'all')
                      }
                    />
                    내 보유 기구·소도구로 모두 가능한 동작만
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={filters.hideRecent}
                      onChange={(event) => update('hideRecent', event.target.checked)}
                    />
                    최근 10일 수업 동작 숨기기
                  </label>
                </div>
                <label className="form-field library-group-filter">
                  <span>최근 수업 기준</span>
                  <select
                    value={activeTargetGroupId}
                    onChange={(event) => setActiveTargetGroupId(event.target.value)}
                  >
                    <option value="all">전체 반</option>
                    {classGroups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </section>

          <div className="library-notes-workspace" data-has-inspector={Boolean(inspectedExercise)}>
            {inspectedExercise && (
              <LibraryMovementInspector
                exercise={inspectedExercise}
                headingRef={inspectorHeading}
                isInResults={Boolean(inspectedExercise && filteredIdSet.has(inspectedExercise.id))}
                onClose={closeInspector}
                onOpenDetails={(exercise) =>
                  isMovementIdeaExercise(exercise) && onOpenIdeaSheet
                    ? onOpenIdeaSheet(exercise)
                    : onOpenYouTubePreview(exercise)
                }
                onAdd={addExercise}
                addedId={addedId}
              />
            )}
            <div className="library-notes-results">
              <div className="library-results-bar">
                <p role="status" aria-live="polite">
                  <strong>{filtered.length}</strong>개의 동작{' '}
                  <span className="muted">· 이름을 선택하면 상세 정보를 볼 수 있어요</span>
                </p>
                {(activeFilterCount > 0 || filters.search) && (
                  <PfButton variant="ghost" onClick={resetFilters}>
                    필터 초기화 <X size={13} />
                  </PfButton>
                )}
              </div>
              <div className="atlas-results-context-row">
                <p className="ml-review-note">개인 검토 상태와 출처는 동작 상세에서 확인하세요.</p>
                <p className="atlas-current-class-pill" data-testid="atlas-current-class-criteria">
                  현재 수업 기준:{' '}
                  <strong>{APPARATUS_CRITERIA_LABELS[effectiveCriteria.apparatus]}</strong> · 최대
                  Lv {effectiveCriteria.level} · 목표 {effectiveCriteria.targetMinutes}분
                </p>
              </div>

              {comparedExercises.length > 0 && (
                <section
                  className="atlas-compare-region"
                  aria-label="선택 동작 비교"
                  data-testid="atlas-compare-region"
                  onKeyDown={(event) => {
                    if (isImeComposing(event)) return;
                    if (event.key === 'Escape' && compareState.expanded) {
                      event.preventDefault();
                      event.stopPropagation();
                      collapseComparePanel();
                    }
                  }}
                >
                  <div className="atlas-compare-bar">
                    <div className="atlas-compare-summary">
                      <span className="atlas-compare-count">
                        <Layers size={14} aria-hidden="true" />
                        비교 후보 {comparedExercises.length}/{MAX_COMPARE_ITEMS}개
                      </span>
                      <span className="atlas-compare-hint">
                        {comparedExercises.length < 2
                          ? '다른 후보를 1~2개 더 담으면 나란히 비교할 수 있어요 (검색·필터 변경 시에도 유지).'
                          : '검색어·필터를 바꿔도 비교 후보가 유지됩니다. 비교 후 원하는 동작을 바로 추가하세요.'}
                      </span>
                    </div>
                    <div className="atlas-compare-bar-actions">
                      <div
                        className="atlas-compare-brand-pills"
                        role="group"
                        aria-label="비교함 기구 브랜드 스프링 기준"
                        data-testid="atlas-compare-brand-switcher"
                      >
                        {BRAND_SPRING_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`atlas-compare-brand-chip ${
                              reformerBrand === opt.id ? 'is-active' : ''
                            }`.trim()}
                            aria-pressed={reformerBrand === opt.id}
                            onClick={() => setReformerBrand(opt.id)}
                          >
                            {opt.shortLabelKo}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        ref={compareExpandBtnRef}
                        className="atlas-compare-expand-btn"
                        aria-expanded={compareState.expanded}
                        aria-controls="atlas-compare-grid"
                        onClick={() =>
                          setCompareState((previous) => ({
                            ...previous,
                            expanded: !previous.expanded,
                            limitNotice: null,
                          }))
                        }
                      >
                        {compareState.expanded
                          ? '비교표 접기'
                          : `비교표 펼치기 (${comparedExercises.length})`}
                      </button>
                      <button
                        type="button"
                        className="atlas-compare-clear-btn"
                        onClick={clearComparedExercises}
                      >
                        비교 비우기 <X size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <ul className="atlas-compare-chips" aria-label="비교 후보 목록">
                    {comparedExercises.map((item, idx) => (
                      <li className="atlas-compare-chip" key={item.id}>
                        <span className="atlas-compare-chip-label">
                          {idx + 1}. {item.nameKo}
                        </span>
                        <button
                          type="button"
                          className="atlas-compare-chip-remove"
                          aria-label={`${item.nameKo} 비교에서 제거`}
                          onClick={() => removeComparedExercise(item.id)}
                        >
                          <X size={13} aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                  {compareState.limitNotice && (
                    <p className="atlas-compare-limit-notice" role="status" aria-live="polite">
                      {compareState.limitNotice}
                    </p>
                  )}
                  {compareState.expanded && (
                    <div id="atlas-compare-grid" className="atlas-compare-grid">
                      {comparedExercises.map((item) => {
                        const itemPatterns = getMotionPatternReferences(item.id);
                        const itemSourceOnly =
                          getExpandedMovementVisualBinding(item)?.nativeMotionAvailable === false;
                        const itemKinematic = itemSourceOnly
                          ? null
                          : getCatalogContinuousMotionAsset(item);
                        const itemReadiness = evaluateCardSequenceReadiness(
                          item,
                          sequenceMovementSteps,
                          effectiveCriteria,
                          ownedEquipment,
                          ownedProps,
                        );
                        const itemProvenance = getMovementProvenance(item);
                        const itemApproved = isExerciseAutoEligible(item);
                        const itemReviewState = getExerciseReviewState(item);
                        const itemIsIdea = isMovementIdeaExercise(item);
                        const itemIdeaMeta = itemIsIdea ? readMovementIdeaDraft(item) : null;
                        const itemInResults = filteredIdSet.has(item.id);
                        const itemEqMeta = getExerciseEquipment(item);
                        const itemInSeq = itemReadiness.status === 'in-sequence';
                        const itemBrandSpring = formatBrandSpringEquivalent(
                          item.springs,
                          reformerBrand,
                          item.apparatus,
                        );

                        return (
                          <article
                            key={item.id}
                            className={`atlas-compare-card ${itemInSeq ? 'is-in-sequence' : ''}`.trim()}
                            data-testid={`atlas-compare-card-${item.id}`}
                          >
                            <div className="atlas-compare-card-top">
                              <div className="atlas-compare-card-titles">
                                <h3>{item.nameKo}</h3>
                                <p>{item.nameEn}</p>
                                {!itemInResults && (
                                  <span className="atlas-compare-filter-note">
                                    현재 필터 밖 · 비교 유지됨
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                className="atlas-compare-chip-remove"
                                aria-label={`비교표에서 ${item.nameKo} 닫기`}
                                onClick={() => removeComparedExercise(item.id)}
                              >
                                <X size={15} aria-hidden="true" />
                              </button>
                            </div>

                            <div
                              className="atlas-compare-3d-strip"
                              data-testid={`atlas-compare-3d-strip-${item.id}`}
                              aria-label={`${item.nameKo} 3단계 3D 동작 도해`}
                            >
                              {(
                                [
                                  { key: 'start', label: '시작' },
                                  { key: 'middle', label: '전환·정점' },
                                  { key: 'end', label: '복귀' },
                                ] as const
                              ).map((frame) => (
                                <figure key={frame.key} className="atlas-compare-3d-frame">
                                  <ExerciseMotionArtwork exercise={item} phase={frame.key} />
                                  <figcaption>{frame.label}</figcaption>
                                </figure>
                              ))}
                            </div>

                            <div className="atlas-compare-visual-bar">
                              <button
                                type="button"
                                className="atlas-compare-art-btn is-compact-link"
                                aria-label={`비교함에서 ${item.nameKo} ${itemSourceOnly ? '영상 보기' : '도해 미리보기'}`}
                                onClick={(event) => {
                                  if (itemPatterns[0]) {
                                    openPatternPreview(itemPatterns[0], event.currentTarget);
                                  } else if (itemKinematic) {
                                    openCatalogMotionPreview(item.id, event.currentTarget);
                                  } else {
                                    onOpenYouTubePreview(item);
                                  }
                                }}
                              >
                                <span>
                                  {itemSourceOnly
                                    ? '제작자 영상 보기'
                                    : itemPatterns[0]
                                      ? '2D 패턴 초안'
                                      : itemKinematic
                                        ? '5단계 기구학 도해'
                                        : '전체 상세'}
                                </span>
                                <Play size={11} aria-hidden="true" />
                              </button>
                            </div>

                            <dl className="atlas-compare-specs">
                              <div>
                                <dt>기구·스프링</dt>
                                <dd>
                                  {APPARATUS_LABELS[item.apparatus].ko}
                                  {item.springs?.trim()
                                    ? ` · ${item.springs.trim() === 'Bodyweight' ? '맨몸' : item.springs}`
                                    : ''}
                                  {!itemBrandSpring.isNonSpringApparatus &&
                                    ` (${itemBrandSpring.brandShortLabelKo}: ${itemBrandSpring.equivalentLabelKo})`}
                                  {itemEqMeta.requiredProps.length > 0
                                    ? ` · ${itemEqMeta.requiredProps.map(propLabel).join('·')}`
                                    : ''}
                                </dd>
                              </div>
                              <div>
                                <dt>자세·난이도</dt>
                                <dd>
                                  {POSITION_LABELS[item.bodyPosition].ko} ·{' '}
                                  {LEVEL_NAMES[item.level]} (Lv {item.level})
                                </dd>
                              </div>
                              <div>
                                <dt>계획 시간</dt>
                                <dd>
                                  {item.defaultDurationMin}분
                                  {item.isUnilateral ? ' · 양쪽 포함' : ''}
                                </dd>
                              </div>
                              <div>
                                <dt>타겟 부위</dt>
                                <dd>
                                  {itemIsIdea
                                    ? itemIdeaMeta?.subjectiveFeeling ||
                                      itemIdeaMeta?.ideaLine ||
                                      item.cues[0]
                                    : item.targetMuscles.slice(0, 3).join(' · ') ||
                                      item.cues[0] ||
                                      '체간 안정 · 호흡 연결'}
                                </dd>
                              </div>
                              <div>
                                <dt>주의·안전</dt>
                                <dd className="atlas-compare-precaution">
                                  {item.precautions?.trim() ||
                                    '별도 주의 메모 없음 · 회원별 가동 범위를 직접 확인하세요.'}
                                </dd>
                              </div>
                              <div>
                                <dt>검토·출처</dt>
                                <dd>
                                  {itemIsIdea
                                    ? '내 창작 메모 · 전문가 검증 아님'
                                    : itemApproved
                                      ? '내 개인 검토 완료'
                                      : itemReviewState === 'stale'
                                        ? '정보 변경 · 재검토 필요'
                                        : '개인 검토 전 · 자동 추천 제외'}{' '}
                                  ({item.sourceReference?.publisher || itemProvenance.shortLabel})
                                </dd>
                              </div>
                              <div>
                                <dt>수업 적합도</dt>
                                <dd
                                  className={
                                    itemReadiness.status === 'ready' ||
                                    itemReadiness.status === 'in-sequence'
                                      ? 'atlas-compare-status-ok'
                                      : 'atlas-compare-status-warn'
                                  }
                                >
                                  {itemReadiness.label}
                                </dd>
                              </div>
                            </dl>

                            <div className="atlas-compare-actions">
                              <button
                                type="button"
                                className="atlas-compare-inspect-btn"
                                aria-label={`비교함에서 ${item.nameKo} 세부 안내 열기`}
                                onClick={(event) => inspectExercise(item, event.currentTarget)}
                              >
                                세부 안내
                              </button>
                              <button
                                type="button"
                                className={`atlas-compare-add-btn ${itemInSeq ? 'is-in-sequence' : ''}`.trim()}
                                aria-label={`비교함에서 ${item.nameKo} 수업안에 추가`}
                                onClick={() => addExercise(item)}
                              >
                                {addedId === item.id || itemInSeq ? (
                                  <Check size={14} aria-hidden="true" />
                                ) : (
                                  <Plus size={14} aria-hidden="true" />
                                )}
                                <span>
                                  {addedId === item.id
                                    ? '추가됨'
                                    : itemReadiness.status === 'in-sequence'
                                      ? `수업안 #${itemReadiness.orderNumber} 포함`
                                      : '동작 추가'}
                                </span>
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {filtered.length > 0 ? (
                <div className="movement-card-grid" ref={cardGridRef}>
                  {filtered.slice(0, notesVisibleCount).map((exercise) => {
                    const provenance = getMovementProvenance(exercise);
                    const reviewState = getExerciseReviewState(exercise);
                    const approved = isExerciseAutoEligible(exercise);
                    const isIdea = isMovementIdeaExercise(exercise);
                    const ideaMeta = isIdea ? readMovementIdeaDraft(exercise) : null;
                    const patterns = getMotionPatternReferences(exercise.id);
                    const sourceOnly =
                      getExpandedMovementVisualBinding(exercise)?.nativeMotionAvailable === false;
                    const cardMotion = sourceOnly
                      ? null
                      : getCatalogContinuousMotionAsset(exercise);
                    const isFavorite = exercise.favoriteTag !== 'none';
                    const readiness = evaluateCardSequenceReadiness(
                      exercise,
                      sequenceMovementSteps,
                      effectiveCriteria,
                      ownedEquipment,
                      ownedProps,
                    );
                    const inSequence = readiness.status === 'in-sequence';
                    const compareIndex = comparedExercises.findIndex(
                      (candidate) => candidate.id === exercise.id,
                    );
                    const isCompared = compareIndex >= 0;
                    const equipmentMeta = getExerciseEquipment(exercise);
                    const hasValidIdeaPhoto = Boolean(
                      ideaMeta?.photoDataUrl && !brokenPhotoIds[exercise.id],
                    );
                    const lastTaught = getExerciseLastTaughtInfo(
                      exercise.id,
                      historyLogs,
                      activeTargetGroupId,
                    );
                    return (
                      <PfMovementCard
                        variant={isIdea ? 'idea' : 'catalog'}
                        selected={inSequence}
                        data-readiness={readiness.status}
                        className={`movement-card movement-${exercise.apparatus} ${
                          inSequence ? 'is-in-sequence' : ''
                        } ${inspectedExerciseId === exercise.id ? 'is-inspected' : ''} ${
                          isCompared ? 'is-compared' : ''
                        }`.trim()}
                        key={exercise.id}
                      >
                        <div className="movement-card-art pf-p06-3d-art">
                          <button
                            type="button"
                            className="movement-art-trigger pf-p06-3d-trigger"
                            aria-label={`${exercise.nameKo} 상세 보기`}
                            onClick={() =>
                              isIdea && onOpenIdeaSheet
                                ? onOpenIdeaSheet(exercise)
                                : onOpenYouTubePreview(exercise)
                            }
                            aria-describedby={`motion-caption-${exercise.id}`}
                          >
                            {hasValidIdeaPhoto && ideaMeta?.photoDataUrl ? (
                              <img
                                src={ideaMeta.photoDataUrl}
                                alt=""
                                aria-hidden="true"
                                className="pf-p06-3d-img"
                                loading="lazy"
                                onError={() =>
                                  setBrokenPhotoIds((previous) => ({
                                    ...previous,
                                    [exercise.id]: true,
                                  }))
                                }
                              />
                            ) : (
                              <ExerciseMotionArtwork
                                exercise={exercise}
                                className="pf-p06-motion-art"
                              />
                            )}
                            <span className="pf-b05-card-overlay-top" aria-hidden="true">
                              <span className="pf-b05-pill is-dark">
                                {APPARATUS_LABELS[exercise.apparatus].ko}
                              </span>
                            </span>
                            <span className="pf-unified-card-preview-cue" aria-hidden="true">
                              3D · 큐 보기
                            </span>
                            <span
                              className="art-caption sr-only"
                              id={`motion-caption-${exercise.id}`}
                            >
                              {sourceOnly
                                ? `${exercise.nameKo} · 제작자 영상 참고`
                                : `${cardMotion?.visualAsset.archetypeTitleKo ?? exercise.nameKo} · 동작 패턴 도해`}
                            </span>
                          </button>
                          <button
                            type="button"
                            className={`movement-heart ${isFavorite ? 'is-saved' : ''}`}
                            onClick={() =>
                              setExerciseFavoriteTag(exercise.id, isFavorite ? 'none' : 'signature')
                            }
                            aria-label={`${exercise.nameKo} 즐겨찾기 ${isFavorite ? '해제' : '추가'}`}
                            aria-pressed={isFavorite}
                            title={`즐겨찾기: ${FAVORITE_TAG_META[exercise.favoriteTag].label}`}
                          >
                            <Heart size={17} fill={isFavorite ? 'currentColor' : 'none'} />
                          </button>
                        </div>
                        <div className="movement-card-content">
                          <div className="movement-card-tags">
                            {readiness.status === 'in-sequence' && (
                              <PfBadge tone="sage" className="movement-selected-badge">
                                <Check size={11} aria-hidden="true" /> {readiness.label}
                              </PfBadge>
                            )}
                            {readiness.status === 'family-conflict' && (
                              <PfBadge
                                tone="neutral"
                                className="atlas-card-conflict-badge"
                                data-testid={`card-conflict-${exercise.id}`}
                              >
                                {readiness.label}
                              </PfBadge>
                            )}
                            {readiness.status === 'criteria-mismatch' && (
                              <PfBadge
                                tone="neutral"
                                className="atlas-card-mismatch-badge"
                                data-testid={`card-mismatch-${exercise.id}`}
                              >
                                {readiness.label}
                              </PfBadge>
                            )}
                            <PfBadge tone="neutral">
                              {LEVEL_NAMES[exercise.level]} · Lv {exercise.level}
                            </PfBadge>
                            <PfBadge tone="neutral" className="movement-position-badge">
                              {POSITION_LABELS[exercise.bodyPosition].ko}
                            </PfBadge>
                            <PfBadge tone="neutral">
                              <Clock3 size={12} />
                              {exercise.defaultDurationMin}분
                              {exercise.isUnilateral ? ' · 양쪽 포함' : ''}
                            </PfBadge>
                            {equipmentMeta.requiredProps.slice(0, 2).map((propId) => (
                              <PfBadge key={propId} tone="neutral" className="movement-prop-badge">
                                {propLabel(propId)}
                              </PfBadge>
                            ))}
                            <SpringVisualPills springs={exercise.springs} />
                          </div>
                          <h2>
                            <button
                              type="button"
                              aria-expanded={inspectedExerciseId === exercise.id}
                              onClick={(event) =>
                                isIdea && onOpenIdeaSheet
                                  ? onOpenIdeaSheet(exercise)
                                  : inspectExercise(exercise, event.currentTarget)
                              }
                            >
                              {exercise.nameKo}
                            </button>
                          </h2>
                          <p className="movement-english">{exercise.nameEn}</p>
                          <PfAiStatusBadge
                            kind={
                              isIdea
                                ? ideaMeta?.triedByInstructor
                                  ? 'tried-memo'
                                  : 'creative-memo'
                                : approved
                                  ? 'instructor-reviewed'
                                  : 'review-pending'
                            }
                            className={`movement-review-status review-${reviewState}`}
                          >
                            {isIdea
                              ? ideaMeta?.triedByInstructor
                                ? '직접 해봄 · 주관적 메모'
                                : '내 창작 메모 · 전문가 검증 아님'
                              : approved
                                ? '내 개인 검토 완료'
                                : reviewState === 'stale'
                                  ? '동작 정보 변경 · 다시 검토 필요'
                                  : '개인 검토 전'}
                          </PfAiStatusBadge>
                          <p className="movement-target">
                            {isIdea
                              ? ideaMeta?.subjectiveFeeling
                                ? `느낌 메모: ${ideaMeta.subjectiveFeeling}`
                                : ideaMeta?.ideaLine || exercise.cues[0]
                              : exercise.targetMuscles.slice(0, 3).join(' · ') ||
                                exercise.cues[0] ||
                                '체간 안정 · 호흡 연결'}
                          </p>
                          {exercise.targetMuscles.length > 0 && (
                            <div className="movement-card-focus-tags" aria-label="타겟 부위 태그">
                              {exercise.targetMuscles.slice(0, 3).map((muscle) => {
                                const isTagSelected =
                                  filters.search.trim().toLocaleLowerCase() ===
                                  muscle.trim().toLocaleLowerCase();
                                return (
                                  <button
                                    type="button"
                                    key={muscle}
                                    className={`movement-focus-tag ${
                                      isTagSelected ? 'is-selected' : ''
                                    }`.trim()}
                                    aria-pressed={isTagSelected}
                                    aria-label={`${muscle} 태그로 검색`}
                                    onClick={() => update('search', isTagSelected ? '' : muscle)}
                                  >
                                    #{muscle}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                          <div className="movement-provenance">
                            <span className={`source-dot source-${provenance.kind}`} />
                            {exercise.sourceReference
                              ? `원출처 보존 · ${exercise.sourceReference.publisher}`
                              : provenance.shortLabel}
                            {!equipmentMeta.requirementsKnown && (
                              <span className="movement-requirements-unknown">
                                요구 조건 미확인
                              </span>
                            )}
                            {recent.has(exercise.id) && (
                              <span className="movement-recent">최근 {lastTaught.count}회</span>
                            )}
                          </div>
                          {sourceOnly ? (
                            <div className="ml-card-patterns">
                              <p>
                                동작별 제작자 영상 <span>· 원문·제목 확인</span>
                              </p>
                              <button type="button" onClick={() => onOpenYouTubePreview(exercise)}>
                                <Play size={13} /> {exercise.nameKo} 영상 보기
                              </button>
                            </div>
                          ) : patterns.length > 0 ? (
                            <div className="ml-card-patterns">
                              <p>
                                관련 패턴 도해 {patterns.length}종 <span>· 참고용 초안</span>
                              </p>
                              {patterns.map((pattern) => {
                                const isPatternSelected =
                                  previewReference?.family === pattern.family &&
                                  previewReference?.variantId === pattern.variantId;
                                return (
                                  <button
                                    type="button"
                                    key={`${pattern.family}-${pattern.variantId}`}
                                    className={isPatternSelected ? 'is-selected' : undefined}
                                    aria-pressed={isPatternSelected}
                                    onClick={(event) =>
                                      openPatternPreview(pattern, event.currentTarget)
                                    }
                                  >
                                    <Play size={13} /> {pattern.title} 보기
                                  </button>
                                );
                              })}
                            </div>
                          ) : cardMotion ? (
                            <div className="ml-card-patterns">
                              <p>
                                기구학 연속·3단계 도해 1종 <span>· 출처 대조 확인</span>
                              </p>
                              <button
                                type="button"
                                className={
                                  previewCatalogMotionId === exercise.id ? 'is-selected' : undefined
                                }
                                aria-pressed={previewCatalogMotionId === exercise.id}
                                onClick={(event) =>
                                  openCatalogMotionPreview(exercise.id, event.currentTarget)
                                }
                              >
                                <Play size={13} /> {exercise.nameKo} 기구학 도해 보기
                              </button>
                            </div>
                          ) : null}
                          <div className="movement-card-footer">
                            <div className="atlas-card-secondary-actions">
                              <PfButton
                                variant="ghost"
                                onClick={() =>
                                  isIdea && onOpenIdeaSheet
                                    ? onOpenIdeaSheet(exercise)
                                    : onOpenYouTubePreview(exercise)
                                }
                              >
                                {isIdea ? '다시 열기 · 느낌/수정' : '자세히 보기'}{' '}
                                <ArrowUpRight size={14} />
                              </PfButton>
                              <button
                                type="button"
                                className={`atlas-compare-toggle ${
                                  isCompared ? 'is-compared' : ''
                                }`.trim()}
                                aria-pressed={isCompared}
                                aria-label={`${exercise.nameKo} 비교 담기`}
                                onClick={(event) =>
                                  toggleCompareExercise(exercise, event.currentTarget)
                                }
                              >
                                {isCompared ? (
                                  <Check size={14} aria-hidden="true" />
                                ) : (
                                  <Layers size={14} aria-hidden="true" />
                                )}
                                <span>{isCompared ? `비교 중 (${compareIndex + 1})` : '비교'}</span>
                              </button>
                            </div>
                            <button
                              type="button"
                              className={`movement-add ${
                                addedId === exercise.id
                                  ? 'just-added'
                                  : inSequence
                                    ? 'is-in-sequence-cta'
                                    : ''
                              }`.trim()}
                              onClick={() => addExercise(exercise)}
                              aria-label={`${exercise.nameKo} 수업안에 추가`}
                            >
                              {addedId === exercise.id || inSequence ? (
                                <Check size={16} />
                              ) : (
                                <Plus size={16} />
                              )}
                              <span>
                                {addedId === exercise.id
                                  ? '추가됨'
                                  : readiness.status === 'in-sequence'
                                    ? `수업안 #${readiness.orderNumber} 포함`
                                    : '동작 추가'}
                              </span>
                            </button>
                          </div>
                        </div>
                      </PfMovementCard>
                    );
                  })}
                </div>
              ) : (
                <div className="library-empty panel" role="status" aria-live="polite">
                  <Search size={29} aria-hidden="true" />
                  <h2 id="atlas-empty-heading">조건에 맞는 동작이 없어요.</h2>
                  {(filters.search.trim() ||
                    activeFilterCount > 0 ||
                    exerciseBrowseScope === 'owned') && (
                    <p className="library-empty-context" data-testid="atlas-empty-filter-summary">
                      {filters.search.trim() ? `‘${filters.search.trim()}’ 검색어` : ''}
                      {filters.search.trim() && activeFilterCount > 0 ? ' · ' : ''}
                      {activeFilterCount > 0
                        ? `필터 ${activeFilterCount}개 적용 중 (${activeFilterChips
                            .filter((chip) => chip.key !== 'search')
                            .map((chip) => chip.label)
                            .join(', ')})`
                        : ''}
                      {exerciseBrowseScope === 'owned'
                        ? `${filters.search.trim() || activeFilterCount > 0 ? ' · ' : ''}내 보유 장비 범위`
                        : ''}
                    </p>
                  )}
                  <p className="muted">
                    {exerciseBrowseScope === 'owned'
                      ? '내 보유 장비 범위에서 일치하는 동작이 없습니다. 설정의 기구·소도구 또는 검색 조건을 확인해 주세요.'
                      : '검색어를 줄이거나 필터를 조정해 보세요.'}
                    <br />
                    직접 찾은 유튜브 레퍼런스도 추가할 수 있어요.
                  </p>
                  <div
                    className="library-empty-actions"
                    role="group"
                    aria-label="빈 검색 결과 복구"
                  >
                    {filters.search.trim() && (
                      <PfButton
                        variant="secondary"
                        onClick={clearSearch}
                        aria-describedby="atlas-empty-heading"
                      >
                        검색어 지우기
                      </PfButton>
                    )}
                    {hasSearchOrFilters && (
                      <PfButton variant="secondary" onClick={resetFilters}>
                        검색·필터 초기화
                      </PfButton>
                    )}
                    <PfButton
                      variant="primary"
                      onClick={() => {
                        setExerciseBrowseScope('all');
                        resetFilters();
                      }}
                    >
                      전체 동작 보기
                    </PfButton>
                    <PfButton variant="secondary" onClick={onOpenClipper}>
                      <Youtube size={16} /> 참조 추가
                    </PfButton>
                  </div>
                </div>
              )}
              {filtered.length > notesVisibleCount && (
                <div className="library-load-more">
                  <p>
                    {Math.min(notesVisibleCount, filtered.length)} / {filtered.length}개 동작 노트
                  </p>
                  <PfButton
                    variant="secondary"
                    onClick={() => {
                      const firstNewIndex = notesVisibleCount;
                      setNotesVisible({
                        signature: notesSignature,
                        limit: notesVisibleCount + 12,
                      });
                      scheduleRaf(() => {
                        const cards =
                          cardGridRef.current?.querySelectorAll<HTMLElement>('.movement-card');
                        const nextCardButton =
                          cards?.[firstNewIndex]?.querySelector<HTMLElement>('h2 button');
                        nextCardButton?.focus();
                      });
                    }}
                  >
                    동작 노트 더 보기 <Plus size={14} />
                  </PfButton>
                </div>
              )}
            </div>
          </div>
          <section className="library-reference-tools" aria-label="동작 도해와 참고 자료">
            <details className="library-asset-status pf-shift-left-audit-only">
              <summary>
                <span>도해 초안 {MOTION_PATTERN_REFERENCES.length}개</span>
                <span className="library-asset-status-warning">전문가 검토 전</span>
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              <div className="ml-inventory" aria-label="모션 자산 현황">
                <p>
                  <strong>{MOTION_PATTERN_REFERENCES.length}</strong>
                  <span>직접 제작한 도해 초안</span>
                </p>
                <p>
                  <strong>0</strong>
                  <span>정확히 일치하는 모션</span>
                </p>
                <p>
                  <strong>0</strong>
                  <span>전문가 검토 완료</span>
                </p>
              </div>
            </details>
            <p className="library-asset-status-note pf-shift-left-audit-only">
              관련 패턴 참고용 · 검증된 운동 시범이 아닙니다.
            </p>
            <details
              className="library-motion-examples library-asset-status"
              open={showMotionExamples}
              onToggle={(event) => setShowMotionExamples(event.currentTarget.open)}
            >
              <summary>
                <span>동작 도해</span>
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              {showMotionExamples && (
                <KinematicSchematicShowcase
                  onQuickSearchKeyword={(keyword) => {
                    update('search', keyword);
                    focusSearch();
                  }}
                />
              )}
            </details>
            <details
              className="library-apparatus-reference library-asset-status"
              open={showApparatusGuide}
              onToggle={(event) => setShowApparatusGuide(event.currentTarget.open)}
            >
              <summary>
                <span>기구 설정 참고</span>
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              {showApparatusGuide && (
                <ApparatusVisualGuideRibbon
                  activeApparatusId={filters.equipment[0] ?? 'reformer'}
                  mode="atlas"
                  onSelectApparatus={(id) => {
                    update('equipment', [id]);
                    focusSearch();
                  }}
                />
              )}
            </details>
          </section>
          {!filters.search && activeFilterCount === 0 && (
            <details
              className="ml-pattern-drafts"
              open={showPatternDrafts}
              onToggle={(event) => {
                const open = event.currentTarget.open;
                setShowPatternDrafts(open);
                if (
                  !open &&
                  previewTrigger.current &&
                  event.currentTarget.contains(previewTrigger.current)
                ) {
                  const summary = event.currentTarget.querySelector('summary');
                  setPreviewReference(null);
                  setPreviewCatalogMotionId(null);
                  scheduleRaf(() => {
                    if (summary?.isConnected) summary.focus({ preventScroll: true });
                  });
                }
              }}
            >
              <summary aria-label="패턴 도해 초안" aria-controls="atlas-pattern-draft-list">
                <span>패턴 도해 초안</span>
                <small>{PATTERN_STUDIES.length}종 · 검토용</small>
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              {showPatternDrafts && (
                <section
                  id="atlas-pattern-draft-list"
                  className="ml-pattern-discovery"
                  aria-label="패턴 도해 초안 목록"
                >
                  <div className="ml-section-heading">
                    <h2>공통 움직임별 초안</h2>
                    <button type="button" onClick={() => update('motionDraft', 'proposal')}>
                      관련 도해 있는 노트 <ArrowUpRight size={15} />
                    </button>
                  </div>
                  <p>관련 동작의 공통 움직임을 비교·검토할 때 쓰는 제작 중 도해입니다.</p>
                  <div className="ml-pattern-rail">
                    {PATTERN_STUDIES.slice(
                      patternPage * PATTERNS_PER_PAGE,
                      (patternPage + 1) * PATTERNS_PER_PAGE,
                    ).map((reference) => {
                      const isPatternSelected =
                        previewReference?.family === reference.family &&
                        previewReference?.variantId === reference.variantId;
                      return (
                        <button
                          type="button"
                          className={`ml-pattern-tile ${isPatternSelected ? 'is-selected' : ''}`.trim()}
                          key={`${reference.family}-${reference.variantId}`}
                          onClick={(event) => openPatternPreview(reference, event.currentTarget)}
                          aria-label={`${reference.title} 도해 초안 보기`}
                          aria-pressed={isPatternSelected}
                        >
                          <div className="ml-pattern-tile-art">
                            <MotionPatternThumbnail reference={reference} />
                            <span>도해 초안</span>
                          </div>
                          <strong>{reference.title}</strong>
                          <span className="ml-pattern-tile-link">
                            패턴 참고 <Play size={12} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="ml-pattern-pages">
                    <span>
                      {patternPage * PATTERNS_PER_PAGE + 1}–
                      {Math.min((patternPage + 1) * PATTERNS_PER_PAGE, PATTERN_STUDIES.length)} /{' '}
                      {PATTERN_STUDIES.length}개 초안
                    </span>
                    <button
                      type="button"
                      disabled={patternPage === 0}
                      onClick={() => setPatternPage((page) => page - 1)}
                    >
                      이전 도해
                    </button>
                    <button
                      type="button"
                      disabled={(patternPage + 1) * PATTERNS_PER_PAGE >= PATTERN_STUDIES.length}
                      onClick={() => setPatternPage((page) => page + 1)}
                    >
                      다음 도해
                    </button>
                  </div>
                </section>
              )}
            </details>
          )}

          {(previewReference || previewCatalogMotionId) && (
            <section className="ml-direct-preview" aria-label="선택한 패턴 도해 미리보기">
              <div className="ml-preview-heading">
                <h2 tabIndex={-1} ref={previewHeading}>
                  {previewReference ? '패턴 도해 미리보기' : '기구학 연속 도해 미리보기'}
                </h2>
                <button
                  type="button"
                  onClick={closePatternPreview}
                  aria-label="패턴 도해 미리보기 닫기"
                >
                  <X size={18} />
                </button>
              </div>
              {previewReference ? (
                <MotionPatternPreview
                  key={`${previewReference.family}-${previewReference.variantId}`}
                  reference={previewReference}
                />
              ) : previewCatalogMotionAsset ? (
                <CatalogMotionInteractivePlayer
                  key={previewCatalogMotionId}
                  asset={previewCatalogMotionAsset}
                />
              ) : null}
              {(() => {
                const previewExercise = previewReference
                  ? exercises.find((item) => previewReference.intendedExerciseIds.includes(item.id))
                  : previewCatalogMotionId
                    ? exercises.find((item) => item.id === previewCatalogMotionId)
                    : undefined;
                if (!previewExercise) return null;
                const previewApproved = isExerciseAutoEligible(previewExercise);
                return (
                  <section
                    className="ml-preview-exercise-summary"
                    aria-label="연결 동작 설명·주의점 및 동작 추가"
                  >
                    <div className="ml-preview-exercise-header">
                      <strong>연결 동작 노트 · {previewExercise.nameKo}</strong>
                      <span>
                        {previewApproved
                          ? '내 검토 기록 있음 · 전문가 검증 아님'
                          : '개인 검토 전 · 직접 추가 가능'}
                      </span>
                    </div>
                    {previewExercise.cues.length > 0 && (
                      <div className="ml-preview-exercise-cues">
                        <h4>동작 설명·티칭 큐</h4>
                        <ul>
                          {previewExercise.cues.slice(0, 3).map((cue) => (
                            <li key={cue}>{cue}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {previewExercise.precautions?.trim() && (
                      <div className="ml-preview-exercise-precautions">
                        <h4>주의점·금기 사항</h4>
                        <p>{previewExercise.precautions}</p>
                      </div>
                    )}
                    <div className="ml-preview-exercise-actions">
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => onOpenYouTubePreview(previewExercise)}
                      >
                        노트 상세·검토 열기
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => addExercise(previewExercise)}
                      >
                        <Plus size={15} aria-hidden="true" /> 동작 추가
                      </button>
                    </div>
                  </section>
                );
              })()}
            </section>
          )}

          <details className="library-public-references">
            <summary>
              <span>
                <ExternalLink size={14} /> 공개 참고 자료와 이용 범위
              </span>
              <ChevronDown size={15} />
            </summary>
            <p>
              한국어 용어와 일반 운동 분류를 확인할 수 있는 원문입니다. 이 페이지의
              영상·이미지·설명을 동작 카드로 가져오지 않았습니다.
            </p>
            <div>
              {PUBLIC_REFERENCES.map((reference) => (
                <a
                  key={reference.url}
                  href={reference.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="reference-publisher">{reference.publisher} · 원문 링크</span>
                  <strong>
                    {reference.title}
                    <ArrowUpRight size={13} />
                  </strong>
                  <span>{reference.scope}</span>
                  <small>{reference.rights}</small>
                </a>
              ))}
            </div>
            <p className="reference-checked">
              출처 페이지와 이용 표기 확인: 2026.11.04 · 자료의 공개나 이용 표기가 동작의 적합성을
              보증하지 않습니다.
            </p>
          </details>
          <details className="ml-review-details pf-shift-left-audit-only">
            <summary>검토와 수업 사용 기준</summary>
            <p>
              기본 동작은 개인 검토 기록 전에도 직접 수업안에 담을 수 있으며, 자동 추천·AI 초안
              구성에는 내 강사 검토 기록이 있는 항목만 사용됩니다. 현재 내 강사 검토{' '}
              {exercises.filter(isExerciseAutoEligible).length}개 / {exercises.length}개 · 자격 인증
              미확인.
            </p>
            <p>
              {MOTION_PATTERN_REFERENCES.length}개 저작 도해 초안은 관련 패턴을 비교하기 위한
              자료이며, 어느 동작의 정확한 시범이나 전문가 승인을 뜻하지 않습니다.
            </p>
            <div className="library-notes-heading">
              <h2>동작 노트</h2>
              <p>
                직접 작성한 계획 자료{' '}
                {
                  exercises.filter(
                    (exercise) => getMovementProvenance(exercise).kind === 'original',
                  ).length
                }
                개 · 기존 출처 대조 자료{' '}
                {
                  exercises.filter((exercise) => getMovementProvenance(exercise).kind === 'legacy')
                    .length
                }
                개
                {exercises.some((exercise) => getMovementProvenance(exercise).kind === 'manual')
                  ? ' · 직접 등록한 참조 포함'
                  : ''}
              </p>
            </div>
            {(onOpenStudy || onOpenMotionDrafts) && (
              <div className="library-learning-actions">
                {onOpenStudy && (
                  <PfButton variant="text" onClick={() => onOpenStudy()}>
                    동작 연습 <ArrowUpRight size={15} />
                  </PfButton>
                )}
                {onOpenMotionDrafts && (
                  <PfButton variant="text" onClick={() => onOpenMotionDrafts()}>
                    기존 17종 제작 실험실 <ArrowUpRight size={15} />
                  </PfButton>
                )}
              </div>
            )}
            <OwnedEquipmentEditor />
          </details>
          <p className="library-endnote">
            움직임의 이름은 시작점입니다. 순서와 강도는 오늘의 수업에 맞게 조정하세요.
          </p>
        </div>
      )}
      <div
        className="ml-selection-return"
        data-has-selection={selectedCount > 0}
        data-pinned={selectedCount > 0 && collection === 'notes'}
      >
        <p>
          <strong>{selectedCount}개</strong>
          <span>현재 수업안에 담긴 동작</span>
        </p>
        <button type="button" onClick={() => setActiveTab('workbench')}>
          수업 구성으로 돌아가기 <ArrowUpRight size={17} />
        </button>
        {sequenceMovementSteps.length > 0 && (
          <div className="atlas-selection-sequence-strip" aria-label="현재 수업안 동작 순서">
            <span className="atlas-selection-total-time">
              계획 {formatSecondsToMMSS(sequenceTotalSeconds)}
            </span>
            <ul className="atlas-selection-sequence-list">
              {sequenceMovementSteps.slice(0, 4).map((entry) => {
                const stepExercise = entry.exercise;
                if (!stepExercise) return null;
                return (
                  <li key={entry.step.stepId}>
                    <button
                      type="button"
                      className="atlas-selection-step-chip"
                      aria-label={`담긴 동작 ${entry.orderNumber}번 ${stepExercise.nameKo} 정보 보기`}
                      onClick={(event) => inspectExercise(stepExercise, event.currentTarget)}
                    >
                      #{entry.orderNumber} {stepExercise.nameKo}
                    </button>
                  </li>
                );
              })}
            </ul>
            {sequenceMovementSteps.length > 4 && (
              <span className="atlas-selection-more">+{sequenceMovementSteps.length - 4}개 더</span>
            )}
          </div>
        )}
      </div>
      {(sourceToPlan || ownNoteOpen) && (
        <SourceNoteDialog
          key={sourceToPlan?.id ?? 'own-movement'}
          reference={sourceToPlan ?? undefined}
          onClose={() => {
            setSourceToPlan(null);
            setOwnNoteOpen(false);
          }}
          onSaved={(exercise) => {
            setSourceToPlan(null);
            setOwnNoteOpen(false);
            onOpenYouTubePreview(exercise);
          }}
        />
      )}
      <div
        className={`library-toast ${toast?.success === false ? 'is-error' : ''}`}
        role={toast?.success === false ? 'alert' : 'status'}
        aria-live={toast?.success === false ? 'assertive' : 'polite'}
        style={toast?.success === false ? { background: '#794414' } : undefined}
      >
        {toast && (
          <>
            {toast.success ? <Check size={17} /> : <Info size={17} />}
            {toast.message}
          </>
        )}
      </div>
    </div>
  );
};
