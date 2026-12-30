import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCheck,
  ChevronRight,
  ContactRound,
  QrCode,
  ReceiptText,
  Video,
} from 'lucide-react';
import { usePilatesStore } from '../store/usePilatesStore';
import { MovementWorkspaceCover } from './EditorialApparatusCard';
import { StudioAgenda } from '../features/classJourney/StudioAgenda';
import '../styles/atelier-studio-os-v6.css';

const StudioSettlement = lazy(() =>
  import('../features/classJourney/StudioSettlement').then((m) => ({
    default: m.StudioSettlement,
  })),
);
const StudioLessons = lazy(() =>
  import('../features/classJourney/StudioLessons').then((m) => ({ default: m.StudioLessons })),
);
const StudioAttendance = lazy(() =>
  import('../features/classJourney/StudioAttendance').then((m) => ({
    default: m.StudioAttendance,
  })),
);
const StudioMemberNotes = lazy(() =>
  import('../features/classJourney/StudioMemberNotes').then((m) => ({
    default: m.StudioMemberNotes,
  })),
);
const StationLinks = lazy(() =>
  import('./StudioFloorLiveTelemetryStrip').then((m) => ({
    default: m.StudioFloorLiveTelemetryStrip,
  })),
);
const RemoteClass = lazy(() =>
  import('./TelePilatesAndClassCoPilotHub').then((m) => ({
    default: m.TelePilatesAndClassCoPilotHub,
  })),
);

const tools = {
  insights: { name: '강사료 계산', icon: ReceiptText },
  members: { name: '자리 메모와 회원 안내', icon: ContactRound },
  sequences: { name: '50분 수업안', icon: BookOpen },
  tele: { name: '화상 수업', icon: Video },
  cameras: { name: '그룹 카메라 연결', icon: QrCode },
  floor: { name: '출석과 대기 연습', icon: CheckCheck },
} as const;

type Tool = keyof typeof tools;
export type StudioOsSection = 'today' | Tool;

export interface AtelierStudioOsWorkspaceProps {
  readonly initialSection?: StudioOsSection;
  readonly onOpenWorkbench?: () => void;
  readonly onStartLiveStage?: () => void;
  readonly onOpenMemberPortal?: () => void;
  readonly onOpenSchedule?: () => void;
  readonly onOpenHistory?: () => void;
}

function startSection(initial: StudioOsSection) {
  if (typeof window === 'undefined') return initial;
  const params = new URLSearchParams(window.location.search);
  return params.has('teleRoom') || params.get('section')?.trim().toLowerCase() === 'tele'
    ? 'tele'
    : initial;
}

export function AtelierStudioOsWorkspace({
  initialSection = 'today',
  onOpenWorkbench,
  onStartLiveStage,
  onOpenMemberPortal,
  onOpenSchedule,
  onOpenHistory,
}: AtelierStudioOsWorkspaceProps) {
  const [section, setSection] = useState<StudioOsSection>(() => startSection(initialSection));
  const [toolsOpen, setToolsOpen] = useState(
    () => !usePilatesStore.getState().instructorSchedule.classes.length,
  );
  const [preset, setPreset] = useState<string>();
  const current = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLButtonElement | null>(null);
  const opened = useRef(false);
  const home = section === 'today';

  useEffect(() => {
    if (!opened.current) return;
    const target = home ? returnTo.current : current.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView?.({ block: home ? 'nearest' : 'start', behavior: 'instant' });
  }, [home, section]);

  return (
    <section
      className="studio-management"
      data-testid="atelier-studio-os-workspace"
      aria-label="스튜디오 관리"
    >
      <MovementWorkspaceCover title="스튜디오 관리" description="">
        {home ? (
          onOpenSchedule && (
            <button type="button" className="cover-primary-action" onClick={onOpenSchedule}>
              <CalendarDays size={17} aria-hidden /> 수업 일정
            </button>
          )
        ) : (
          <button
            type="button"
            className="cover-primary-action"
            onClick={() => setSection('today')}
          >
            <ArrowLeft size={17} aria-hidden /> 돌아가기
          </button>
        )}
      </MovementWorkspaceCover>

      <div hidden={!home}>
        <StudioAgenda onOpenSchedule={onOpenSchedule} onOpenHistory={onOpenHistory} />
        <details
          className="studio-tools"
          data-testid="studio-tools"
          open={toolsOpen}
          onToggle={(event) => setToolsOpen(event.currentTarget.open)}
        >
          <summary>운영 도구 {!toolsOpen && <small>정산 · 회원 안내 · 화상 수업</small>}</summary>
          <nav aria-label="운영 도구">
            {(Object.keys(tools) as Tool[]).map((id) => {
              const { name, icon: Icon } = tools[id];
              return (
                <button
                  type="button"
                  key={id}
                  data-testid={'os-tab-' + id}
                  onClick={(e) => {
                    returnTo.current = e.currentTarget;
                    opened.current = true;
                    setSection(id);
                  }}
                >
                  <Icon size={20} aria-hidden />
                  {name}
                  <ChevronRight size={17} aria-hidden />
                </button>
              );
            })}
          </nav>
        </details>
      </div>

      {!home && (
        <div
          className="studio-selection"
          role="region"
          aria-label={tools[section].name}
          tabIndex={-1}
          ref={current}
        >
          <Suspense fallback={<p role="status">{tools[section].name} 준비 중…</p>}>
            {section === 'insights' && <StudioSettlement onOpenHistory={onOpenHistory} />}
            {section === 'members' && <StudioMemberNotes />}
            {section === 'sequences' && (
              <StudioLessons
                initialPreset={preset}
                onOpenWorkbench={onOpenWorkbench}
                onStartLiveStage={onStartLiveStage}
              />
            )}
            {section === 'tele' && <RemoteClass />}
            {section === 'cameras' && <StationLinks onOpenTeleSection={() => setSection('tele')} />}
            {section === 'floor' && (
              <StudioAttendance
                onOpenMemberPortal={onOpenMemberPortal}
                onOpenPreset={(id) => {
                  setPreset(id);
                  setSection('sequences');
                }}
              />
            )}
          </Suspense>
        </div>
      )}
    </section>
  );
}
