import assert from 'node:assert/strict';
import test from 'node:test';
import { parseTrackedTests, selectTests } from './run-deployment-regressions.mjs';

const old = 'a'.repeat(40);
const next = 'b'.repeat(40);
const required = 'src/required.test.ts';
const legacy = 'src/legacy.test.ts';
const changed = 'src/changed.test.ts';
const added = 'src/added.spec.tsx';
const nodeOnly = 'src/engine.test.mjs';

function fixture() {
  return {
    ledger: {
      baselineCommit: old,
      required: [required],
      nodeOnly: [nodeOnly],
      unchangedLegacy: { [legacy]: old, [changed]: old },
    },
    tracked: new Map([[required, old], [legacy, old], [changed, next], [added, next], [nodeOnly, old]]),
    discovered: new Set([required, legacy, changed, added]),
  };
}

test('preserves required tests and automatically selects changed/new tests exactly once', () => {
  assert.deepEqual(selectTests(fixture()), {
    vitest: [added, changed, required],
    node: [nodeOnly],
  });
});

test('a modified working-tree regression is selected even if its indexed blob is unchanged', () => {
  const input = fixture();
  input.modified = new Set([legacy]);
  assert.deepEqual(selectTests(input).vitest, [added, changed, legacy, required]);
});

test('promoting unchanged legacy to required runs it permanently', () => {
  const input = fixture();
  delete input.ledger.unchangedLegacy[legacy];
  input.ledger.required.push(legacy);
  assert.deepEqual(selectTests(input).vitest, [added, changed, legacy, required]);
});

test('fails closed for missing, undetected, duplicate, or overlapping test registration', () => {
  let input = fixture();
  input.tracked.delete(required);
  assert.throws(() => selectTests(input), /Required.*missing/);
  input = fixture();
  input.discovered.delete(added);
  assert.throws(() => selectTests(input), /not discovered/);
  input = fixture();
  input.discovered.delete(legacy);
  assert.throws(() => selectTests(input), /not discovered/);
  input = fixture();
  input.discovered.add(nodeOnly);
  assert.throws(() => selectTests(input), /also selected/);
  input = fixture();
  input.ledger.required.push(required);
  assert.throws(() => selectTests(input), /duplicate/);
  input = fixture();
  input.ledger.unchangedLegacy[required] = old;
  assert.throws(() => selectTests(input), /Invalid legacy/);
  input = fixture();
  input.discovered.add('src/untracked.test.ts');
  assert.throws(() => selectTests(input), /Untracked/);
});

test('parses exact tracked test paths including whitespace, rejects unmerged and non-regular tests', () => {
  const entries = [`100644 ${old} 0\tsrc/a b.test.ts`, `100644 ${next} 0\tsrc/not-a-test.ts`];
  assert.deepEqual(parseTrackedTests(entries.join('\0') + '\0'), new Map([['src/a b.test.ts', old]]));
  assert.throws(() => parseTrackedTests(`100644 ${old} 1\t${required}\0`), /uniquely tracked/);
  assert.throws(() => parseTrackedTests(`120000 ${old} 0\t${required}\0`), /regular file/);
});

test('orders selected paths deterministically by UTF-16 code units', () => {
  const input = fixture();
  const extra = ['src/é.test.ts', 'src/Z.test.ts', 'src/가.test.ts', 'src/A.test.ts'];
  for (const file of extra) {
    input.tracked.set(file, next);
    input.discovered.add(file);
  }
  assert.deepEqual(selectTests(input).vitest, [
    'src/A.test.ts', 'src/Z.test.ts', added, changed, required, 'src/é.test.ts', 'src/가.test.ts',
  ]);
});
