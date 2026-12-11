import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Download,
  Home,
  LayoutGrid,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  ALL_INTERNALIZED_BY_ID,
  type MovementCareTag,
} from '../data/completePilatesSpecialtyRepertoire';
import type { AnatomyVisualZone } from '../data/worldPilatesRepertoire1000';
import { usePilatesStore } from '../store/usePilatesStore';
import type { ApparatusType, DifficultyLevel, PilatesExercise } from '../types/pilates';
import {
  HEADREST_PREF_LABELS,
  SPRING_LOAD_PREF_LABELS,
  buildBetweenClassHomeworkCard,
  buildMultiApparatusCircuitMatrix,
  buildSubstituteInstructorSpotBriefMarkdown,
  convertCircuitToSequenceSteps,
  loadSkillMasteryMap,
  loadStudioSpotProfiles,
  recordSkillMasteryAttempt,
  resolvePrimarySequenceExercise,
  resolveSkillProgressionChain,
  saveStudioSpotProfiles,
  type SpotHeadrestPref,
  type SpotSpringLoadPref,
  type StudioMachineSpotProfile,
} from '../utils/competitorStudioOpsAndMastery';
import { ensureWorldExercisesInStore } from '../utils/registerAllStudioAdapters';

function downloadTextFile(filename: string, content: string, mimeType = 'text/markdown;charset=utf-8'): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // Ignore in headless test runners
  }
}

export interface CompetitorStudioOpsHubPanelProps {
  readonly classTitle: string;
  readonly apparatus: ApparatusType | 'mixed';
  readonly level: DifficultyLevel;
  readonly dominantZone: AnatomyVisualZone;
  readonly unifiedExercises: readonly PilatesExercise[];
  readonly onNotify: (msg: string) => void;
}

