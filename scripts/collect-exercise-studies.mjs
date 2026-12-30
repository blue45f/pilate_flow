// Public metadata only. This CLI never runs in the app and never writes to its source.
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { setTimeout as pause } from 'node:timers/promises';

const crossref = 'https://api.crossref.org/works';
const europePmc = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search';
const queries = [
  'Wunda chair Pilates muscle activity',
  'Cadillac Pilates electromyography exercise spring',
  'Pilates Mat muscle activity EMG exercises',
  'Pilates Reformer motion analysis EMG',
  'electromyography Pilates movements electromyographic comparison arm shoulder',
  'Wunda chair swan eletromiográfica músculos',
  'músculos Cadillac leg circle roll back eletromiográfica',
  'footwork Pilates atividade muscular cinemática',
  'Pilates lower limb force foot work',
  'hundred teaser músculos Pilates',
  'core stability exercises muscle thickness activation maneuvers',
  'scapular protraction retraction electromyographic patterns exercises',
];

async function readJson(url) {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'FlowAtelier-StudyIndex/1.0' },
      signal: AbortSignal.timeout(20000),
    });
    if (response.ok) return response.json();
    const transient = response.status === 429 || response.status >= 500;
    if (!transient || attempt >= 2) throw new Error('HTTP ' + response.status + ' ' + url);
    const delay = Number(response.headers.get('retry-after'));
    await pause(1000 * (delay > 0 ? delay : 2 ** (attempt + 1)));
  }
}

function citation(item) {
  return {
    doi: item.DOI.toLowerCase(),
    firstAuthor: item.author?.[0]?.family,
    journal: item['container-title']?.[0],
    year: item.issued?.['date-parts']?.[0]?.[0],
    url: 'https://doi.org/' + item.DOI,
  };
}

// Non-Pilates titles may still describe an apparatus or a specific comparison.
// These are leads for a human reviewer. No title can link an exercise on its own.
const relevant =
  /pilates|wunda chair|cadillac|core stability exercises.*muscle thickness|scapular muscles.*protraction/i;
export async function discover(get = readJson, wait = pause) {
  const found = new Map();
  for (const title of queries) {
    const params = new URLSearchParams({
      'query.title': title,
      select: 'DOI,title,author,resource,type,issued,container-title',
      rows: '60',
      filter: 'type:journal-article',
    });
    const { message } = await get(crossref + '?' + params);
    for (const item of message.items) {
      if (!item.DOI || !item.title?.some((value) => relevant.test(value))) continue;
      const candidate = citation(item);
      found.set(candidate.doi, candidate);
    }
    await wait(1100);
  }
  return [...found.values()].sort((a, b) => a.doi.localeCompare(b.doi));
}

export async function verify(study, get = readJson) {
  const { message } = await get(crossref + '/' + study.doi);
  const actual = citation(message);
  const familyName = study.author.slice(0, study.author.lastIndexOf(' '));
  if (
    actual.doi !== study.doi.toLowerCase() ||
    actual.year !== study.year ||
    actual.firstAuthor !== familyName ||
    !actual.journal
  ) {
    throw new Error('Crossref mismatch ' + JSON.stringify(actual));
  }
  if (study.pmid) {
    const params = new URLSearchParams({
      query: 'EXT_ID:' + study.pmid + ' AND SRC:MED',
      format: 'json',
      pageSize: '1',
    });
    const { resultList } = await get(europePmc + '?' + params);
    const paper = resultList?.result?.[0];
    if (paper?.id !== study.pmid || paper?.doi?.toLowerCase() !== actual.doi) {
      throw new Error('PubMed link mismatch ' + study.pmid);
    }
  }
  return { id: study.id, ...actual, pmid: study.pmid, source: study.url };
}

async function run() {
  const { values } = parseArgs({ options: { discover: { type: 'boolean' } } });
  if (values.discover) {
    console.log(JSON.stringify(await discover(), null, 2));
    return;
  }
  const { movementStudies } = await import('../src/features/pilatesResearch/movementStudies.ts');
  const checked = [];
  for (const study of movementStudies) {
    try {
      checked.push(await verify(study));
    } catch (error) {
      console.error(study.id, error.message);
      process.exitCode = 1;
    }
    await pause(1100);
  }
  console.log(JSON.stringify(checked, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run();
