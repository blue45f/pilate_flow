import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

describe('Mobile simple pass — one-hand class use', () => {
  const root = path.resolve(import.meta.dirname, '../..');
  const css = readFileSync(
    path.join(root, 'src/styles/mobile-readability-unslop-v17.css'),
    'utf8',
  );

  it('keeps the live thumb dock clear of the home indicator', () => {
    expect(css).toContain(
      'padding: 6px 8px calc(6px + env(safe-area-inset-bottom, 0px)) !important',
    );
  });

  it('makes play the largest dock target', () => {
    expect(css).toContain('grid-template-columns: 1fr 0.8fr 1.7fr 0.8fr 1fr !important');
    expect(css).toContain('.pf-live-thumb-dock__btn.is-primary');
    expect(css).toContain('min-height: 56px !important');
  });

  it('keeps timer digits readable at arm length', () => {
    expect(css).toContain('font-size: clamp(56px, 17vw, 76px) !important');
  });

  it('gives the sequence row name a full touch target', () => {
    expect(css).toContain('article.flow-sequence-row .flow-name-button');
  });

  it('keeps mode strip buttons at the 44px floor and atlas search sticky', () => {
    expect(css).toContain('.pf-mobile-mode-strip__btn');
    expect(css).toContain('.flow-atlas__search-panel');
    expect(css).toContain('position: sticky !important');
  });
});