export const CompetitorStudioOpsHubPanel: React.FC<CompetitorStudioOpsHubPanelProps> = ({
  classTitle,
  apparatus,
  level,
  dominantZone,
  unifiedExercises,
  onNotify,
}) => {
  const activeSteps = usePilatesStore((s) => s.activeSteps);
  const setActiveSequenceMeta = usePilatesStore((s) => s.setActiveSequenceMeta);

  const [spots, setSpots] = useState<readonly StudioMachineSpotProfile[]>(() =>
    loadStudioSpotProfiles(),
  );
  const [masteryMap, setMasteryMap] = useState(() => loadSkillMasteryMap());
  const [homeworkCare, setHomeworkCare] = useState<'none' | MovementCareTag>('none');

  const focusExercise = useMemo(
    () => resolvePrimarySequenceExercise(activeSteps, unifiedExercises),
    [activeSteps, unifiedExercises],
  );

  const skillChain = useMemo(
    () => resolveSkillProgressionChain(focusExercise, masteryMap, unifiedExercises),
    [focusExercise, masteryMap, unifiedExercises],
  );

  const homeworkCard = useMemo(
    () => buildBetweenClassHomeworkCard(classTitle, dominantZone, homeworkCare),
    [classTitle, dominantZone, homeworkCare],
  );

  const circuitPlan = useMemo(
    () => buildMultiApparatusCircuitMatrix(level, homeworkCare, unifiedExercises),
    [level, homeworkCare, unifiedExercises],
  );

  const updateSpot = (index: number, patch: Partial<StudioMachineSpotProfile>) => {
    const next = spots.map((sp, i) => (i === index ? { ...sp, ...patch } : sp));
    setSpots(next);
    saveStudioSpotProfiles(next);
  };

  const handleAddSpot = () => {
    if (spots.length >= 12) return;
    const nextNum = spots.length + 1;
    const next: readonly StudioMachineSpotProfile[] = [
      ...spots,
      {
        spotNumber: nextNum,
        memberAliasKo: `${nextNum}번 기구 (새 자리)`,
        springLoadPref: 'standard',
        headrestPref: 'standard',
        propPadNoteKo: '기본 세팅',
        careFocus: 'none',
      },
    ];
    setSpots(next);
    saveStudioSpotProfiles(next);
    onNotify(`${nextNum}번 기구 자리를 추가해 기기 내 메모리에 저장했습니다.`);
  };

  const handleExportSpotBrief = () => {
    const md = buildSubstituteInstructorSpotBriefMarkdown(classTitle, apparatus, spots);
    const safe = (classTitle || 'pilates-studio').replace(/[^\w가-힣-]+/g, '-').slice(0, 32);
    downloadTextFile(`${safe}-spot-machine-brief.md`, md);
    onNotify('강사 인수인계용 기구 자리별 맞춤 세팅표(.md)를 저장했습니다.');
  };

  const handleApplyCircuitMatrix = () => {
    const circuitSteps = convertCircuitToSequenceSteps(circuitPlan);
    const needed = circuitSteps
      .map(
        (st) =>
          unifiedExercises.find((e) => e.id === st.exerciseId) ??
          ALL_INTERNALIZED_BY_ID.get(st.exerciseId),
      )
      .filter((e): e is NonNullable<typeof e> => Boolean(e));
    ensureWorldExercisesInStore(needed);

    setActiveSequenceMeta({
      apparatus: 'mixed',
      level,
      targetMinutes: 40,
    });
    const store = usePilatesStore.getState();
    const res = store.applyPresetDraft(
      {
        steps: circuitSteps,
        title: `4기구 순환 서킷 · 리포머·체어·캐딜락·바렐 (Lv ${level})`,
        subtitle: '스테이션당 10분씩 막힘 없이 순환하는 소그룹 서킷 구성',
        targetMinutes: 40,
      },
      'replace',
      store,
    );
    if (res.success) {
      onNotify('리포머·체어·캐딜락·바렐 4기구 순환 서킷 구성을 수업안에 바로 채웠습니다.');
    } else {
      onNotify(res.message);
    }
  };

  const handleRecordSkillPass = () => {
    const res = recordSkillMasteryAttempt(focusExercise, 92);
    setMasteryMap(res.nextMap);
    if (res.newlyMastered) {
      onNotify(`축하합니다! ‘${focusExercise.nameKo}’ 2회 연속 통과로 스킬 마스터 인증을 획득했습니다.`);
    } else {
      onNotify(
        `‘${focusExercise.nameKo}’ 통과 기록(${res.entry.passCount}/2회)을 저장했습니다.`,
      );
    }
  };

  const handleExportHomework = async () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(homeworkCard.shareTextKo).catch(() => undefined);
    }
    const safe = (classTitle || 'pilates-home').replace(/[^\w가-힣-]+/g, '-').slice(0, 32);
    downloadTextFile(`${safe}-10min-home-routine.md`, homeworkCard.shareTextKo);
    onNotify('수업 사이 10분 월·홈 필라테스 숙제 카드를 클립보드 복사 및 파일(.md)로 저장했습니다.');
  };

  const masteredCount = Object.values(masteryMap).filter((m) => m.passCount >= 2).length;

  return (
    <div className="pf-intel-suite__auto-wrap" data-testid="competitor-studio-ops-hub">
      {/* 1. 8-Spot Studio Machine Memory & Sub-Instructor Briefing */}
      <div className="pf-intel-suite__pro-hub" data-testid="studio-spot-memory-section">
        <div className="pf-intel-suite__blueprint-head">
          <div>
            <strong>기구 자리별 회원 세팅 메모리 ({spots.length}대)</strong>
            <p>자리별 선호 스프링·헤드레스트·패드 메모를 기억해 담당 강사가 바뀌어도 바로 세팅합니다</p>
          </div>
          <div className="pf-intel-suite__actions">
            <button
              type="button"
              className="pf-intel-suite__btn"
              data-testid="add-studio-spot-btn"
              onClick={handleAddSpot}
            >
              <Plus size={14} strokeWidth={1.6} aria-hidden="true" />
              <span>기구 자리 추가</span>
            </button>
            <button
              type="button"
              className="pf-intel-suite__btn is-primary"
              data-testid="export-spot-brief-btn"
              onClick={handleExportSpotBrief}
            >
              <Download size={14} strokeWidth={1.6} aria-hidden="true" />
              <span>강사 인수인계 세팅표 (.md)</span>
            </button>
          </div>
        </div>

        <div className="pf-intel-suite__pro-grid">
          {spots.map((sp, idx) => (
            <div key={sp.spotNumber} className="pf-intel-suite__pro-card" data-testid={`studio-spot-card-${sp.spotNumber}`}>
              <label className="pf-intel-suite__field">
                <span>{sp.spotNumber}번 자리 별칭 (실명 대신 별칭 권장)</span>
                <input
                  type="text"
                  value={sp.memberAliasKo}
                  aria-label={`${sp.spotNumber}번 자리 별칭`}
                  onChange={(e) => updateSpot(idx, { memberAliasKo: e.target.value })}
                  style={{
                    padding: '6px 8px',
                    borderRadius: '7px',
                    border: '1px solid rgba(53, 84, 65, 0.22)',
                    fontSize: '0.8125rem',
                  }}
                />
              </label>

              <label className="pf-intel-suite__field">
                <span>스프링 강도 보정</span>
                <select
                  aria-label={`${sp.spotNumber}번 자리 스프링 보정`}
                  value={sp.springLoadPref}
                  onChange={(e) =>
                    updateSpot(idx, { springLoadPref: e.target.value as SpotSpringLoadPref })
                  }
                >
                  {(Object.keys(SPRING_LOAD_PREF_LABELS) as SpotSpringLoadPref[]).map((k) => (
                    <option key={k} value={k}>
                      {SPRING_LOAD_PREF_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="pf-intel-suite__field">
                <span>헤드레스트 · 베개</span>
                <select
                  aria-label={`${sp.spotNumber}번 자리 헤드레스트`}
                  value={sp.headrestPref}
                  onChange={(e) =>
                    updateSpot(idx, { headrestPref: e.target.value as SpotHeadrestPref })
                  }
                >
                  {(Object.keys(HEADREST_PREF_LABELS) as SpotHeadrestPref[]).map((k) => (
                    <option key={k} value={k}>
                      {HEADREST_PREF_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="pf-intel-suite__field">
                <span>패드 · 소도구 메모</span>
                <input
                  type="text"
                  value={sp.propPadNoteKo}
                  aria-label={`${sp.spotNumber}번 자리 소도구 메모`}
                  onChange={(e) => updateSpot(idx, { propPadNoteKo: e.target.value })}
                  style={{
                    padding: '6px 8px',
                    borderRadius: '7px',
                    border: '1px solid rgba(53, 84, 65, 0.22)',
                    fontSize: '0.8125rem',
                  }}
                />
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Aplomb-Inspired Skill Progression & 2-Pass Mastery Certification */}
      <div className="pf-intel-suite__blueprint-box" data-testid="aplomb-skill-mastery-section">
        <div className="pf-intel-suite__blueprint-head">
          <div>
            <strong>
              스킬 마스터리 성장 트리 · 2회 통과 인증 (누적 마스터 {masteredCount}종)
            </strong>
            <p>
              현재 대표 동작 ‘{focusExercise.nameKo}’ 상태: {skillChain.statusLabelKo}
            </p>
          </div>
          <button
            type="button"
            className="pf-intel-suite__btn is-primary"
            data-testid="record-skill-pass-btn"
            onClick={handleRecordSkillPass}
          >
            <Award size={15} strokeWidth={1.7} aria-hidden="true" />
            <span>85점 이상 통과 1회 인증하기 ({skillChain.targetPassCount}/2)</span>
          </button>
        </div>

        <div className="pf-intel-suite__stage-grid">
          <div className="pf-intel-suite__stage-card">
            <div className="pf-intel-suite__stage-meta">
              <strong>1단계 · 기초 연결</strong>
              <span>Lv {skillChain.foundation.level}</span>
            </div>
            <p>{skillChain.foundation.nameKo}</p>
          </div>
          <div className="pf-intel-suite__stage-card">
            <div className="pf-intel-suite__stage-meta">
              <strong>2단계 · 현재 목표 스킬</strong>
              <span>{skillChain.isMastered ? '마스터 완료' : `${skillChain.targetPassCount}/2 통과`}</span>
            </div>
            <p>{skillChain.target.nameKo}</p>
          </div>
          <div className="pf-intel-suite__stage-card">
            <div className="pf-intel-suite__stage-meta">
              <strong>3단계 · 다음 심화 도전</strong>
              <span>Lv {skillChain.challenge.level}</span>
            </div>
            <p>{skillChain.challenge.nameKo}</p>
          </div>
        </div>
      </div>

      {/* 3. Multi-Apparatus 4-Station Circuit Planner */}
      <div className="pf-intel-suite__pro-hub" data-testid="multi-apparatus-circuit-section">
        <div className="pf-intel-suite__blueprint-head">
          <div>
            <strong>
              <LayoutGrid size={15} strokeWidth={1.6} aria-hidden="true" /> 4기구 순환 서킷 매트릭스 (리포머 → 체어 → 캐딜락 → 바렐)
            </strong>
            <p>4:1 소그룹 서킷 수업에서 기구 겹침 없이 10분마다 매끄럽게 자리를 교대합니다</p>
          </div>
          <button
            type="button"
            className="pf-intel-suite__btn"
            data-testid="apply-circuit-matrix-btn"
            onClick={handleApplyCircuitMatrix}
          >
            <RefreshCw size={14} strokeWidth={1.6} aria-hidden="true" />
            <span>4기구 서킷으로 수업안 채우기</span>
          </button>
        </div>

        <div className="pf-intel-suite__stage-grid">
          {circuitPlan.stations.map((st) => (
            <div key={st.stationOrder} className="pf-intel-suite__stage-card">
              <div className="pf-intel-suite__stage-meta">
                <strong>
                  스테이션 {st.stationOrder} · {st.apparatusKo}
                </strong>
                <span>{st.durationMin}분</span>
              </div>
              <p>{st.exercise.nameKo}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Between-Class 10-Min Wall & Home Routine Homework Card */}
      <div className="pf-intel-suite__pro-hub" data-testid="between-class-homework-section">
        <div className="pf-intel-suite__blueprint-head">
          <div>
            <strong>
              <Home size={15} strokeWidth={1.6} aria-hidden="true" /> 수업 사이 10분 월·홈 필라테스 숙제 배정 ({homeworkCard.focusLabelKo})
            </strong>
            <p>오늘 수업 타겟 부위에 맞춰 기구 없이 벽과 매트만으로 복습하는 3동작 루틴입니다</p>
          </div>

          <div className="pf-intel-suite__actions">
            <select
              aria-label="홈 숙제 배려 조건"
              value={homeworkCare}
              onChange={(e) => setHomeworkCare(e.target.value as 'none' | MovementCareTag)}
              style={{
                padding: '7px 10px',
                borderRadius: '8px',
                border: '1px solid rgba(53, 84, 65, 0.22)',
                fontSize: '0.8125rem',
                background: '#FFFFFF',
              }}
            >
              <option value="none">전체 회원용</option>
              <option value="wrist-friendly">손목 편안 홈트</option>
              <option value="low-back-neutral">허리 편안 홈트</option>
              <option value="prenatal-friendly">산전 배려 홈트</option>
            </select>

            <button
              type="button"
              className="pf-intel-suite__btn is-primary"
              data-testid="export-home-routine-btn"
              onClick={() => {
                void handleExportHomework();
              }}
            >
              <Copy size={14} strokeWidth={1.6} aria-hidden="true" />
              <span>홈 숙제 카드 복사 · 저장 (.md)</span>
            </button>
          </div>
        </div>

        <div className="pf-intel-suite__stage-grid">
          {homeworkCard.exercises.map((ex, idx) => (
            <div key={ex.id} className="pf-intel-suite__stage-card">
              <div className="pf-intel-suite__stage-meta">
                <strong>홈 루틴 {idx + 1} (약 3분)</strong>
                <span>
                  <Check size={13} strokeWidth={1.7} aria-hidden="true" /> 기구 불필요
                </span>
              </div>
              <p>
                {ex.nameKo} — {ex.cues[0]}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
