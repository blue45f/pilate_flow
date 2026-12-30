import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { ArrowLeft, BookOpenText, Box, Columns2, Film } from 'lucide-react';
import AppsPanel from './AppsPanel';
import { currentSection, nextParams, useResearchNavigation, type Section } from './navigation';
import './research.css';

const StudiesPanel = lazy(() => import('./StudiesPanel'));
const VideosPanel = lazy(() => import('./VideosPanel'));
const ToolsPanel = lazy(() => import('../studioTools/ToolsPanel'));

const sections = [
  ['apps', '앱 비교', Columns2],
  ['studies', '논문', BookOpenText],
  ['videos', '영상', Film],
  ['tools', '3D 도구', Box],
] as const;

class PanelBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <div role="alert" className="research-empty">
          <p>자료를 열지 못했습니다. 연결을 확인한 뒤 다시 시도하세요.</p>
          <a className="research-action" href={window.location.href}>
            다시 불러오기
          </a>
        </div>
      );
    return this.props.children;
  }
}

export default function ResearchPage() {
  const route = useResearchNavigation();
  const section = currentSection(route.params);
  const label = sections.find(([key]) => key === section)?.[1];

  useEffect(() => {
    const title = document.title;
    document.title = label + ' · 자료실 · Flow Atelier';
    return () => {
      document.title = title;
    };
  }, [label]);

  const destination = (next: Section) =>
    '?' + nextParams(route.params, { section: next }).toString();

  return (
    <main className="research-room" aria-label="필라테스 자료실">
      <div className="research-shell">
        <header className="research-header">
          <div className="research-brand">
            <span lang="en">Flow Atelier</span>
            <span>자료실</span>
          </div>
          <a href="./" className="research-home">
            <ArrowLeft size={17} aria-hidden />
            수업 만들기
          </a>
          <nav aria-label="자료실 메뉴" className="research-tabs">
            {sections.map(([key, name, Icon]) => (
              <a
                key={key}
                href={destination(key)}
                aria-current={key === section ? 'page' : undefined}
                onClick={(event) => {
                  if (
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey ||
                    event.button !== 0
                  )
                    return;
                  event.preventDefault();
                  if (key !== section) route.change({ section: key });
                }}
              >
                <Icon aria-hidden size={18} strokeWidth={1.8} />
                {name}
              </a>
            ))}
          </nav>
        </header>
        <PanelBoundary key={section}>
          <Suspense
            fallback={
              <p className="research-empty" role="status">
                {label} 자료를 불러오는 중
              </p>
            }
          >
            {section === 'apps' ? (
              <AppsPanel {...route} />
            ) : section === 'studies' ? (
              <StudiesPanel {...route} />
            ) : section === 'videos' ? (
              <VideosPanel {...route} />
            ) : (
              <ToolsPanel />
            )}
          </Suspense>
        </PanelBoundary>
      </div>
    </main>
  );
}
