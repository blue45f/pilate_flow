import { describe, expect, it } from 'vitest';
import {
  sourceHost,
  inspectListing,
  checkListing,
} from '../../../scripts/check-tutorial-sources.mjs';
import { reviewedTutorials } from './tutorials';

const provider = 'Online Pilates Classes';
const url =
  'https://onlinepilatesclasses.com/pilates-exercises/wunda-chair-exercises/wunda-chair-pull-up/';
const videoId = 'abcdefghijk';
const page = [
  '<meta property="og:title" content="Exercise example">',
  '<meta property="og:video" content="https://www.youtube.com/embed/defghijklmn">',
  '<link rel="canonical" href="' + url + '">',
  '<p>Free tutorials</p>',
  '<iframe data-lazy-src="https://www.youtube.com/embed/' + videoId + '?feature=oembed"></iframe>',
].join('');
const { signature } = inspectListing(provider, url, page);
const sample = ['sample', provider, url, '체어 풀업', 'chair', [], 'Example', signature];

describe('추가 시범의 공개 안내와 제공처 검사', () => {
  it('검토한 주소, 식별자, 한글 제목, 변경 확인값을 한 번씩만 기록한다', () => {
    expect(reviewedTutorials).toHaveLength(54);
    expect(new Set(reviewedTutorials.map((row) => row[7])).size).toBe(54);
    for (const [key, credit, href, title, device, , , hash] of reviewedTutorials) {
      expect(sourceHost(credit, href)).toBe(new URL(href).hostname);
      expect(key).toMatch(/^[a-z0-9-]+$/);
      expect(title).toMatch(/[가-힣]/);
      expect(title).not.toMatch(/무료|구독|재생 보장|진단|치료|처방|점수|[<>]/);
      expect(device).toMatch(/^(mat|reformer|cadillac|chair|barrel)$/);
      expect(hash).toMatch(/^[a-f0-9]{12}$/);
    }
    for (const invalid of [
      url + '?src=video',
      url.replace('.com/', '.com.example/'),
      url.replace('https:', 'http:'),
      url.replace('pilates-exercises', 'checkout'),
      'https://www.youtube.com/embed/' + videoId,
    ]) {
      expect(() => sourceHost(provider, invalid)).toThrow('Unreviewed');
    }
    expect(() => sourceHost('Pilatesology', url)).toThrow('Unreviewed');
  });

  it('공통 미리보기 대신 본문 시범을 대조하고 주소나 시청 조건이 달라지면 멈춘다', () => {
    expect(inspectListing(provider, url, page).videoId).toBe(videoId);
    expect(() => inspectListing(provider, url, page.replace(url, url + 'other/'))).toThrow(
      'Canonical',
    );
    expect(() => inspectListing(provider, url, page.replace('<iframe', '<div'))).toThrow(
      'Missing player',
    );
    expect(() => inspectListing(provider, url, page.replace('Free tutorials', 'Join now'))).toThrow(
      'Check free',
    );
    const [, credit, link] = reviewedTutorials.find(([id]) => id === 'vero-half-roll-back');
    const listing =
      '<title>Example</title><link rel="canonical" href="' +
      link.replace('/pilates-for-women/', '/') +
      '">Free trial. Already paid?';
    expect(() => inspectListing(credit, link, listing)).not.toThrow();
    expect(() =>
      inspectListing(credit, link, listing.replace('2-half-roll-down', '3-roll-up')),
    ).toThrow('Canonical');
    expect(() => inspectListing(credit, link, listing.replace('Already paid?', ''))).toThrow(
      'Check access',
    );
  });

  it('안내 주소와 oEmbed만 열고 영상 중복, 출처 변경, 다른 동작으로 교체를 감지한다', async () => {
    const requests = [];
    const read = (html, author) => async (link, type) => {
      requests.push([link, type]);
      return { text: async () => html, json: async () => ({ author_name: author }) };
    };
    const supplied = read(page, 'Online Pilates Classes by Lesley Logan');
    const seen = new Set();
    await expect(checkListing(sample, [], seen, supplied)).resolves.toEqual({
      id: 'sample',
      provider,
      signature,
    });
    expect(requests).toEqual([
      [url, 'text/html'],
      [
        'https://www.youtube.com/oembed?url=' +
          encodeURIComponent('https://www.youtube.com/watch?v=' + videoId) +
          '&format=json',
        'application/json',
      ],
    ]);
    await expect(checkListing(sample, [], seen, supplied)).rejects.toThrow('Repeated video');
    await expect(checkListing(sample, [{ videoId }], new Set(), supplied)).rejects.toThrow(
      'Duplicate',
    );
    await expect(checkListing(sample, [{ sourceUrl: url }], new Set(), supplied)).rejects.toThrow(
      'Duplicate',
    );
    await expect(checkListing(sample, [], new Set(), read(page, 'Other'))).rejects.toThrow(
      'Publisher',
    );
    await expect(
      checkListing(sample, [], new Set(), read(page.replace('Exercise example', 'Other'))),
    ).rejects.toThrow('Listing changed');
    await expect(
      checkListing(sample, [], new Set(), read(page.replace(videoId, 'other123456'))),
    ).rejects.toThrow('Listing changed');
  });
});
