import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { resolveBrowserSourceFile, transformRepoFileForBrowser } from './ts-loader-hooks.mjs';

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

  assert.equal(resolveBrowserSourceFile(app, root), app);
  assert.match(transformRepoFileForBrowser(app, root), /from '\/src\/values\.ts'/);
  assert.match(transformRepoFileForBrowser(data, root), /export default \{"enabled":true\}/);
  for (const rejected of [sibling, link, text, src]) {
    assert.throws(() => resolveBrowserSourceFile(rejected, root), RangeError);
  }
});
