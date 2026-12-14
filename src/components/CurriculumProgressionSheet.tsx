import React, { Suspense, lazy, useCallback, useMemo, useState } from 'react';
import { Activity, ArrowRight, BookmarkPlus, CalendarRange, Check, Copy, Layers, Orbit } from 'lucide-react';
import { APPARATUS_LABELS, INITIAL_HISTORY_LOGS } from '../data/pilatesCatalog';
import { getLastStorageError, usePilatesStore } from '../store/usePilatesStore';
import type { ApparatusType, DifficultyLevel } from '../types/pilates';
import { prefetchSequenceLeadMeshesOffThread } from '../utils/atelierGlbViewportGeometry';
import {
  buildSavedSequenceFromWeekDraft,
  CURRICULUM_THEME_OPTIONS,
  formatFourWeekCurriculumAndTrendReportKo,
  generateFourWeekCurriculum,
  type CurriculumThemeId,
  type ProgressiveWeekDraft,
} from '../utils/fourWeekProgressionEngine';
import { buildFourWeekGroupChainEfficiencyTrend } from '../utils/sessionChainTransitionAnalytics';
import { PfBadge, PfButton, PfInput, PfSelect } from '../design-system';

const LazySequenceGlbRehearsalDialog = lazy(() =>
  import('./SequenceGlbRehearsalDialog').then((m) => ({
    default: m.SequenceGlbRehearsalDialog,
  })),
);

interface CurriculumProgressionSheetProps {
  onSavedBatch?: (message: string) => void;
  onOpenedWeekInWorkbench?: (message: string) => void;
}

const SAMPLE_HISTORY_ID_SET = new Set(INITIAL_HISTORY_LOGS.map((item) => item.id));

