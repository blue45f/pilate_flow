// Re-check public listing metadata. Do not open embedded players, media URLs,
// accounts, or subscription content. No page HTML or media is persisted.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { setTimeout as pause } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const allowed = {
  'Online Pilates Classes':
    /^https:\/\/onlinepilatesclasses\.com\/pilates-exercises\/(?:wunda-chair|cadillac|reformer|spine-corrector|mat)-exercises\/[a-z0-9-]+\/$/,
  'Inspired Academy': /^https:\/\/inspiredacademy\.com\.au\/repertoire\/[a-z0-9-]+\/$/,
  Physitrack: /^https:\/\/(?:na|us|ca|au)\.physitrack\.com\/home-exercise-video\/[a-z0-9-]+$/,
  'Peak Physio': /^https:\/\/www\.peak-physio\.com\.au\/exercise\/[a-z0-9-]+\/$/,
  'Vero Beach Pilates':
    /^https:\/\/verobeachpilates1\.vhx\.tv\/pilates-for-women\/videos\/[a-z0-9-]+$/,
  Pilatesology: /^https:\/\/pilatesology\.com\/classes\/[a-z0-9-]+\/$/,
};

export function sourceHost(provider, url) {
  if (!Object.hasOwn(allowed, provider) || !allowed[provider].test(url)) {
    throw new Error('Unreviewed source or path');
  }
  return new URL(url).hostname;
}

export function inspectListing(provider, url, html) {
  sourceHost(provider, url);
  const title =
    html.match(/<meta property="og:title" content="([^"]+)"/i)?.[1] ??
    html.match(/<title>([^<]+)<\/title>/i)?.[1];
  if (!title) throw new Error('Missing public title');
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/i)?.[1];
  // Vero Beach lists the demonstration in a named course while its canonical
  // address keeps just the same public video slug.
  const expectedCanonical =
    provider === 'Vero Beach Pilates' ? url.replace('/pilates-for-women/videos/', '/videos/') : url;
  if (canonical && canonical !== expectedCanonical) throw new Error('Canonical URL changed');
  let videoId = '';
  if (provider === 'Inspired Academy') {
    videoId = html.match(/player\.vimeo\.com\/video\/(\d+)/)?.[1];
  } else if (provider === 'Physitrack') {
    if (!html.includes('VideoPlayer') || !html.includes('videoUrl'))
      throw new Error('Missing player');
  } else if (provider === 'Vero Beach Pilates') {
    if (!/free trial/i.test(html) || !/already paid/i.test(html)) throw new Error('Check access');
  } else {
    // OPC pages can carry a shared series ID in metadata. Use the iframe
    // inside the reviewed tutorial, then validate the public oEmbed byline.
    videoId =
      provider === 'Online Pilates Classes'
        ? html.match(/<iframe\b[^>]*youtube(?:-nocookie)?\.com\/embed\/([\w-]{11})/i)?.[1]
        : html.match(/(?:youtu\.be\/|watch\?v=|\/embed\/|\/vi\/)([\w-]{11})/)?.[1];
    if (provider === 'Pilatesology' && !/free trial/i.test(html)) throw new Error('Check access');
    if (
      provider === 'Online Pilates Classes' &&
      !/free (?:online catalogue|tutorials)/i.test(html)
    ) {
      throw new Error('Check free tutorial status');
    }
  }
  if (videoId === undefined) throw new Error('Missing player');
  const signature = createHash('sha256')
    .update([url, title, videoId].join('\n'))
    .digest('hex')
    .slice(0, 12);
  return { signature, videoId };
}

function youtubePool() {
  const names = [
    'verifiedPilatesYouTubeCatalog',
    'expandedPilatesVideoCatalog',
    'additionalPilatesVideoCatalog',
    'creatorPilatesVideoCatalog',
    'expandedPilatesVideoProvenance',
  ];
  return names.flatMap((name) =>
    JSON.parse(readFileSync(new URL('../src/data/' + name + '.json', import.meta.url), 'utf8')),
  );
}

const lastRequest = new Map();
async function readPublic(url, accept) {
  const host = new URL(url).hostname;
  // Inspired Academy requests a ten-second crawl delay.
  const delay = host === 'inspiredacademy.com.au' ? 10500 : 1300;
  const remaining = (lastRequest.get(host) ?? 0) + delay - Date.now();
  if (remaining > 0) await pause(remaining);
  lastRequest.set(host, Date.now());
  const response = await fetch(url, {
    redirect: 'manual',
    headers: { Accept: accept },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok || !response.headers.get('content-type')?.includes(accept)) {
    throw new Error('Unexpected ' + response.status + ' or response type from ' + host);
  }
  return response;
}

const channels = {
  'Online Pilates Classes': 'Online Pilates Classes by Lesley Logan',
  'Peak Physio': 'Peak Physio',
  Pilatesology: 'PILATESOLOGY',
};

export async function checkListing(row, pool, seen, get = readPublic) {
  const [id, provider, url, , , , , expected] = row;
  sourceHost(provider, url);
  const source = await get(url, 'text/html');
  const { signature, videoId } = inspectListing(provider, url, await source.text());
  if (signature !== expected)
    throw new Error('Listing changed. Review before updating the signature.');
  if (pool.some((old) => old.sourceUrl === url || (videoId && old.videoId === videoId))) {
    throw new Error('Duplicate in YouTube catalogue');
  }
  if (videoId && seen.has(videoId)) throw new Error('Repeated video');
  if (videoId) seen.add(videoId);
  if (Object.hasOwn(channels, provider)) {
    const page = 'https://www.youtube.com/watch?v=' + videoId;
    const metadata = await get(
      'https://www.youtube.com/oembed?url=' + encodeURIComponent(page) + '&format=json',
      'application/json',
    );
    const data = await metadata.json();
    if (data.author_name !== channels[provider]) throw new Error('Publisher changed');
  }
  return { id, provider, signature };
}

async function run() {
  const { values } = parseArgs({ options: { id: { type: 'string', multiple: true } } });
  const { reviewedTutorials } = await import('../src/features/publicVideos/tutorials.ts');
  if (values.id?.some((id) => !reviewedTutorials.some(([key]) => key === id)))
    throw new Error('Unknown review ID');
  const pool = youtubePool();
  const seen = new Set();
  for (const row of reviewedTutorials) {
    if (values.id && !values.id.includes(row[0])) continue;
    try {
      console.log(JSON.stringify(await checkListing(row, pool, seen)));
    } catch (error) {
      process.exitCode = 1;
      console.error(row[0], error.message);
      if (/Unexpected (403|429)/.test(error.message)) break;
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run();
