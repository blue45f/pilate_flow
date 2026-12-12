import React, { useMemo, useState } from 'react';
import {
  Award,
  CalendarDays,
  Check,
  ClipboardCheck,
  Copy,
  Download,
  Home,
  LayoutGrid,
  MessageCircleHeart,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  ALL_INTERNALIZED_BY_ID,
  type MovementCareTag,
} from '../data/completePilatesSpecialtyRepertoire';
import {
  CURATED_50MIN_MASTER_PRESETS,
  FOUR_WEEK_PROP_CURRICULUM,
  SITUATIONAL_5MIN_CARE_CARDS,
  TRIAL_OBSERVATION_CHECKLIST,
  buildMasterPresetSequenceSteps,
  buildMonthlyPropCurriculumNoticeKo,
  buildPreExpiryRenewalKakaoMessage,
  deriveSpotPatchFromTrialObservations,
  exportMasterPresetJson,
  extractMasteredSkillNamesFromMap,
  type Curated50MinMasterPreset,
  type RenewalToneMode,
} from '../data/studioFieldPlaybooksAndPresets';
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

  // Newly internalized field playbook states
  const [obsTargetSpot, setObsTargetSpot] = useState<number>(2);
  const [obsChecked, setObsChecked] = useState<string[]>(() =>
    TRIAL_OBSERVATION_CHECKLIST.map((i) => i.id),
  );
  const [selectedMasterPresetId, setSelectedMasterPresetId] = useState<string>(
    'preset-4app-circuit-50',
  );
  const [renMemberName, setRenMemberName] = useState<string>('이지은 회원님');
  const [renTone, setRenTone] = useState<RenewalToneMode>('gentle-slot');
  const [propMonthKo, setPropMonthKo] = useState<string>('다음 달');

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

  const selectedMasterPreset: Curated50MinMasterPreset = useMemo(
    () =>
      CURATED_50MIN_MASTER_PRESETS.find((p) => p.id === selectedMasterPresetId) ??
      CURATED_50MIN_MASTER_PRESETS[0]!,
    [selectedMasterPresetId],
  );

  const obsDerivedPatch = useMemo(
    () => deriveSpotPatchFromTrialObservations(obsChecked),
    [obsChecked],
  );

  const renewalMessageKo = useMemo(
    () =>
      buildPreExpiryRenewalKakaoMessage({
        memberCallNameKo: renMemberName,
        remainingPassLabelKo: '수강권 만료 2주 전 (잔여 4회)',
        spotScheduleLabelKo: '2번 리포머 · 화/목 저녁 7시',
        masteredSkillNamesKo: extractMasteredSkillNamesFromMap(masteryMap),
        initialSetupMemoryKo:
          '헤드레스트 살짝 올림 고정, 시트 패드 받침, 손목 부담 완화를 위한 롱박스 팔뚝 지지 대체',
        currentSetupProgressKo:
          '헤드레스트 자율 조절, 패드 없이 골반 중립 유지, 상체 1B 정밀 스프링 3-1-3초 복귀 제어',
        nextFourWeekGoalKo: '스플릿 페달 체어 좌우 하체 균형과 흉추 나선 웨이브 연결',
        tone: renTone,
      }),
    [renMemberName, masteryMap, renTone],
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

  const handleApplyTrialObsToSpot = () => {
    const idx = spots.findIndex((s) => s.spotNumber === obsTargetSpot);
    if (idx < 0) return;
    updateSpot(idx, {
      springLoadPref: obsDerivedPatch.springLoadPref,
      headrestPref: obsDerivedPatch.headrestPref,
      careFocus: obsDerivedPatch.careFocus,
      propPadNoteKo: obsDerivedPatch.propPadNoteKo,
    });
    onNotify(
      `신규 1:1 체험 5분 관찰 결과(${obsChecked.length}/8항목)를 ${obsTargetSpot}번 기구 자리에 반영했습니다.`,
    );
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

  const handleApplyCurated50MinPreset = () => {
    const { steps, resolvedExercises } = buildMasterPresetSequenceSteps(
      selectedMasterPreset,
      unifiedExercises,
    );
    ensureWorldExercisesInStore(resolvedExercises);
    setActiveSequenceMeta({
      apparatus: selectedMasterPreset.apparatus,
      level: selectedMasterPreset.level,
      targetMinutes: selectedMasterPreset.targetMinutes,
    });
    const store = usePilatesStore.getState();
    const res = store.applyPresetDraft(
      {
        steps,
        title: selectedMasterPreset.titleKo,
        subtitle: selectedMasterPreset.subtitleKo,
        targetMinutes: selectedMasterPreset.targetMinutes,
      },
      'replace',
      store,
    );
    if (res.success) {
      onNotify(`‘${selectedMasterPreset.titleKo}’ 50분 마스터 수업안을 적용했습니다.`);
    } else {
      onNotify(res.message);
    }
  };

  const handleRecordSkillPass = () => {
    const res = recordSkillMasteryAttempt(focusExercise, 92);
    setMasteryMap(res.nextMap);
    if (res.newlyMastered) {
      onNotify(
        `축하합니다. ‘${focusExercise.nameKo}’ 2회 연속 통과로 스킬 마스터 인증을 획득했습니다.`,
      );
    } else {
      onNotify(`‘${focusExercise.nameKo}’ 통과 기록(${res.entry.passCount}/2회)을 저장했습니다.`);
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

  const copyPlainText = async (text: string, label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text).catch(() => undefined);
    }
    onNotify(`${label} 클립보드에 복사했습니다.`);
  };

  const masteredCount = Object.values(masteryMap).filter((m) => m.passCount >= 2).length;

  return (
    <div className="pf-intel-suite__auto-wrap" data-testid="competitor-studio-ops-hub">
      {/* 0. First-Visit 5-Min Non-Medical Movement Observation Checklist -> Spot Memory Auto-Mapper */}
      <div className="pf-intel-suite__pro-hub" data-testid="trial-5min-observation-section">
        <div className="pf-intel-suite__blueprint-head">
          <div>
            <strong>
              <ClipboardCheck size={15} strokeWidth={1.6} aria-hidden="true" /> 신규 1:1 체험 5분 비의료 움직임 관찰표 ({obsChecked.length}/8 체크)
            </strong>
            <p>관찰 항목을 체크하면 스프링·헤드레스트·패드 메모가 자동 조합되어 선택한 기구 자리에 바로 반영됩니다</p>
          </div>
          <div className="pf-intel-suite__actions">
            <select
              aria-label="5분 관찰 반영 기구 번호"
              value={obsTargetSpot}
              onChange={(e) => setObsTargetSpot(Number(e.target.value))}
              style={{
                padding: '7px 10px',
                borderRadius: '8px',
                border: '1px solid rgba(53, 84, 65, 0.22)',
                fontSize: '0.8125rem',
                background: '#FFFFFF',
              }}
            >
              {spots.map((s) => (
                <option key={s.spotNumber} value={s.spotNumber}>
                  {s.spotNumber}번 기구 반영
                </option>
              ))}
            </select>
            <button
              type="button"
              className="pf-intel-suite__btn is-primary"
              data-testid="apply-trial-observation-btn"
              onClick={handleApplyTrialObsToSpot}
            >
              <Check size={14} strokeWidth={1.6} aria-hidden="true" />
              <span>선택 기구 자리에 즉시 반영</span>
            </button>
          </div>
        </div>

        <div className="pf-intel-suite__pro-grid">
          {TRIAL_OBSERVATION_CHECKLIST.map((item) => {
            const on = obsChecked.includes(item.id);
            return (
              <label
                key={item.id}
                className="pf-intel-suite__pro-card"
                style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', gap: '8px', cursor: 'pointer' }}
              >
                <input
                  type="checkbox"
                  checked={on}
                  onChange={(e) =>
                    setObsChecked((prev) =>
                      e.target.checked ? [...prev, item.id] : prev.filter((x) => x !== item.id),
                    )
                  }
                />
                <span style={{ fontSize: '0.8125rem' }}>
                  <strong>[{item.categoryKo}]</strong> {item.labelKo}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* 1. Studio Machine Spot Memory & Sub-Instructor Briefing */}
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

      {/* 2. Skill Progression, 2-Pass Mastery & 2-Week Pre-Expiry Growth Report KakaoTalk */}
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

        <div
          className="pf-intel-suite__stage-card"
          data-testid="pre-expiry-renewal-kakao-section"
          style={{ marginTop: '12px' }}
        >
          <div className="pf-intel-suite__blueprint-head">
            <div>
              <strong>수강권 만료 2주 전 성장 리포트 &amp; 부담 없는 재등록 안내 카카오톡</strong>
              <p>2회 통과 스킬과 기구 세팅 변화를 바탕으로 재촉 없이 발송합니다</p>
            </div>
            <div className="pf-intel-suite__actions">
              <input
                type="text"
                aria-label="성장 리포트 수신 회원명"
                value={renMemberName}
                onChange={(e) => setRenMemberName(e.target.value)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(53, 84, 65, 0.22)',
                  fontSize: '0.8125rem',
                  width: '132px',
                }}
              />
              <select
                aria-label="재등록 안내 온도 선택"
                value={renTone}
                onChange={(e) => setRenTone(e.target.value as RenewalToneMode)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(53, 84, 65, 0.22)',
                  fontSize: '0.8125rem',
                  background: '#FFFFFF',
                }}
              >
                <option value="gentle-slot">시간대 우선 홀딩</option>
                <option value="early-benefit">연장 우대 안내</option>
                <option value="pure-report">순수 성장 리포트</option>
              </select>
              <button
                type="button"
                className="pf-intel-suite__btn is-primary"
                data-testid="copy-pre-expiry-renewal-kakao-btn"
                onClick={() => {
                  void copyPlainText(renewalMessageKo, '만료 2주 전 성장 리포트 카톡 문구를');
                }}
              >
                <Copy size={14} strokeWidth={1.6} aria-hidden="true" />
                <span>성장 카톡 복사</span>
              </button>
            </div>
          </div>
          <pre
            style={{
              margin: '8px 0 0',
              padding: '12px',
              borderRadius: '10px',
              background: '#FFFFFF',
              border: '1px solid rgba(53, 84, 65, 0.16)',
              whiteSpace: 'pre-wrap',
              fontSize: '0.8125rem',
              fontFamily: 'inherit',
              lineHeight: 1.6,
            }}
          >
            {renewalMessageKo}
          </pre>
        </div>
      </div>

      {/* 3. 7 Curated 50-Min Master Presets & 4-Apparatus 4:1 Circuit + 4-Week Prop Curriculum */}
      <div className="pf-intel-suite__pro-hub" data-testid="multi-apparatus-circuit-section">
        <div className="pf-intel-suite__blueprint-head">
          <div>
            <strong>
              <LayoutGrid size={15} strokeWidth={1.6} aria-hidden="true" /> 4기구 순환 서킷 &amp; 50분 마스터 수업안 프리셋 7종
            </strong>
            <p>4:1 순환 서킷, 60~70대 시니어 밸런스, 골퍼 흉추·고관절 분리 등 검증된 50분 구성을 바로 불러옵니다</p>
          </div>
          <div className="pf-intel-suite__actions">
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

        <div
          className="pf-intel-suite__stage-card"
          data-testid="curated-7-master-presets-bar"
          style={{ marginTop: '10px' }}
        >
          <div className="pf-intel-suite__actions">
            <select
              aria-label="50분 마스터 수업안 7종 선택"
              value={selectedMasterPresetId}
              onChange={(e) => setSelectedMasterPresetId(e.target.value)}
              style={{
                flex: 1,
                minWidth: '220px',
                padding: '7px 10px',
                borderRadius: '8px',
                border: '1px solid rgba(53, 84, 65, 0.22)',
                fontSize: '0.8125rem',
                background: '#FFFFFF',
              }}
            >
              {CURATED_50MIN_MASTER_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.badgeKo}] {p.titleKo}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="pf-intel-suite__btn is-primary"
              data-testid="apply-curated-50min-preset-btn"
              onClick={handleApplyCurated50MinPreset}
            >
              <Check size={14} strokeWidth={1.6} aria-hidden="true" />
              <span>선택한 50분 수업안 적용</span>
            </button>
            <button
              type="button"
              className="pf-intel-suite__btn"
              onClick={() => {
                const json = exportMasterPresetJson(selectedMasterPreset, unifiedExercises);
                downloadTextFile(`${selectedMasterPreset.id}.json`, json, 'application/json');
                onNotify(`${selectedMasterPreset.badgeKo} JSON 파일을 저장했습니다.`);
              }}
            >
              <Download size={14} strokeWidth={1.6} aria-hidden="true" />
              <span>JSON 저장</span>
            </button>
          </div>
        </div>

        <div className="pf-intel-suite__stage-card" style={{ marginTop: '10px' }}>
          <div className="pf-intel-suite__blueprint-head">
            <strong>
              <CalendarDays size={14} strokeWidth={1.6} aria-hidden="true" /> 4주 소도구 순환 그룹 커리큘럼 ({FOUR_WEEK_PROP_CURRICULUM.map((w) => w.propKo).join(' → ')})
            </strong>
            <div className="pf-intel-suite__actions">
              <select
                aria-label="4주 커리큘럼 안내 월"
                value={propMonthKo}
                onChange={(e) => setPropMonthKo(e.target.value)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(53, 84, 65, 0.22)',
                  fontSize: '0.8125rem',
                  background: '#FFFFFF',
                }}
              >
                <option value="다음 달">다음 달</option>
                <option value="1월">1월</option>
                <option value="2월">2월</option>
                <option value="3월">3월</option>
              </select>
              <button
                type="button"
                className="pf-intel-suite__btn"
                data-testid="copy-4week-prop-notice-btn"
                onClick={() => {
                  void copyPlainText(
                    buildMonthlyPropCurriculumNoticeKo(propMonthKo),
                    '4주 소도구 월간 공지문을',
                  );
                }}
              >
                <Copy size={14} strokeWidth={1.6} aria-hidden="true" />
                <span>월간 공지 복사</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Between-Class 10-Min Homework + 4 Situational 5-Min KakaoTalk Care Cards */}
      <div className="pf-intel-suite__pro-hub" data-testid="between-class-homework-section">
        <div className="pf-intel-suite__blueprint-head">
          <div>
            <strong>
              <Home size={15} strokeWidth={1.6} aria-hidden="true" /> 수업 사이 10분 월·홈 숙제 &amp; 상황별 5분 카톡 케어 카드 4종 ({homeworkCard.focusLabelKo})
            </strong>
            <p>수업 복습 10분 루틴과 라운딩·러닝·야근 후 기구 없이 따라 하는 5분 카톡 카드를 바로 전송합니다</p>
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

        <div className="pf-intel-suite__pro-grid" data-testid="situational-5min-kakao-cards">
          {SITUATIONAL_5MIN_CARE_CARDS.map((card) => (
            <div key={card.id} className="pf-intel-suite__pro-card">
              <span className="pf-intel-suite__angle-badge">
                <MessageCircleHeart size={13} strokeWidth={1.6} aria-hidden="true" /> {card.badgeKo}
              </span>
              <strong>{card.titleKo}</strong>
              <button
                type="button"
                className="pf-intel-suite__btn"
                data-testid={`copy-5min-card-${card.id}`}
                onClick={() => {
                  void copyPlainText(card.buildMessageKo(renMemberName), `${card.titleKo} 문구를`);
                }}
              >
                <Copy size={14} strokeWidth={1.6} aria-hidden="true" />
                <span>카톡 문구 복사</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
