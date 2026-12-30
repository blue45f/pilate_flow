import type { ApparatusType } from '../../types/pilates';
import { matchesDiscoverySearch } from '../../utils/discoverySearch';
import { checkedOn, pages } from './pages';
import { reviewedTutorials, tutorialReviewDate } from './tutorials';
import {
  PUBLIC_VIDEO_KIND_LABELS,
  PUBLIC_VIDEO_ACCESS_LABELS,
  providerAccess,
  PUBLIC_VIDEO_PROVIDERS,
  type PublicVideo,
  type PublicVideoFilters,
} from './types';

export { PUBLIC_VIDEO_KIND_LABELS, PUBLIC_VIDEO_PROVIDERS, PUBLIC_VIDEO_ACCESS_LABELS };
export type PublicVideoPage = Omit<PublicVideo, 'exerciseIds'>;

// Keep the standalone index independent of the class editor and movement catalogue.
export const VIDEO_APPARATUS = {
  mat: '매트',
  reformer: '리포머',
  chair: '체어',
  cadillac: '캐딜락',
  barrel: '바렐',
} as const satisfies Record<ApparatusType, string>;

const servicePages: PublicVideoPage[] = pages.map(
  ([url, title, kind, apparatus, props, instructor]) => {
    const isAnytime = url.startsWith('https://www.pilatesanytime.com/');
    const id = isAnytime ? 'pa-' + url.split('/')[4] : 'bb-' + url.split('/').at(-1);
    const provider = isAnytime ? 'Pilates Anytime' : 'Balanced Body';
    return {
      id,
      title,
      provider,
      access: providerAccess[provider],
      url,
      kind,
      apparatus,
      props,
      ...(instructor ? { instructor } : {}),
      checkedOn,
    };
  },
);

const tutorials: PublicVideoPage[] = reviewedTutorials.map(
  ([id, provider, url, title, device, props, instructor]) => ({
    id,
    provider,
    url,
    title,
    kind: 'exercise',
    apparatus: [device],
    props,
    access: providerAccess[provider],
    checkedOn: tutorialReviewDate,
    ...(instructor ? { instructor } : {}),
  }),
);

export const PUBLIC_VIDEO_PAGES: readonly PublicVideoPage[] = [...tutorials, ...servicePages];

const providerNames = {
  'Pilates Anytime': '필라테스 애니타임',
  'Balanced Body': '밸런스드 바디',
  'Online Pilates Classes': '온라인 필라테스 클래스 레슬리 로건',
  'Inspired Academy': '인스파이어드 아카데미',
  Physitrack: '피지트랙',
  'Peak Physio': '피크 피지오',
  'Vero Beach Pilates': '베로 비치 필라테스',
  Pilatesology: '필라테솔로지',
} as const satisfies Record<PublicVideo['provider'], string>;

// Search tolerates local spelling differences and Hangul initials. Search hits are
// never used to create, broaden or rank the curated exercise bindings above.
const aliases: Readonly<Record<string, string>> = {
  '필라테스 링': '매직 서클 써클링',
  '보디 서스펜션': 'Bodhi',
  'MOTR 기구': '모터',
};
const searchFields = PUBLIC_VIDEO_PAGES.map((row) => [
  row.title,
  row.instructor,
  row.provider,
  providerNames[row.provider],
  PUBLIC_VIDEO_ACCESS_LABELS[row.access],
  PUBLIC_VIDEO_KIND_LABELS[row.kind],
  row.url.replace(/\/$/, '').split('/').at(-1)?.replace(/-/g, ' '),
  ...row.apparatus.flatMap((device) => [
    device,
    VIDEO_APPARATUS[device],
    device === 'barrel' ? '배럴' : device === 'chair' ? '운다 체어' : '',
  ]),
  ...row.props.flatMap((prop) => [prop, aliases[prop]]),
]);

export function filterPublicVideoPages({
  query,
  access,
  kind,
  provider,
  apparatus,
}: PublicVideoFilters = {}): readonly PublicVideoPage[] {
  if (!query?.trim() && !kind && !provider && !apparatus && !access) return PUBLIC_VIDEO_PAGES;
  return PUBLIC_VIDEO_PAGES.filter(
    (row, i) =>
      (!kind || row.kind === kind) &&
      (!access || row.access === access) &&
      (!provider || row.provider === provider) &&
      (!apparatus || row.apparatus.includes(apparatus)) &&
      (!query || matchesDiscoverySearch(searchFields[i], query)),
  );
}
