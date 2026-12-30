import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemberConfirmedHomeCareCard } from '../../components/MemberConfirmedHomeCareCard';
import {
  INITIAL_EXERCISES,
  INITIAL_HISTORY_LOGS,
  INITIAL_SAVED_SEQUENCES,
} from '../../data/pilatesCatalog';
import { buildMemberFriendlyChainBalanceGuide } from '../../utils/memberBookingBridge';
import {
  buildMemberPostClassRecap,
  formatInstructor5MinMatClosingBriefKo,
  formatMemberPostClassRecapCopyTextKo,
  formatMemberWeeklyHomeCareSummaryCopyTextKo,
  pickCoreBalanceMatchedMatExercise,
  summarizeMemberWeeklyHomeCareAndCoreBalance,
} from '../../utils/memberHomeCareRecap';

afterEach(cleanup);

const title = '수업 제목';
const sample = { title, apparatus: 'chair' as const };
const memberChainBalance = buildMemberFriendlyChainBalanceGuide({
  anteriorPct: 70,
  posteriorPct: 30,
});
const weekly = {
  weekStartIso: '2026-12-07',
  weekEndIso: '2026-12-13',
  completedHomeCareSlotIds: { a: '2026-12-10' },
};
const unlinked = {
  slotId: 'a',
  slotDate: '2026-12-09',
  slotTitleKo: title,
  slot: { ...sample, memberChainBalance, isSequenceLinked: false },
};

describe('수업 복습에 사용하는 실제 매트 동작', () => {
  it.each([
    [70, 30],
    [30, 70],
    [52, 48],
  ])('입문용 준비 동작과 본동작을 카탈로그에 맞춰 보여 준다 %d:%d', (anteriorPct, posteriorPct) => {
    const balance = buildMemberFriendlyChainBalanceGuide({ anteriorPct, posteriorPct });
    const recap = buildMemberPostClassRecap({ ...sample, memberChainBalance: balance });
    const point = recap.coreBalance5MinPoint;
    const choice = pickCoreBalanceMatchedMatExercise(INITIAL_EXERCISES, point.focusKind)!;
    expect(choice.id).toBe(point.matchedMatExerciseId);
    expect(choice.nameKo).toBe(point.matchedMatExerciseNameKo);
    expect(choice.apparatus).toBe('mat');
    expect(choice.level).toBe('1.0');
    expect(choice.props.every((p) => p === 'none')).toBe(true);
    expect(recap.homeExercises).toHaveLength(2);
    for (const [i, move] of recap.homeExercises.entries()) {
      expect(point.stepsKo[i]).toContain(move.titleKo);
      const item = INITIAL_EXERCISES.find(
        (ex) => ex.nameKo === move.titleKo && ex.apparatus === 'mat',
      );
      expect(item?.cues).toContain(move.cueKo);
      if (i === 0) expect(item?.blockCategory).toBe('warmup');
    }
    const note = formatInstructor5MinMatClosingBriefKo({ sequenceTitleKo: title, point });
    expect(note).toContain(point.matchedMatExerciseNameKo);
    expect(note).toContain('바로 멈추세요');
    expect(note).not.toMatch(/근막|치료|교정|치유|임상|정렬 효과/);
  });
  it('준비 동작이 없거나 기구 동작만 남은 경우 다른 동작 이름이나 ID를 만들지 않는다', () => {
    const reformer = INITIAL_EXERCISES.filter((ex) => ex.apparatus === 'reformer');
    const exercises = INITIAL_EXERCISES.filter((ex) => ex.id !== 'original-mat-rib-breath');
    for (const pool of [[], reformer, exercises]) {
      const recap = buildMemberPostClassRecap(sample, { exercises: pool });
      expect(recap.coreBalance5MinPoint.matchedMatExerciseId).toBe('');
      expect(recap.homeExercises).toHaveLength(0);
      expect(pickCoreBalanceMatchedMatExercise(pool, 'posterior')).toBeNull();
    }
    render(
      <MemberConfirmedHomeCareCard
        slot={sample}
        slotId="missing"
        exercises={exercises}
        isCompleted={false}
        onToggleComplete={vi.fn()}
        onOpenAiCoach={vi.fn()}
      />,
    );
    expect(screen.getByText(/매트 동작을 찾을 수 없어요/)).toBeVisible();
    expect(screen.queryByRole('button')).toBeNull();
  });
  it('등록된 ID라도 난이도나 소도구가 다르거나 근거 없는 효과 문구가 붙으면 제외한다', () => {
    const movement = pickCoreBalanceMatchedMatExercise(INITIAL_EXERCISES, 'anterior')!;
    for (const modified of [
      { ...movement, level: '2.0' as const },
      { ...movement, props: ['mini-ball' as const] },
      { ...movement, breathPattern: '교정 효과' },
    ]) {
      const pool = INITIAL_EXERCISES.map((ex) => (ex.id === modified.id ? modified : ex));
      expect(pickCoreBalanceMatchedMatExercise(pool, 'anterior')).toBeNull();
    }
  });
  it('수업안이 없는 예약은 복습 횟수에만 넣고 복사한 안내문에서 임의 비율을 뺀다', () => {
    const recap = buildMemberPostClassRecap(unlinked.slot);
    const text = formatMemberPostClassRecapCopyTextKo({ slotTitleKo: title, recap });
    expect(text).not.toMatch(/50:50|70:30/);
    const summary = summarizeMemberWeeklyHomeCareAndCoreBalance({
      ...weekly,
      bookedEntries: [unlinked],
    });
    expect(summary.weeklyCompletedCount).toBe(1);
    expect(summary.balanceSampleCount).toBe(0);
    expect(formatMemberWeeklyHomeCareSummaryCopyTextKo(summary)).not.toMatch(/50:50|70:30/);
    const second = { ...unlinked, slotId: 'b', slot: { ...sample, memberChainBalance } };
    const mixed = summarizeMemberWeeklyHomeCareAndCoreBalance({
      ...weekly,
      bookedEntries: [unlinked, second],
    });
    expect(mixed.balanceSampleCount).toBe(1);
    expect(mixed.weeklyBookedCount).toBe(2);
    expect(mixed.weeklyCompletedCount).toBe(1);
    expect(mixed.cumulativeAnteriorPct).toBe(70);
    expect(formatMemberWeeklyHomeCareSummaryCopyTextKo(mixed)).toContain(
      '수업 1건 · 앞뒤 동작 비율 70:30',
    );
  });

  it('예시 기록과 연결 수업안에 같은 제목과 동작을 사용한다', () => {
    for (const log of INITIAL_HISTORY_LOGS) {
      const sequence = INITIAL_SAVED_SEQUENCES.find((item) => item.id === log.sequenceId)!;
      expect(log.sequenceTitle).toBe(sequence.title);
      const moves = sequence.steps.flatMap((step) =>
        'exerciseId' in step ? [step.exerciseId] : [],
      );
      expect(moves).toEqual(log.exerciseIds);
      expect(moves.every((id) => INITIAL_EXERCISES.some((ex) => ex.id === id))).toBe(true);
      expect(
        [
          log.sequenceTitle,
          sequence.subtitle,
          log.instructorReflection,
          ...sequence.focusTags,
        ].join(' '),
      ).not.toMatch(/폭탄|시그니처|황금 동선|불타는|최고였음/);
    }
  });
});
