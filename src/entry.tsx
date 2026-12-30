import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

async function enter() {
  if (new URLSearchParams(window.location.search).get('view') !== 'research') {
    await import('./main');
    return;
  }

  // A reference tab has no reason to open the instructor's drafts or cloud session.
  const [{ default: ResearchPage }, { startPwa }] = await Promise.all([
    import('./features/studioResearch/ResearchPage'),
    import('./lib/pwa'),
    import('pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'),
    import('./features/studioResearch/standalone.css'),
  ]);
  startPwa({ registerServiceWorker: import.meta.env.PROD });
  createRoot(document.getElementById('root')!).render(<StrictMode><ResearchPage /></StrictMode>);
}

void enter().catch((error: unknown) => {
  console.error('Could not load the requested screen', error);
  const root = document.getElementById('root');
  if (root && !root.firstChild) {
    root.setAttribute('role', 'alert');
    root.textContent = '화면을 불러오지 못했어요. 연결을 확인한 뒤 ';
    const action = document.createElement('a');
    action.href = window.location.href;
    action.textContent = '다시 열기';
    root.append(action);
  }
});