export const CurriculumProgressionSheet: React.FC<CurriculumProgressionSheetProps> = ({
  onSavedBatch,
  onOpenedWeekInWorkbench,
}) => {
  const exercises = usePilatesStore((s) => s.exercises);
  const classGroups = usePilatesStore((s) => s.classGroups);
  const historyLogs = usePilatesStore((s) => s.historyLogs);
  const reformerBrand = usePilatesStore((s) => s.reformerBrand);
  const activeTargetMinutes = usePilatesStore((s) => s.activeTargetMinutes);
  const applyPresetDraft = usePilatesStore((s) => s.applyPresetDraft);
  const setActiveTab = usePilatesStore((s) => s.setActiveTab);

  const [themeId, setThemeId] = useState<CurriculumThemeId>('posture-core');
  const [apparatus, setApparatus] = useState<ApparatusType>('reformer');
  const [baseLevel, setBaseLevel] = useState<DifficultyLevel>('1.0');
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    () => classGroups[0]?.id ?? 'custom',
  );
  const [groupLabelKo, setGroupLabelKo] = useState<string>(
    () => classGroups[0]?.name ?? '화·목 저녁 A반',
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [reportPreviewOpen, setReportPreviewOpen] = useState<boolean>(false);
  const [rehearsalWeek, setRehearsalWeek] = useState<ProgressiveWeekDraft | null>(null);
  const [copiedSnapshot, setCopiedSnapshot] = useState<{
    readonly reportText: string;
    readonly statusKo: string;
  } | null>(null);

  const exercisesById = useMemo(
    () => new Map(exercises.map((ex) => [ex.id, ex])),
    [exercises],
  );

  const actualHistoryLogs = useMemo(
    () => historyLogs.filter((log) => !SAMPLE_HISTORY_ID_SET.has(log.id)),
    [historyLogs],
  );

  const priorFourWeekTrend = useMemo(() => {
    if (!selectedGroupId || selectedGroupId === 'custom') return null;
    return buildFourWeekGroupChainEfficiencyTrend({
      logs: actualHistoryLogs,
      exercisesById,
      groupId: selectedGroupId,
    });
  }, [actualHistoryLogs, exercisesById, selectedGroupId]);

  const curriculum = useMemo(
    () =>
      generateFourWeekCurriculum({
        exercises,
        themeId,
        apparatus,
        baseLevel,
        targetMinutes: activeTargetMinutes || 50,
        groupLabelKo,
        priorFourWeekTrend,
      }),
    [
      exercises,
      themeId,
      apparatus,
      baseLevel,
      activeTargetMinutes,
      groupLabelKo,
      priorFourWeekTrend,
    ],
  );

  const fullCurriculumReportText = useMemo(
    () =>
      curriculum
        ? formatFourWeekCurriculumAndTrendReportKo({
            curriculum,
            priorFourWeekTrend,
          })
        : '',
    [curriculum, priorFourWeekTrend],
  );

  const copiedReport =
    Boolean(fullCurriculumReportText) &&
    copiedSnapshot?.reportText === fullCurriculumReportText;
  const copyStatusMessageKo = copiedReport ? copiedSnapshot?.statusKo ?? null : null;

  const handleCopyCurriculumReport = useCallback(async () => {
    if (!curriculum || !fullCurriculumReportText) return;
    let wroteClipboard = false;
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      try {
        await navigator.clipboard.writeText(fullCurriculumReportText);
        wroteClipboard = true;
      } catch {
        wroteClipboard = false;
      }
    }
    if (!wroteClipboard) {
      setReportPreviewOpen(true);
    }
    setCopiedSnapshot({
      reportText: fullCurriculumReportText,
      statusKo: wroteClipboard
        ? `'${curriculum.groupLabelKo}' 최근 4주 체인·전환 요약 및 1~4주차 커리큘럼 설계안 리포트를 클립보드에 복사했습니다.`
        : `'${curriculum.groupLabelKo}' 4주 요약·설계안 리포트를 아래 미리보기에 펼쳤습니다. 직접 선택해 복사할 수 있습니다.`,
    });
  }, [curriculum, fullCurriculumReportText]);

  const handleSelectGroup = (nextGroupId: string) => {
    setSelectedGroupId(nextGroupId);
    if (nextGroupId !== 'custom') {
      const found = classGroups.find((g) => g.id === nextGroupId);
      if (found) {
        setGroupLabelKo(found.name);
        setBaseLevel(found.defaultLevel);
      }
    }
  };

  const handleSaveAllFourWeeks = () => {
    if (!curriculum) return;
    const nowMs = Date.now();
    const created = curriculum.weeks.map((wk, idx) =>
      buildSavedSequenceFromWeekDraft(wk, new Date(nowMs + idx * 1000).toISOString()),
    );
    usePilatesStore.setState((prev) => ({
      savedSequences: [...created.reverse(), ...prev.savedSequences],
      saveFeedback: `‘${curriculum.groupLabelKo}’ 4주 커리큘럼(1~4주차 총 4개 시퀀스)을 보관함에 일괄 저장했습니다.`,
    }));
    const storageErr = getLastStorageError() ?? usePilatesStore.getState().persistenceError;
    const msg =
      storageErr ??
      `‘${curriculum.groupLabelKo}’ 1~4주차 점진 커리큘럼 4개 시퀀스를 보관함에 저장했습니다.`;
    setSavedNotice(msg);
    onSavedBatch?.(msg);
  };

  const handleLoadSingleWeek = (week: ProgressiveWeekDraft) => {
    const expected = usePilatesStore.getState();
    const res = applyPresetDraft(
      {
        steps: week.steps,
        title: week.title,
        subtitle: week.subtitle,
        targetMinutes: week.targetMinutes,
      },
      'replace',
      expected,
    );
    if (res.success) {
      onOpenedWeekInWorkbench?.(res.message);
      setActiveTab('workbench');
    } else {
      setSavedNotice(res.message);
    }
  };

  if (!curriculum) return null;

  return (
    <section
      className="pf-v70-curriculum-card"
      data-testid="curriculum-progression-sheet"
      aria-label="4주 점진 커리큘럼 자동 편성"
    >
      <div className="pf-v70-curriculum-head">
        <div>
          <span className="pf-studio-kicker-pill">4-WEEK PROGRESSIVE CURRICULUM</span>
          <h3>4주 점진 클래스 커리큘럼 원클릭 생성</h3>
          <p className="muted">
            1주차 정렬·인지부터 4주차 통합 플로우까지 난이도와 레이어가 자연스럽게 이어지며, 선택한
            그룹의 최근 4주 체인 편중과 전환 효율을 읽어 1~4주차 비중을 자동 보정합니다.
          </p>
        </div>
        <div
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <PfButton
            variant="secondary"
            data-testid="curriculum-copy-4week-report-btn"
            aria-label={`${curriculum.groupLabelKo} 최근 4주 체인·전환 요약 및 4주 커리큘럼 설계안 리포트 복사`}
            onClick={() => void handleCopyCurriculumReport()}
          >
            {copiedReport ? <Check size={15} /> : <Copy size={15} />}{' '}
            {copiedReport ? '4주 요약·설계안 복사됨' : '4주 요약·설계안 리포트 복사'}
          </PfButton>
          <PfButton
            variant="primary"
            data-testid="curriculum-save-all-4weeks-btn"
            onClick={handleSaveAllFourWeeks}
          >
            <BookmarkPlus size={16} /> 1~4주차 시퀀스 일괄 보관
          </PfButton>
        </div>
      </div>

      {copyStatusMessageKo && (
        <p
          role="status"
          aria-live="polite"
          data-testid="curriculum-copy-report-status"
          style={{
            margin: '0 0 12px',
            padding: '8px 12px',
            borderRadius: '9px',
            background: '#EEF3ED',
            border: '1px solid rgba(30, 70, 54, 0.22)',
            color: '#1E4636',
            fontSize: '0.78rem',
            fontWeight: 600,
            lineHeight: 1.45,
            wordBreak: 'keep-all',
          }}
        >
          {copyStatusMessageKo}
        </p>
      )}

      <div className="pf-v70-curriculum-controls">
        {classGroups.length > 0 && (
          <label className="pf-v70-field">
            <span>이력 연동 그룹 선택</span>
            <PfSelect
              data-testid="curriculum-group-select"
              value={selectedGroupId}
              onChange={(e) => handleSelectGroup(e.target.value)}
            >
              {classGroups.map((grp) => (
                <option key={grp.id} value={grp.id}>
                  {grp.name}
                </option>
              ))}
              <option value="custom">직접 별칭 입력 (이력 미연동)</option>
            </PfSelect>
          </label>
        )}

        <label className="pf-v70-field">
          <span>커리큘럼 테마</span>
          <PfSelect
            data-testid="curriculum-theme-select"
            value={themeId}
            onChange={(e) => setThemeId(e.target.value as CurriculumThemeId)}
          >
            {CURRICULUM_THEME_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.labelKo}
              </option>
            ))}
          </PfSelect>
        </label>

        <label className="pf-v70-field">
          <span>주력 기구</span>
          <PfSelect
            data-testid="curriculum-apparatus-select"
            value={apparatus}
            onChange={(e) => setApparatus(e.target.value as ApparatusType)}
          >
            {(['reformer', 'cadillac', 'chair', 'barrel', 'mat'] as const).map((app) => (
              <option key={app} value={app}>
                {APPARATUS_LABELS[app].ko}
              </option>
            ))}
          </PfSelect>
        </label>

        <label className="pf-v70-field">
          <span>시작 난이도 (1주차)</span>
          <PfSelect
            data-testid="curriculum-level-select"
            value={baseLevel}
            onChange={(e) => setBaseLevel(e.target.value as DifficultyLevel)}
          >
            <option value="1.0">Lv 1.0 입문 → Lv 1.5 중급</option>
            <option value="1.5">Lv 1.5 중급 → Lv 2.0 심화</option>
            <option value="2.0">Lv 2.0 마스터리 집중</option>
          </PfSelect>
        </label>

        <label className="pf-v70-field">
          <span>대상 반·프로그램 별칭</span>
          <PfInput
            data-testid="curriculum-group-input"
            maxLength={40}
            value={groupLabelKo}
            onChange={(e) => {
              setGroupLabelKo(e.target.value);
              const exactGroup = classGroups.find((g) => g.name === e.target.value.trim());
              setSelectedGroupId(exactGroup ? exactGroup.id : 'custom');
            }}
            placeholder="예: 화·목 저녁 정렬 밸런스반"
          />
        </label>
      </div>

      <div
        data-testid="curriculum-4week-calibration-banner"
        data-calibration-applied={String(curriculum.calibration.applied)}
        data-compensation-target={curriculum.calibration.compensationTarget}
        data-spring-cluster-boost={String(curriculum.calibration.springClusteringBoost)}
        style={{
          padding: '10px 12px',
          borderRadius: '12px',
          background:
            curriculum.calibration.compensationTarget !== 'balanced' ? '#F6EAE4' : '#EEF3ED',
          border: '1px solid rgba(30, 70, 54, 0.14)',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          marginBottom: '12px',
          fontVariantNumeric: 'tabular-nums',
          wordBreak: 'keep-all',
        }}
      >
        <strong
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.84375rem',
            color:
              curriculum.calibration.compensationTarget !== 'balanced' ? '#9C4A32' : '#1E4636',
          }}
        >
          <Activity size={14} strokeWidth={1.7} aria-hidden="true" />
          <span>{curriculum.calibration.summaryBadgeKo}</span>
        </strong>
        <span style={{ fontSize: '0.78125rem', color: '#3D362E', lineHeight: 1.45 }}>
          {curriculum.calibration.detailReasonKo}
        </span>
      </div>

      <div className="pf-v70-week-grid" data-testid="curriculum-week-cards">
        {curriculum.weeks.map((wk) => (
          <div
            key={wk.weekNumber}
            className="pf-v70-week-card"
            data-testid={`curriculum-week-card-${wk.weekNumber}`}
          >
            <div className="pf-v70-week-top">
              <img
                src={wk.leadThumb3dUrl}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="pf-v70-week-thumb"
              />
              <div>
                <div className="pf-v70-week-badges">
                  <PfBadge tone={wk.weekNumber >= 3 ? 'brand' : 'sage'}>{wk.weekBadgeKo}</PfBadge>
                  <span className="pf-v70-layer-pill">
                    Lv {wk.level} ·{' '}
                    {wk.defaultLayer === 'easy'
                      ? '완화 레이어'
                      : wk.defaultLayer === 'hard'
                        ? '챌린지 레이어'
                        : '표준 레이어'}
                  </span>
                </div>
                <h4>{wk.phaseFocusKo}</h4>
                <p className="muted">{wk.coachingGoalKo}</p>
              </div>
            </div>

            <div
              data-testid={`curriculum-week-chain-badge-${wk.weekNumber}`}
              data-anterior-pct={String(wk.chainAnalytics.anteriorRatioPct)}
              data-posterior-pct={String(wk.chainAnalytics.posteriorRatioPct)}
              data-efficiency-score={String(wk.chainAnalytics.transitionEfficiencyScore)}
              style={{
                display: 'inline-flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 9px',
                borderRadius: '8px',
                background: '#EEF3ED',
                color: '#1E4636',
                fontSize: '0.75rem',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <span>
                전·후면 {wk.chainAnalytics.anteriorRatioPct}:{wk.chainAnalytics.posteriorRatioPct} ·
                전환 효율 {wk.chainAnalytics.transitionEfficiencyScore}점
              </span>
            </div>

            <div className="pf-v70-week-moves">
              <Layers size={13} aria-hidden="true" />
              <span>
                {wk.movementNamesKo.slice(0, 4).join(' → ')} 외{' '}
                {Math.max(0, wk.movementNamesKo.length - 4)}동작
              </span>
            </div>

            <div
              className="pf-v70-week-actions"
              style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}
            >
              <PfButton
                variant="secondary"
                data-testid={`curriculum-open-week-${wk.weekNumber}-btn`}
                onClick={() => handleLoadSingleWeek(wk)}
              >
                {wk.weekNumber}주차 작업대로 열기 <ArrowRight size={14} />
              </PfButton>
              <PfButton
                variant="secondary"
                data-testid={`curriculum-rehearse-3d-week-${wk.weekNumber}-btn`}
                aria-label={`${wk.weekNumber}주차 ${wk.phaseFocusKo} 3D 연속 리허설 열기`}
                onPointerEnter={() => {
                  if (wk.steps.length > 0) {
                    prefetchSequenceLeadMeshesOffThread({
                      steps: wk.steps,
                      exercisesById,
                    });
                  }
                }}
                onFocus={() => {
                  if (wk.steps.length > 0) {
                    prefetchSequenceLeadMeshesOffThread({
                      steps: wk.steps,
                      exercisesById,
                    });
                  }
                }}
                onClick={() => {
                  if (wk.steps.length > 0) {
                    prefetchSequenceLeadMeshesOffThread({
                      steps: wk.steps,
                      exercisesById,
                    });
                  }
                  setRehearsalWeek(wk);
                }}
              >
                <Orbit size={14} /> 3D 리허설
              </PfButton>
            </div>
          </div>
        ))}
      </div>

      <details
        data-testid="curriculum-report-preview-disclosure"
        open={reportPreviewOpen}
        onToggle={(e) =>
          setReportPreviewOpen((e.currentTarget as HTMLDetailsElement).open)
        }
        style={{
          marginTop: '12px',
          background: '#FAF8F3',
          border: '1px solid rgba(30, 70, 54, 0.14)',
          borderRadius: '10px',
          padding: '8px 11px',
        }}
      >
        <summary
          style={{
            cursor: 'pointer',
            fontSize: '0.78rem',
            fontWeight: 600,
            color: '#1E4636',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            wordBreak: 'keep-all',
          }}
        >
          <span>4주 체인·전환 요약 & 1~4주차 커리큘럼 설계안 리포트 미리보기</span>
          <span style={{ fontSize: '0.75rem', fontWeight: 500, color: '#646B62' }}>
            강사 기획서 · 팀 공유용
          </span>
        </summary>
        <pre
          data-testid="curriculum-report-preview-text"
          style={{
            margin: '8px 0 2px',
            padding: '10px 12px',
            borderRadius: '8px',
            background: '#FFFFFF',
            border: '1px solid rgba(30, 70, 54, 0.1)',
            fontFamily: 'inherit',
            fontSize: '0.76rem',
            lineHeight: 1.54,
            color: '#2B302C',
            whiteSpace: 'pre-wrap',
            wordBreak: 'keep-all',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {fullCurriculumReportText}
        </pre>
      </details>

      <p className="pf-v70-honest-caption">
        <CalendarRange size={13} aria-hidden="true" /> {curriculum.honestNoteKo}
      </p>

      {savedNotice && (
        <p className="pf-v70-inline-status" role="status" data-testid="curriculum-saved-notice">
          <Check size={14} aria-hidden="true" /> {savedNotice}
        </p>
      )}

      {rehearsalWeek && (
        <Suspense fallback={null}>
          <LazySequenceGlbRehearsalDialog
            open={Boolean(rehearsalWeek)}
            onClose={() => setRehearsalWeek(null)}
            sequenceTitle={rehearsalWeek.title}
            sequenceSubtitle={`${curriculum.groupLabelKo} · ${rehearsalWeek.weekBadgeKo} 제로카피 미리보기`}
            steps={rehearsalWeek.steps}
            exercises={exercises}
            reformerBrand={reformerBrand}
            targetMinutes={rehearsalWeek.targetMinutes}
            dataTestId="curriculum-sequence-glb-rehearsal"
            onOpenCopyInWorkbench={() => {
              const targetWeek = rehearsalWeek;
              setRehearsalWeek(null);
              handleLoadSingleWeek(targetWeek);
            }}
          />
        </Suspense>
      )}
    </section>
  );
};
