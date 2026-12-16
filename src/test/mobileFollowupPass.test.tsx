import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

describe('Mobile follow-up — timer first, one dock', () => {
  const root = path.resolve(import.meta.dirname, '../..');
  const css = readFileSync(
    path.join(root, 'src/styles/mobile-readability-unslop-v17.css'),
    'utf8',
  );
  const live = readFileSync(path.join(root, 'src/components/LiveStageView.tsx'), 'utf8');
  const workbench = readFileSync(
    path.join(root, 'src/components/SequenceStudioWorkbench.tsx'),
    'utf8',
  );
  const viewport = readFileSync(path.join(root, 'src/lib/visualViewport.ts'), 'utf8');

  it('collapses live header and mode buttons behind one toggle', () => {
    expect(live).toContain('live-stage-chrome-toggle');
    expect(css).toContain('.teaching-stage.is-chrome-collapsed .pf-live-chrome');
  });

  it('keeps one set of play controls on mobile', () => {
    expect(css).toContain('.teaching-stage .teaching-play-controls');
  });

  it('supports long-press touch reorder from the drag handle', () => {
    expect(workbench).toContain('sequence-long-press-handle');
    expect(workbench).toContain('길게 눌러 순서 바꾸기');
    expect(css).toContain('touch-action: none');
  });

  it('tracks the iOS keyboard inset through visualViewport', () => {
    expect(viewport).toContain('--pf-keyboard-inset');
    expect(css).toContain('var(--pf-keyboard-inset)');
  });

  it('shrinks atlas cards to name, target and add action', () => {
    expect(css).toContain('.movement-card .movement-english');
    expect(css).toContain('-webkit-line-clamp: 2');
  });
});
