import type { BodyPosition } from '../types/pilates';

export const POSITION_LABELS: Record<BodyPosition, { ko: string; en: string; alias: string }> = {
  supine: { ko: '바로 눕기', en: 'Supine', alias: '수파인 누운 자세' },
  prone: { ko: '엎드리기', en: 'Prone', alias: '프론 엎드린 자세' },
  'side-lying': { ko: '옆으로 눕기', en: 'Side-Lying', alias: '사이드 옆으로 누운 자세' },
  seated: { ko: '앉기', en: 'Seated', alias: '시티드 앉은 자세' },
  kneeling: { ko: '무릎서기', en: 'Kneeling', alias: '닐링 무릎 선 자세' },
  standing: { ko: '서기', en: 'Standing', alias: '스탠딩 선 자세' },
  quadruped: { ko: '네발기기 자세', en: 'Quadruped', alias: '쿼드러페드 네발기기' },
};

const FROM_POSTURE: Record<BodyPosition, string> = {
  supine: '바로 누운 자세에서',
  prone: '엎드린 자세에서',
  'side-lying': '옆으로 누운 자세에서',
  seated: '앉은 자세에서',
  kneeling: '무릎을 댄 자세에서',
  standing: '선 자세에서',
  quadruped: '네발기기 자세에서',
};

export function describePositionChange(from: BodyPosition, to: BodyPosition): string {
  if (from === to) return POSITION_LABELS[to].ko;
  const action = to === 'standing' ? '일어서기'
    : to === 'kneeling' ? '무릎을 대고 상체 세우기'
    : to === 'quadruped' ? '손과 무릎 짚기'
    : POSITION_LABELS[to].ko;
  return `${FROM_POSTURE[from]} ${action}`;
}

export function positionSearchTerms(position: BodyPosition): string[] {
  const { ko, en, alias } = POSITION_LABELS[position];
  return [ko, en, alias];
}
