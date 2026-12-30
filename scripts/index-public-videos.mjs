// Build an offline index of approved provider links. This never requests a video or a web page.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL, URL } from 'node:url';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

const pilatesAnytime =
  /^https:\/\/www\.pilatesanytime\.com\/(exercise|class|workshop)-view\/([1-9]\d*)\/video\/[\w-]+$/;
const balancedBody = /^https:\/\/video\.pilates.com\/programs\/([\w-]+)$/;
const allowedApparatus = new Set(['mat', 'chair', 'barrel', 'cadillac', 'reformer']);
const kinds = new Set(['class', 'exercise', 'workshop', 'equipment']);

export function identify(url, metadata) {
  if (metadata?.code !== '200' || metadata.same !== true) return;
  const title = metadata.title;
  if (typeof title !== 'string' || !title.trim() || title.length >= 160) return;
  const sourceTag = createHash('sha256')
    .update(url + '\n' + title)
    .digest('hex')
    .slice(0, 12);
  const anytime = url.match(pilatesAnytime);
  if (anytime) {
    const [, type, number] = anytime;
    // The final "with" separates the subject from the presenter. The title also
    // contains the provider's page number, which must match the URL exactly.
    const parts = title.match(
      /^.+ with (.+?) - (Exercise|Class|Tutorial|Workshop|Introduction|Special|Discussion) (\d+)(?: \| Pilates Anytime)?$/,
    );
    if (!parts || parts[3] !== number) return;
    const kind = parts[2] === 'Exercise' ? 'exercise' : parts[2] === 'Class' ? 'class' : 'workshop';
    if (kind !== type) return;
    const instructor = parts[1] === 'Pilates Anytime' ? undefined : parts[1];
    return { id: 'pa-' + number, sourceTag, url, kind, instructor };
  }
  const balanced = url.match(balancedBody);
  if (balanced && metadata.hasVideo === true && !/\.(?:mp4|mov|m4v|webm)$/i.test(title.trim())) {
    return { id: 'bb-' + balanced[1], sourceTag, url };
  }
}

function list(value) {
  return value ? value.split(',') : [];
}

export function compile(reviews, candidates) {
  const approved = new Set();
  const [header, ...lines] = reviews.trimEnd().split(/\r?\n/);
  if (header !== 'source\tcheck\tkind\tapparatus\tprops\tlabel')
    throw Error('Unexpected review columns');
  return lines.map((line, index) => {
    const fields = line.split('\t');
    const [id, sourceTag, kind, equipment, tools, title] = fields;
    const fail = (reason) => {
      throw Error('review.tsv #' + (index + 2) + ' ' + id + ' · ' + reason);
    };
    const source = candidates.get(id);
    if (approved.has(id)) fail('duplicate link');
    approved.add(id);
    if (!source || source.sourceTag !== sourceTag) fail('missing or changed source, review again');
    if (fields.length !== 6 || !/[가-힣]/.test(title) || title.length > 45 || /[<>]/.test(title))
      fail('check label');
    if (!kinds.has(kind) || (source.kind && source.kind !== kind)) fail('check category');
    const apparatus = list(equipment);
    const props = list(tools);
    if (apparatus.some((item) => !allowedApparatus.has(item))) fail('unknown apparatus');
    if (new Set(apparatus).size !== apparatus.length || new Set(props).size !== props.length)
      fail('duplicate equipment');
    if (props.some((item) => !/[가-힣]/.test(item) || item.length > 24)) fail('check props');
    const row = [source.url, title, kind, apparatus, props];
    if (source.instructor) row.push(source.instructor);
    return row;
  });
}

function readCandidates(sourceDir) {
  const candidates = new Map();
  for (const stem of ['anytime', 'balanced']) {
    const data = JSON.parse(readFileSync(resolve(sourceDir, stem + '-checked.json'), 'utf8'));
    for (const [url, metadata] of Object.entries(data)) {
      const source = identify(url, metadata);
      if (!source) continue;
      const id = source.id;
      if ((stem === 'anytime') !== id.startsWith('pa-'))
        throw Error('Unexpected provider for ' + id);
      if (candidates.has(id)) throw Error('Duplicate source ID ' + id);
      candidates.set(id, source);
    }
  }
  return candidates;
}

function main() {
  const directory = fileURLToPath(new URL('../src/features/publicVideos/', import.meta.url));
  const registry = resolve(directory, 'review.tsv');
  const output = resolve(directory, 'pages.ts');
  const { values } = parseArgs({
    options: {
      'source-dir': { type: 'string' },
      'checked-on': { type: 'string' },
      check: { type: 'boolean' },
      write: { type: 'boolean' },
      list: { type: 'boolean' },
    },
  });
  if (
    !values['source-dir'] ||
    [values.check, values.write, values.list].filter(Boolean).length !== 1
  ) {
    throw Error('Use --source-dir DIR and one of --check, --write or --list');
  }
  const reviews = readFileSync(registry, 'utf8');
  const candidates = readCandidates(values['source-dir']);
  if (values.list) {
    const known = new Set(
      reviews.split(/\r?\n/).map((line) => line.split('\t').slice(0, 2).join('\t')),
    );
    for (const { id, sourceTag, url } of candidates.values()) {
      if (!known.has(id + '\t' + sourceTag)) console.log([id, sourceTag, url].join('\t'));
    }
    return;
  }
  const date = values['checked-on'];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toISOString().slice(0, 10) !== date) {
    throw Error('Pass the actual date of the source checks with --checked-on YYYY-MM-DD');
  }
  const pages = compile(reviews, candidates);
  const code = [
    '// Generated from review.tsv by scripts/index-public-videos.mjs. No video assets are embedded.',
    "import type { Page } from './types';",
    '',
    "export const checkedOn = '" + date + "';",
    '',
    '// prettier-ignore',
    'export const pages: readonly Page[] = [',
    ...pages.map((page) => '  ' + JSON.stringify(page) + ','),
    '];',
    '',
  ].join('\n');
  if (values.write) writeFileSync(output, code);
  if (readFileSync(output, 'utf8') !== code)
    throw Error('Index differs from the reviewed snapshot');
  console.log(pages.length + ' reviewed links · ' + date);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main();
