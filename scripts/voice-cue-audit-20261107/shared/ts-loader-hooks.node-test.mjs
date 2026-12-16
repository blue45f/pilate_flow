import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createBrowserSourceSnapshot } from './ts-loader-hooks.mjs';

test('browser audit reads only allowed module files physically inside src', (t) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'pilates-audit-boundary-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const src = join(root, 'src');
  const otherDir = join(root, 'src-other');
  mkdirSync(src);
  mkdirSync(otherDir);
  const app = join(src, 'entry.ts');
  writeFileSync(app, "import { n } from './values';\nexport const value: number = n;");
  writeFileSync(join(src, 'values.ts'), 'export const n = 2;');
  const data = join(src, 'item.json');
  writeFileSync(data, '{"enabled":true}');
  const text = join(src, 'notes.txt');
  writeFileSync(text, 'synthetic notes');
  const sibling = join(otherDir, 'fixture.ts');
  writeFileSync(sibling, 'export const other = true;');
  const link = join(src, 'linked.ts');
  symlinkSync(sibling, link);

  const snapshot = createBrowserSourceSnapshot(root, ['entry.ts', 'item.json']);
  assert.match(snapshot.get('/src/entry.ts'), /from '\/src\/values\.ts'/);
  assert.match(snapshot.get('/src/item.json'), /export default \{"enabled":true\}/);
  assert.match(snapshot.get('/src/values.ts'), /export const n = 2/);
  for (const omitted of ['/src/linked.ts', '/src/notes.txt', '/src-other/fixture.ts']) {
    assert.equal(snapshot.get(omitted), undefined);
  }

  // The serving-time view is closed even if a source file changes after startup.
  writeFileSync(join(src, 'values.ts'), 'export const n = 3;');
  assert.match(snapshot.get('/src/values.ts'), /export const n = 2/);
});
