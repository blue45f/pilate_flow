import assert from 'node:assert/strict';
import { test } from 'node:test';
import { discover, verify } from './collect-exercise-studies.mjs';

const paper = {
  id: 'toe-tap-ultrasound',
  author: 'Tsartsapakis I',
  year: 2024,
  doi: '10.3390/jfmk9020070',
  pmid: '38651428',
  url: 'https://doi.org/10.3390/jfmk9020070',
};
const crossref = {
  DOI: paper.doi.toUpperCase(),
  'container-title': ['Journal of Functional Morphology and Kinesiology'],
  author: [{ family: 'Tsartsapakis' }],
  issued: { 'date-parts': [[2024, 4, 18]] },
};

test('checks year, first author and Medline identifier without forwarding exercise or user data', async () => {
  const calls = [];
  const citation = await verify({ ...paper, methods: 'private text' }, async (url) => {
    calls.push(new URL(url));
    if (calls.length === 1) return { message: crossref };
    return { resultList: { result: [{ id: paper.pmid, doi: paper.doi }] } };
  });
  assert.deepEqual(
    calls.map((url) => url.hostname),
    ['api.crossref.org', 'www.ebi.ac.uk'],
  );
  assert.equal(calls[0].pathname, '/works/' + paper.doi);
  assert.equal(calls[1].searchParams.get('query'), 'EXT_ID:38651428 AND SRC:MED');
  assert.equal(citation.doi, paper.doi);
  assert.equal(citation.source, paper.url);
  assert.doesNotMatch(JSON.stringify({ citation, calls }), /private/);
});

test('rejects conflicting DOI, author, year, PMID or a missing PubMed record', async () => {
  for (const changed of [{ doi: '10.3390/other' }, { year: 2019 }, { author: 'Other A' }]) {
    await assert.rejects(
      verify({ ...paper, ...changed }, async () => ({ message: crossref })),
      /Crossref mismatch/,
    );
  }
  for (const result of [
    [],
    [{ id: '999', doi: paper.doi }],
    [{ id: paper.pmid, doi: '10.3390/other' }],
  ]) {
    await assert.rejects(
      verify(paper, async () => ({ message: crossref, resultList: { result } })),
      /PubMed link mismatch/,
    );
  }
});

test('collects one metadata row per DOI and never reproduces title or abstract text', async () => {
  const rows = await discover(
    async () => ({
      message: {
        items: [
          { ...crossref, title: ['Pilates fixture'], abstract: 'private' },
          { ...crossref, DOI: paper.doi, title: ['Pilates fixture'] },
          { ...crossref, DOI: '10.1000/unrelated', title: ['Other'] },
        ],
      },
    }),
    async () => {},
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].doi, paper.doi);
  assert.doesNotMatch(JSON.stringify(rows), /private|fixture/);
});
