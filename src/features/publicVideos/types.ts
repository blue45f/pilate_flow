import type { ApparatusType } from '../../types/pilates';

export const PUBLIC_VIDEO_PROVIDERS = [
  'Pilates Anytime',
  'Balanced Body',
  'Online Pilates Classes',
  'Inspired Academy',
  'Physitrack',
  'Peak Physio',
  'Vero Beach Pilates',
  'Pilatesology',
] as const;

export const PUBLIC_VIDEO_ACCESS_LABELS = {
  free: '무료 시범',
  subscription: '전체 영상은 유료 구독',
  plan: '유료 구독 제공처',
  check: '요금 미표기',
} as const;

// A service selling subscriptions does not make every listing paid. Reserve
// "subscription" for pages that explicitly gate the full video behind a plan.
export const providerAccess = {
  'Pilates Anytime': 'plan',
  'Balanced Body': 'plan',
  'Online Pilates Classes': 'free',
  'Inspired Academy': 'check',
  Physitrack: 'check',
  'Peak Physio': 'check',
  'Vero Beach Pilates': 'subscription',
  Pilatesology: 'subscription',
} as const satisfies Record<
  (typeof PUBLIC_VIDEO_PROVIDERS)[number],
  keyof typeof PUBLIC_VIDEO_ACCESS_LABELS
>;

export const PUBLIC_VIDEO_KIND_LABELS = {
  exercise: '동작 시범',
  class: '수업',
  workshop: '해설·워크숍',
  equipment: '기구 관리',
} as const;

export interface PublicVideo {
  readonly id: string;
  readonly title: string;
  readonly provider: (typeof PUBLIC_VIDEO_PROVIDERS)[number];
  readonly access: keyof typeof PUBLIC_VIDEO_ACCESS_LABELS;
  readonly url: string;
  readonly kind: keyof typeof PUBLIC_VIDEO_KIND_LABELS;
  /** An empty list means the five catalogue apparatus types do not describe this source. */
  readonly apparatus: readonly ApparatusType[];
  readonly props: readonly string[];
  readonly exerciseIds: readonly string[];
  readonly instructor?: string;
  /** Date the public page was checked, not a playback or access entitlement. */
  readonly checkedOn: string;
}

export interface PublicVideoFilters {
  readonly query?: string;
  readonly kind?: PublicVideo['kind'];
  readonly apparatus?: ApparatusType;
  readonly provider?: PublicVideo['provider'];
  readonly access?: PublicVideo['access'];
}

// Pilates Anytime and Balanced Body rows are approved in review.tsv.
export type Page = readonly [
  url: string,
  title: string,
  kind: PublicVideo['kind'],
  apparatus: readonly ApparatusType[],
  props: readonly string[],
  instructor?: string,
];
