import React, { useEffect, useState } from 'react';
import { History, Play, Sparkles } from 'lucide-react';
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
  readonly nextScheduled?: {
    readonly title: string;
    readonly timeLabel: string;
    readonly locationLabel?: string;
    readonly inProgress?: boolean;
  } | null;
  readonly recentSaved?: {
    readonly id: string;
    readonly title: string;
    readonly durationMinutes: number;
  } | null;
  readonly onStartOrQuickPrepare: () => void;
  readonly onAutoGenerate50m: () => void;
  readonly onResumeRecent: () => void;
}

function detectPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const TodayStudioHomeCard: React.FC<TodayStudioHomeCardProps> = ({
  apparatus,
  activeTitle,
  plannedMinutes,
  targetMinutes,
  exerciseCount,
  canStartNow,
  nextScheduled,
  recentSaved,
  onStartOrQuickPrepare,
  onAutoGenerate50m,
  onResumeRecent,
}) => {
  const hero = getApparatusEditorialHero(apparatus);
  const [prefersReduced, setPrefersReduced] = useState<boolean>(detectPrefersReducedMotion);
  const [videoFailed, setVideoFailed] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setPrefersReduced(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const isJsdom = typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);
  const showAmbientVideo =
    Boolean(hero.ambientLoopWebmSrc) && !prefersReduced && !videoFailed && !isJsdom;

  const badgeText = nextScheduled
    ? nextScheduled.inProgress
      ? '지금 진행 시간 · 오늘 수업'
      : '오늘 다음 수업'
    : canStartNow
      ? `수업 준비 완료 · ${hero.labelKo}`
      : `오늘 홈 · ${hero.labelKo}`;

  const headlineText = nextScheduled
    ? nextScheduled.title
    : activeTitle.trim() || `${hero.labelKo} 50분 수업 시작하기`;

  const metaLine = nextScheduled
    ? [nextScheduled.timeLabel, nextScheduled.locationLabel, `${plannedMinutes}/${targetMinutes}분`]
        .filter(Boolean)
        .join(' · ')
    : `${plannedMinutes} / ${targetMinutes}분 · 동작 ${exerciseCount}개`;

  return (
    <section
      className="pf-today-home-card"
      data-testid="today-studio-home-card"
      aria-label="오늘 수업 빠른 시작"
    >
      <div className="pf-today-home-card__top">
        <div className="pf-today-home-card__copy">
          <span className="pf-today-home-card__eyebrow">{badgeText}</span>
          <h2 className="pf-today-home-card__title">{headlineText}</h2>
          <p className="pf-today-home-card__meta">{metaLine}</p>
        </div>
        <div
          className="pf-today-home-card__media"
          data-testid="today-home-visual-frame"
          aria-hidden="true"
        >
          {showAmbientVideo ? (
            <video
              key={hero.ambientLoopWebmSrc}
              className="pf-today-home-card__video"
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              poster={hero.portraitWebpSrc}
              onError={() => setVideoFailed(true)}
            >
              <source src={hero.ambientLoopWebmSrc} type="video/webm" />
            </video>
          ) : (
            <EditorialApparatusImage
              apparatus={apparatus}
              preferPortrait
              eager
              alt=""
              className="pf-today-home-card__img"
            />
          )}
        </div>
      </div>

      <div className="pf-today-home-card__actions">
        <button
          type="button"
          className="pf-today-home-btn pf-today-home-btn--primary"
          data-testid="today-home-start-btn"
          onClick={onStartOrQuickPrepare}
        >
          <Play size={16} strokeWidth={1.75} fill="currentColor" aria-hidden="true" />
          <span>{canStartNow ? '바로 시작' : '바로 시작 준비'}</span>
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
          title={recentSaved ? `${recentSaved.title} (${recentSaved.durationMinutes}분)` : '추천 템플릿 열기'}
        >
          <History size={15} strokeWidth={1.65} aria-hidden="true" />
          <span>
            {recentSaved ? `최근 수업 이어가기` : '추천 템플릿 보기'}
          </span>
        </button>
      </div>
    </section>
  );
};
