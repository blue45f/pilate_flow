import type { WeeklyScheduledGroupChainReportEntry } from '../../utils/sessionChainTransitionAnalytics';

export function groupComposition(entry: WeeklyScheduledGroupChainReportEntry) {
  const {
    totalSessionsInWindow,
    overallAnteriorPct: front,
    overallPosteriorPct: back,
    overallEfficiencyScore: efficiency,
  } = entry.trend;
  if (!totalSessionsInWindow || front === null || back === null || efficiency === null) return null;
  const target = front >= 62 ? 'posterior' : back >= 62 ? 'anterior' : null;
  const title =
    target === 'posterior'
      ? '몸 앞쪽 동작이 많아요'
      : target === 'anterior'
        ? '몸 뒤쪽 동작이 많아요'
        : '앞뒤 동작이 고르게 들어 있어요';
  const next = target === 'posterior' ? '몸 뒤쪽' : target === 'anterior' ? '몸 앞쪽' : '앞뒤 균형';
  return { front, back, efficiency, title, next, target } as const;
}

export function groupSummary(entry: WeeklyScheduledGroupChainReportEntry) {
  const { trend, groupLabelKo, occurrences, scheduleSummaryKo } = entry;
  const composition = groupComposition(entry);
  const plans = occurrences.filter((slot) => slot.assignedSequenceTitle);
  const ratio = plans.flatMap((slot) =>
    slot.assignedAnteriorPct === undefined ? [] : [slot.assignedAnteriorPct],
  );
  const scores = plans.flatMap((slot) =>
    slot.assignedEfficiencyScore === undefined ? [] : [slot.assignedEfficiencyScore],
  );
  const average = (items: number[]) =>
    Math.round(items.reduce((sum, value) => sum + value, 0) / items.length);
  const planned = [`수업안 연결 ${plans.length}/${occurrences.length}회`];
  if (ratio.length) planned.push(`예상 앞뒤 비율 ${average(ratio)}:${100 - average(ratio)}`);
  if (scores.length) planned.push(`예상 기구 전환 점수 ${average(scores)}점`);
  const heading = [
    `[반별 4주 기록] ${groupLabelKo}`,
    `예정 수업 · ${scheduleSummaryKo}`,
    planned.join(' · '),
  ];
  if (!composition)
    return [...heading, '최근 4주에 동작을 확인할 수 있는 기록이 없어요.'].join('\n');
  const { front, back, efficiency, next } = composition;
  return [
    ...heading,
    `진행 기록 ${trend.totalSessionsInWindow}회 · 수업한 주 ${trend.activeWeekCount}주`,
    `4주 평균 앞뒤 동작 비율 ${front}:${back}`,
    `기구·스프링 전환 점수 ${efficiency}점`,
    ...trend.buckets.map((bucket) => {
      const date = `${bucket.weekLabelKo} (${bucket.dateRangeLabelKo})`;
      if (!bucket.sessionCount) return date + ' · 기록 없음';
      const parts = [date, bucket.sessionCount + '회'];
      if (bucket.avgAnteriorPct !== null && bucket.avgPosteriorPct !== null)
        parts.push(`앞뒤 ${bucket.avgAnteriorPct}:${bucket.avgPosteriorPct}`);
      if (bucket.avgSwitchCount !== null) parts.push('평균 전환 ' + bucket.avgSwitchCount + '회');
      if (bucket.avgTransitionEfficiencyScore !== null)
        parts.push(bucket.avgTransitionEfficiencyScore + '점');
      return parts.join(' · ');
    }),
    `다음 수업에서 살펴볼 부분 · ${next}`,
    '비율과 점수는 기록한 동작과 기구 설정으로 계산해요.',
  ].join('\n');
}
