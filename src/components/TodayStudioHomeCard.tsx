import { useState, type ReactNode } from 'react';
import { ArrowRight, ChevronDown, History, ListChecks, ListPlus, Play, SlidersHorizontal, X } from 'lucide-react';
import type { ApparatusType } from '../types/pilates';
import { getApparatusEditorialHero } from '../utils/instructorUxHelpers';
import { EditorialApparatusImage } from './EditorialApparatusCard';
import illustrationSmall from '../assets/atelier/class-intro-640.webp';
import illustration from '../assets/atelier/class-intro-1280.webp';
import illustrationWide from '../assets/atelier/class-intro-1792.webp';
import matSmall from '../assets/atelier/mat-practice-640.webp';
import matWide from '../assets/atelier/mat-practice-1280.webp';
import reformerSmall from '../assets/atelier/apparatus-practice-640.webp';
import reformerWide from '../assets/atelier/apparatus-practice-1280.webp';

interface TodayStudioHomeCardProps {
  readonly apparatus: ApparatusType | 'mixed';
  readonly apparatusLabel: string;
  readonly levelLabel: string;
  readonly activeTitle: string;
  readonly plannedMinutes: number;
  readonly targetMinutes: number;
  readonly exerciseCount: number;
  readonly canStartNow: boolean;
  readonly hasSteps: boolean;
  readonly recentSaved?: { title: string; durationMinutes: number } | null;
  readonly onStartOrQuickPrepare: () => void;
  readonly onAutoGenerate: () => void;
  readonly onResumeRecent: () => void;
  readonly onToggleBrief: () => void;
  readonly expanded: boolean;
  readonly children: ReactNode;
}

const portraitSources = {
  mat: [matSmall, matWide],
  reformer: [reformerSmall, reformerWide],
} as const;

function ClassPhotograph({ apparatus }: Pick<TodayStudioHomeCardProps, 'apparatus'>) {
  const [failed, setFailed] = useState(false);
  const sources = apparatus === 'mat' || apparatus === 'reformer' ? portraitSources[apparatus] : null;
  if (!sources || failed) return <EditorialApparatusImage apparatus={apparatus} preferPortrait eager alt="" />;
  return (
    <picture>
      <source type="image/webp" srcSet={`${sources[0]} 640w, ${sources[1]} 1280w`}
        sizes="(max-width: 620px) 100vw, (max-width: 1199px) 47vw, 640px" />
      <img src={getApparatusEditorialHero(apparatus).portraitWebpSrc} decoding="async"
        fetchPriority="high" alt="" onError={() => setFailed(true)} />
    </picture>
  );
}

export function TodayStudioHomeCard({
  apparatus, apparatusLabel, levelLabel, activeTitle, plannedMinutes, targetMinutes,
  exerciseCount, canStartNow, recentSaved, hasSteps, onStartOrQuickPrepare,
  onAutoGenerate, onResumeRecent, onToggleBrief, expanded, children,
}: TodayStudioHomeCardProps) {
  const PrimaryIcon = canStartNow ? Play : ListChecks;
  return (
    <section className="class-cover" data-draft={hasSteps} data-apparatus={apparatus}
      data-testid="today-studio-home-card" aria-label="현재 수업 빠른 작업">
      <div className="class-cover__body">
        <div className="class-cover__intro">
          <button type="button" className="class-cover__settings" onClick={onToggleBrief}
            aria-expanded={expanded} aria-controls="flow-class-brief"
            aria-label={`수업 설정 · ${apparatusLabel} · ${levelLabel} · ${targetMinutes}분`}>
            <SlidersHorizontal size={16} aria-hidden />
            {apparatusLabel} · {levelLabel} · {targetMinutes}분
            <ChevronDown size={16} aria-hidden />
          </button>
          <h2>{activeTitle.trim() || `${apparatusLabel} 수업`}</h2>
          {hasSteps && (
            <p className="class-cover__progress">
              <span>동작 <strong>{exerciseCount}개</strong></span>
              <span aria-hidden="true">·</span>
              <span>구성 <strong>{plannedMinutes}분</strong> / 목표 {targetMinutes}분</span>
            </p>
          )}
          <div className="class-cover__actions">
            {hasSteps ? (
              <button type="button" className="class-cover__go" data-testid="today-home-start-btn"
                onClick={onStartOrQuickPrepare}>
                <PrimaryIcon size={17} aria-hidden /> {canStartNow ? '바로 진행' : '시작 전 확인'}
              </button>
            ) : (
              <>
                <button type="button" className="class-cover__go" data-testid="today-home-autogen-50m-btn"
                  onClick={onAutoGenerate}>
                  자동으로 만들기 <ArrowRight size={18} aria-hidden />
                </button>
                <button type="button" className="class-cover__pick" data-testid="today-home-start-btn"
                  onClick={onStartOrQuickPrepare}>
                  <ListPlus size={18} aria-hidden /> 직접 고르기
                </button>
              </>
            )}
          </div>
          <button type="button" className="class-cover__recent" data-testid="today-home-resume-recent-btn"
            title={recentSaved ? `${recentSaved.title} (${recentSaved.durationMinutes}분)` : '수업 템플릿'}
            onClick={onResumeRecent}>
            <History size={16} aria-hidden /> {recentSaved ? '최근 수업 열기' : '템플릿 보기'}
          </button>
        </div>
        <div className="class-cover__photo" aria-hidden="true" data-testid="today-home-visual-frame">
          {hasSteps ? <ClassPhotograph key={apparatus} apparatus={apparatus} /> : (
            <picture>
              <img src={illustration} srcSet={`${illustrationSmall} 640w, ${illustration} 1280w, ${illustrationWide} 1792w`}
                sizes="(max-width: 620px) 100vw, (max-width: 1300px) 65vw, 810px"
                fetchPriority="high" alt="" />
            </picture>
          )}
        </div>
      </div>
      <div id="flow-class-brief" className="flow-class-brief" data-expanded={expanded}>
        {children}
        <button type="button" className="flow-button class-cover__done" onClick={onToggleBrief}>
          <X size={16} aria-hidden /> 설정 닫기
        </button>
      </div>
    </section>
  );
}
