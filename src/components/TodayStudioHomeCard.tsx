import { History, ListChecks, Play, Sparkles } from 'lucide-react';
import type { ApparatusType } from '../types/pilates';
import { getApparatusEditorialHero } from '../utils/instructorUxHelpers';
import { EditorialApparatusImage } from './EditorialApparatusCard';

export interface TodayStudioHomeCardProps {
  readonly apparatus: ApparatusType | 'mixed';
  readonly activeTitle: string;
  readonly plannedMinutes: number;
  readonly targetMinutes: number;
  readonly exerciseCount: number;
  readonly canStartNow: boolean;
  readonly recentSaved?: {
    readonly id: string;
    readonly title: string;
    readonly durationMinutes: number;
  } | null;
  readonly onStartOrQuickPrepare: () => void;
  readonly onAutoGenerate50m: () => void;
  readonly onResumeRecent: () => void;
}

export const TodayStudioHomeCard: React.FC<TodayStudioHomeCardProps> = ({
  apparatus,
  activeTitle,
  plannedMinutes,
  targetMinutes,
  exerciseCount,
  canStartNow,
  recentSaved,
  onStartOrQuickPrepare,
  onAutoGenerate50m,
  onResumeRecent,
}) => {
  const hero = getApparatusEditorialHero(apparatus);
  const hasDraft = exerciseCount > 0;
  const PrimaryIcon = canStartNow ? Play : ListChecks;
  const status = canStartNow ? '진행 준비 완료' : hasDraft ? '계획 확인 필요' : '새 수업';

  return (
    <section
      className="pf-today-home-card"
      data-testid="today-studio-home-card"
      aria-label="현재 수업 빠른 작업"
    >
      <div className="pf-today-home-card__top">
        <div className="pf-today-home-card__copy">
          <span className="pf-today-home-card__eyebrow">현재 작업 중인 수업</span>
          <h2 className="pf-today-home-card__title">
            {activeTitle.trim() || `${hero.labelKo} 수업`}
          </h2>
          <p className="pf-today-home-card__meta">
            {hero.labelKo} · {plannedMinutes} / {targetMinutes}분 · 동작 {exerciseCount}개
          </p>
          <span className="pf-today-home-card__status" data-ready={canStartNow}>
            {status}
          </span>
        </div>
        <div
          className="pf-today-home-card__media"
          data-testid="today-home-visual-frame"
          aria-hidden="true"
        >
          <EditorialApparatusImage
            apparatus={apparatus}
            preferPortrait
            eager
            alt=""
            className="pf-today-home-card__img"
          />
        </div>
      </div>

      <div className="pf-today-home-card__actions">
        <button
          type="button"
          className="pf-today-home-btn pf-today-home-btn--primary"
          data-testid="today-home-start-btn"
          onClick={onStartOrQuickPrepare}
        >
          <PrimaryIcon size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>
            {canStartNow ? '현재 수업 진행' : hasDraft ? '수업 계획 확인' : '동작 골라 수업 만들기'}
          </span>
        </button>
        <button
          type="button"
          className="pf-today-home-btn pf-today-home-btn--secondary"
          data-testid="today-home-autogen-50m-btn"
          onClick={onAutoGenerate50m}
        >
          <Sparkles size={15} strokeWidth={1.65} aria-hidden="true" />
          <span>50분 자동 생성</span>
        </button>
        <button
          type="button"
          className="pf-today-home-btn pf-today-home-btn--quiet"
          data-testid="today-home-resume-recent-btn"
          onClick={onResumeRecent}
          title={
            recentSaved
              ? `${recentSaved.title} (${recentSaved.durationMinutes}분)`
              : '추천 템플릿 열기'
          }
        >
          <History size={15} strokeWidth={1.65} aria-hidden="true" />
          <span>{recentSaved ? `최근 수업 불러오기` : '추천 템플릿 보기'}</span>
        </button>
      </div>
    </section>
  );
};
