/**
 * Pilates Flow Atelier — Canonical 4-Tab IA Registry, Surface Router & Duplicate Action Deduplicator.
 * Unifies overlapping Topbar role buttons, mobile quick strips, sidebar sub-links, the legacy
 * "기록 · 도구 더보기" drawer, and duplicate settings cards into one calm source of truth.
 */

export type CanonicalSurfaceId = 'hub' | 'studio' | 'binder' | 'member';
export type StudioSubPanelId = 'composer' | 'atlas';
export type BinderSubTabId = 'upcoming' | 'saved' | 'history';

export type ConsolidatedSettingsSectionId =
  | 'studio-equipment'
  | 'account-sync'
  | 'voice-device'
  | 'data-recovery';

export type ConsolidationDisposition =
  | 'keep-canonical'
  | 'delete-duplicate'
  | 'demote-to-subtab'
  | 'defer-to-settings';

export type LandmarkRole = 'banner' | 'navigation' | 'main' | 'complementary' | 'dialog';

export interface PrimaryCtaContract {
  readonly ctaId: string;
  readonly label: string;
  readonly testId: string;
}

export interface SubViewSpec<TSubId extends string> {
  readonly id: TSubId;
  readonly label: string;
  readonly testId: string;
}

export interface PrimaryInstructorSurfaceSpec {
  readonly id: CanonicalSurfaceId;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly componentOwner:
    | 'AtelierStudioOsWorkspace'
    | 'SequenceStudioWorkbench'
    | 'ClassBinderView'
    | 'MemberBookingPreview';
  readonly landmarkRole: LandmarkRole;
  readonly ariaLabel: string;
  readonly navTestId: string;
  readonly panelTestId: string;
  readonly primaryCta: PrimaryCtaContract;
  readonly subViews: ReadonlyArray<SubViewSpec<StudioSubPanelId | BinderSubTabId>>;
}

export interface ConsolidatedSettingsSectionSpec {
  readonly id: ConsolidatedSettingsSectionId;
  readonly title: string;
  readonly summary: string;
  readonly canonicalOwner:
    | 'InventoryPanel'
    | 'CloudSyncPanel'
    | 'VoiceAndPwaSection'
    | 'DataRecoveryDisclosure';
  readonly testId: string;
  readonly defaultExpanded: boolean;
  readonly deferredCapabilities: ReadonlyArray<string>;
  readonly absorbedDuplicateSources: ReadonlyArray<string>;
}

export type SurfaceTriggerKey =
  | 'nav-hub'
  | 'nav-studio'
  | 'nav-binder'
  | 'nav-member'
  | 'nav-settings'
  | 'topbar-role-hub'
  | 'topbar-role-instructor'
  | 'topbar-role-member'
  | 'mobile-strip-hub'
  | 'mobile-strip-studio'
  | 'mobile-strip-binder'
  | 'mobile-strip-member'
  | 'sidebar-floor-hub'
  | 'sidebar-create-class'
  | 'sidebar-movement-library'
  | 'sidebar-class-schedule'
  | 'sidebar-saved-classes'
  | 'sidebar-session-history'
  | 'more-drawer-session-history'
  | 'more-drawer-upcoming-classes'
  | 'more-drawer-member-preview'
  | 'more-drawer-install-app'
  | 'settings-inventory'
  | 'settings-cloud-account'
  | 'settings-voice-cue'
  | 'settings-pwa-install'
  | 'settings-inline-json-backup'
  | 'settings-recovery-preview'
  | 'settings-wal-admin-drawer'
  | 'settings-page-duplicate-account-card'
  | 'settings-page-duplicate-voice-card'
  | 'settings-page-duplicate-install-card'
  | 'settings-page-duplicate-data-card'
  | 'settings-page-duplicate-wal-card';

export interface ActiveStudioNavigationState {
  readonly activeSurface: CanonicalSurfaceId;
  readonly studioPanel: StudioSubPanelId;
  readonly binderTab: BinderSubTabId;
  readonly isSettingsOpen: boolean;
  readonly activeSettingsSection: ConsolidatedSettingsSectionId | null;
  readonly isAdvancedRecoveryExpanded: boolean;
}

export interface CanonicalSurfaceResolution {
  readonly trigger: SurfaceTriggerKey;
  readonly disposition: ConsolidationDisposition;
  readonly targetSurface: CanonicalSurfaceId;
  readonly studioPanel: StudioSubPanelId;
  readonly binderTab: BinderSubTabId;
  readonly openSettingsDialog: boolean;
  readonly focusSettingsSection: ConsolidatedSettingsSectionId | null;
  readonly expandAdvancedRecoveryDisclosure: boolean;
  readonly canonicalTestId: string;
  readonly ariaCurrentValue: 'page' | undefined;
  readonly rationale: string;
}

export interface RawActionDescriptor {
  readonly id: string;
  readonly trigger: SurfaceTriggerKey;
  readonly label: string;
  readonly isPrimaryCta?: boolean;
  readonly testId?: string;
}

export interface DeduplicatedActionItem {
  readonly canonicalKey: string;
  readonly trigger: SurfaceTriggerKey;
  readonly label: string;
  readonly targetSurface: CanonicalSurfaceId;
  readonly focusSettingsSection: ConsolidatedSettingsSectionId | null;
  readonly isPrimaryCta: boolean;
  readonly testId: string;
  readonly mergedTriggers: ReadonlyArray<SurfaceTriggerKey>;
}

export const DEFAULT_STUDIO_NAVIGATION_STATE: ActiveStudioNavigationState = {
  activeSurface: 'hub',
  studioPanel: 'composer',
  binderTab: 'upcoming',
  isSettingsOpen: false,
  activeSettingsSection: null,
  isAdvancedRecoveryExpanded: false,
} as const;

export const PRIMARY_INSTRUCTOR_SURFACES: ReadonlyArray<PrimaryInstructorSurfaceSpec> = [
  {
    id: 'hub',
    label: '운영 허브',
    shortLabel: '허브',
    description: '오늘 플로어 1~4번 기구 송출 상태, 출석 체크인, 수업 직전 요약을 한 화면에서 확인합니다.',
    componentOwner: 'AtelierStudioOsWorkspace',
    landmarkRole: 'main',
    ariaLabel: '스튜디오 플로어 운영 허브',
    navTestId: 'canonical-nav-hub',
    panelTestId: 'surface-panel-hub',
    primaryCta: {
      ctaId: 'hub-floor-checkin',
      label: '오늘 플로어 체크인',
      testId: 'primary-cta-floor-checkin',
    },
    subViews: [],
  },
  {
    id: 'studio',
    label: '수업 설계',
    shortLabel: '설계',
    description: '50분 시퀀스 구성, 기구별 스프링 부하 도표, 3,008종 동작 도감 탐색을 수행합니다.',
    componentOwner: 'SequenceStudioWorkbench',
    landmarkRole: 'main',
    ariaLabel: '시퀀스 설계 작업실',
    navTestId: 'canonical-nav-studio',
    panelTestId: 'surface-panel-studio',
    primaryCta: {
      ctaId: 'studio-start-rehearsal',
      label: '실시간 진행 시작',
      testId: 'primary-cta-sequence-rehearsal',
    },
    subViews: [
      { id: 'composer', label: '시퀀스 빌더', testId: 'studio-panel-composer' },
      { id: 'atlas', label: '동작 도감', testId: 'studio-panel-atlas' },
    ],
  },
  {
    id: 'binder',
    label: '수업 바인더',
    shortLabel: '바인더',
    description: '수업 일정, 저장한 시퀀스 템플릿, 그룹 정렬 관찰 기록을 단일 바인더에서 관리합니다.',
    componentOwner: 'ClassBinderView',
    landmarkRole: 'main',
    ariaLabel: '일정 및 수업 기록 바인더',
    navTestId: 'canonical-nav-binder',
    panelTestId: 'surface-panel-binder',
    primaryCta: {
      ctaId: 'binder-open-selected',
      label: '선택 수업 바인더 열기',
      testId: 'primary-cta-open-binder',
    },
    subViews: [
      { id: 'upcoming', label: '수업 일정', testId: 'binder-tab-upcoming' },
      { id: 'saved', label: '저장한 수업', testId: 'binder-tab-saved' },
      { id: 'history', label: '진행 기록', testId: 'binder-tab-history' },
    ],
  },
  {
    id: 'member',
    label: '회원 예약',
    shortLabel: '예약',
    description: '회원 시점의 기구 슬롯 시간표, 잔여 수강권, 대기 자동 승격 흐름을 점검합니다.',
    componentOwner: 'MemberBookingPreview',
    landmarkRole: 'main',
    ariaLabel: '회원 예약 화면',
    navTestId: 'canonical-nav-member',
    panelTestId: 'surface-panel-member',
    primaryCta: {
      ctaId: 'member-confirm-booking',
      label: '예약 확정',
      testId: 'primary-cta-member-booking',
    },
    subViews: [],
  },
] as const;

export const CONSOLIDATED_SETTINGS_SECTIONS: ReadonlyArray<ConsolidatedSettingsSectionSpec> = [
  {
    id: 'studio-equipment',
    title: '스튜디오 기구 · 플로어 구성',
    summary: '리포머, 캐딜락, 체어, 바렐 보유 대수와 기본 스프링 구성을 관리합니다.',
    canonicalOwner: 'InventoryPanel',
    testId: 'settings-section-equipment',
    defaultExpanded: true,
    deferredCapabilities: ['기구별 보유 수량 조정', '1~4번 기구 슬롯 매핑'],
    absorbedDuplicateSources: ['App.tsx inline InventoryPanel'],
  },
  {
    id: 'account-sync',
    title: '계정 · 클라우드 동기화',
    summary: '강사 계정 연결 상태와 오프라인-클라우드 동기화 상태를 한곳에서 확인합니다.',
    canonicalOwner: 'CloudSyncPanel',
    testId: 'settings-section-account-sync',
    defaultExpanded: true,
    deferredCapabilities: ['계정 로그인 · 전환', '즉시 동기화 실행'],
    absorbedDuplicateSources: [
      'CloudSyncPanel account header',
      'PilatesSettingsPage Account summary card',
    ],
  },
  {
    id: 'voice-device',
    title: '음성 큐 · 홈 화면 앱 설치',
    summary: '리허설 음성 템포 안내와 기기 홈 화면 앱 설치(PWA)를 설정합니다.',
    canonicalOwner: 'VoiceAndPwaSection',
    testId: 'settings-section-voice-device',
    defaultExpanded: false,
    deferredCapabilities: ['음성 큐 테스트 재생', '홈 화면 앱 설치(PWA)'],
    absorbedDuplicateSources: [
      '기록 · 도구 더보기 앱 설치',
      'PilatesSettingsPage Voice summary card',
      'PilatesSettingsPage Install summary card',
    ],
  },
  {
    id: 'data-recovery',
    title: '데이터 백업 · 복구 및 WAL 스냅샷',
    summary: 'JSON 백업, 복구 미리보기(RecoveryPreview), Cloud Run PFWS WAL 스냅샷을 단일 아코디언에서 관리합니다.',
    canonicalOwner: 'DataRecoveryDisclosure',
    testId: 'settings-section-data-recovery',
    defaultExpanded: false,
    deferredCapabilities: [
      'JSON 백업 내보내기 · 가져오기',
      'RecoveryPreview 스냅샷 비교',
      'PFWS WAL 압축 스냅샷 관리',
    ],
    absorbedDuplicateSources: [
      'App.tsx inline JSON backup + RecoveryPreview',
      'CloudSyncPanel nested WAL admin drawer',
      'PilatesSettingsPage Data & WAL summary cards',
    ],
  },
] as const;

interface TriggerRule {
  readonly disposition: ConsolidationDisposition;
  readonly targetSurface?: CanonicalSurfaceId;
  readonly studioPanel?: StudioSubPanelId;
  readonly binderTab?: BinderSubTabId;
  readonly openSettingsDialog: boolean;
  readonly focusSettingsSection: ConsolidatedSettingsSectionId | null;
  readonly expandAdvancedRecoveryDisclosure: boolean;
  readonly canonicalTestId: string;
  readonly rationale: string;
}

const TRIGGER_RULES: Readonly<Record<SurfaceTriggerKey, TriggerRule>> = {
  'nav-hub': {
    disposition: 'keep-canonical',
    targetSurface: 'hub',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'canonical-nav-hub',
    rationale: '정본 운영 허브 주 탐색 탭',
  },
  'nav-studio': {
    disposition: 'keep-canonical',
    targetSurface: 'studio',
    studioPanel: 'composer',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'canonical-nav-studio',
    rationale: '정본 수업 설계 주 탐색 탭',
  },
  'nav-binder': {
    disposition: 'keep-canonical',
    targetSurface: 'binder',
    binderTab: 'upcoming',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'canonical-nav-binder',
    rationale: '정본 수업 바인더 주 탐색 탭',
  },
  'nav-member': {
    disposition: 'keep-canonical',
    targetSurface: 'member',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'canonical-nav-member',
    rationale: '정본 회원 예약 주 탐색 탭',
  },
  'nav-settings': {
    disposition: 'keep-canonical',
    openSettingsDialog: true,
    focusSettingsSection: 'studio-equipment',
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'canonical-open-settings',
    rationale: '정본 나의 스튜디오 설정 다이얼로그 진입점',
  },
  'topbar-role-hub': {
    disposition: 'delete-duplicate',
    targetSurface: 'hub',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'canonical-nav-hub',
    rationale: '상단 역할 전환기 허브 버튼을 정본 운영 허브 탭으로 통합',
  },
  'topbar-role-instructor': {
    disposition: 'delete-duplicate',
    targetSurface: 'studio',
    studioPanel: 'composer',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'canonical-nav-studio',
    rationale: '상단 역할 전환기 강사 작업실을 정본 수업 설계 탭으로 통합',
  },
  'topbar-role-member': {
    disposition: 'delete-duplicate',
    targetSurface: 'member',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'canonical-nav-member',
    rationale: '상단 역할 전환기 회원 예약을 정본 회원 예약 탭으로 통합',
  },
  'mobile-strip-hub': {
    disposition: 'delete-duplicate',
    targetSurface: 'hub',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'canonical-nav-hub',
    rationale: '모바일 퀵 스트립을 단일 반응형 내비게이션 DOM으로 통합',
  },
  'mobile-strip-studio': {
    disposition: 'delete-duplicate',
    targetSurface: 'studio',
    studioPanel: 'composer',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'canonical-nav-studio',
    rationale: '모바일 퀵 스트립 설계 항목을 정본 수업 설계 탭으로 통합',
  },
  'mobile-strip-binder': {
    disposition: 'delete-duplicate',
    targetSurface: 'binder',
    binderTab: 'upcoming',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'canonical-nav-binder',
    rationale: '모바일 퀵 스트립 바인더 항목을 정본 수업 바인더 탭으로 통합',
  },
  'mobile-strip-member': {
    disposition: 'delete-duplicate',
    targetSurface: 'member',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'canonical-nav-member',
    rationale: '모바일 퀵 스트립 예약 항목을 정본 회원 예약 탭으로 통합',
  },
  'sidebar-floor-hub': {
    disposition: 'delete-duplicate',
    targetSurface: 'hub',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'canonical-nav-hub',
    rationale: '사이드바 플로어 링크를 정본 운영 허브 탭으로 통합',
  },
  'sidebar-create-class': {
    disposition: 'demote-to-subtab',
    targetSurface: 'studio',
    studioPanel: 'composer',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'studio-panel-composer',
    rationale: '사이드바 수업 만들기를 수업 설계 시퀀스 빌더 패널로 강등',
  },
  'sidebar-movement-library': {
    disposition: 'demote-to-subtab',
    targetSurface: 'studio',
    studioPanel: 'atlas',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'studio-panel-atlas',
    rationale: '사이드바 동작 라이브러리를 수업 설계 내부 동작 도감 패널로 흡수',
  },
  'sidebar-class-schedule': {
    disposition: 'demote-to-subtab',
    targetSurface: 'binder',
    binderTab: 'upcoming',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'binder-tab-upcoming',
    rationale: '사이드바 수업 일정을 수업 바인더 내부 일정 탭으로 흡수',
  },
  'sidebar-saved-classes': {
    disposition: 'demote-to-subtab',
    targetSurface: 'binder',
    binderTab: 'saved',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'binder-tab-saved',
    rationale: '사이드바 저장한 수업을 수업 바인더 내부 보관 탭으로 흡수',
  },
  'sidebar-session-history': {
    disposition: 'demote-to-subtab',
    targetSurface: 'binder',
    binderTab: 'history',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'binder-tab-history',
    rationale: '사이드바 진행 기록을 수업 바인더 내부 기록 탭으로 흡수',
  },
  'more-drawer-session-history': {
    disposition: 'delete-duplicate',
    targetSurface: 'binder',
    binderTab: 'history',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'binder-tab-history',
    rationale: '더보기 드로어를 폐기하고 바인더 진행 기록 탭으로 직결',
  },
  'more-drawer-upcoming-classes': {
    disposition: 'delete-duplicate',
    targetSurface: 'binder',
    binderTab: 'upcoming',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'binder-tab-upcoming',
    rationale: '더보기 드로어 다가오는 수업을 바인더 일정 탭으로 직결',
  },
  'more-drawer-member-preview': {
    disposition: 'delete-duplicate',
    targetSurface: 'member',
    openSettingsDialog: false,
    focusSettingsSection: null,
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'canonical-nav-member',
    rationale: '더보기 드로어 회원 예약 보기를 정본 회원 예약 탭으로 통합',
  },
  'more-drawer-install-app': {
    disposition: 'defer-to-settings',
    openSettingsDialog: true,
    focusSettingsSection: 'voice-device',
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'settings-section-voice-device',
    rationale: '앱 설치 유도를 설정 모달 내 음성·앱 설치 섹션으로 지연 배치',
  },
  'settings-inventory': {
    disposition: 'keep-canonical',
    openSettingsDialog: true,
    focusSettingsSection: 'studio-equipment',
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'settings-section-equipment',
    rationale: '정본 스튜디오 기구 구성 섹션',
  },
  'settings-cloud-account': {
    disposition: 'keep-canonical',
    openSettingsDialog: true,
    focusSettingsSection: 'account-sync',
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'settings-section-account-sync',
    rationale: '정본 계정 · 클라우드 동기화 섹션',
  },
  'settings-voice-cue': {
    disposition: 'keep-canonical',
    openSettingsDialog: true,
    focusSettingsSection: 'voice-device',
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'settings-section-voice-device',
    rationale: '정본 음성 큐 · 앱 설치 섹션',
  },
  'settings-pwa-install': {
    disposition: 'defer-to-settings',
    openSettingsDialog: true,
    focusSettingsSection: 'voice-device',
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'pwa-install-trigger',
    rationale: '홈 화면 설치 버튼을 단일 설정 섹션으로 수렴',
  },
  'settings-inline-json-backup': {
    disposition: 'defer-to-settings',
    openSettingsDialog: true,
    focusSettingsSection: 'data-recovery',
    expandAdvancedRecoveryDisclosure: true,
    canonicalTestId: 'settings-section-data-recovery',
    rationale: '인라인 JSON 백업을 고급 데이터 복구 아코디언으로 지연 노출',
  },
  'settings-recovery-preview': {
    disposition: 'defer-to-settings',
    openSettingsDialog: true,
    focusSettingsSection: 'data-recovery',
    expandAdvancedRecoveryDisclosure: true,
    canonicalTestId: 'recovery-preview',
    rationale: '복구 미리보기를 고급 데이터 복구 아코디언으로 수렴',
  },
  'settings-wal-admin-drawer': {
    disposition: 'defer-to-settings',
    openSettingsDialog: true,
    focusSettingsSection: 'data-recovery',
    expandAdvancedRecoveryDisclosure: true,
    canonicalTestId: 'wal-admin-disclosure',
    rationale: 'WAL 스냅샷 관리를 고급 데이터 복구 아코디언 단일 슬롯으로 통합',
  },
  'settings-page-duplicate-account-card': {
    disposition: 'delete-duplicate',
    openSettingsDialog: true,
    focusSettingsSection: 'account-sync',
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'settings-section-account-sync',
    rationale: 'PilatesSettingsPage 중복 계정 요약 카드를 CloudSyncPanel 정본으로 통합',
  },
  'settings-page-duplicate-voice-card': {
    disposition: 'delete-duplicate',
    openSettingsDialog: true,
    focusSettingsSection: 'voice-device',
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'settings-section-voice-device',
    rationale: 'PilatesSettingsPage 중복 음성 요약 카드를 단일 음성 섹션으로 통합',
  },
  'settings-page-duplicate-install-card': {
    disposition: 'delete-duplicate',
    openSettingsDialog: true,
    focusSettingsSection: 'voice-device',
    expandAdvancedRecoveryDisclosure: false,
    canonicalTestId: 'settings-section-voice-device',
    rationale: 'PilatesSettingsPage 중복 설치 카드를 단일 설치 섹션으로 통합',
  },
  'settings-page-duplicate-data-card': {
    disposition: 'delete-duplicate',
    openSettingsDialog: true,
    focusSettingsSection: 'data-recovery',
    expandAdvancedRecoveryDisclosure: true,
    canonicalTestId: 'settings-section-data-recovery',
    rationale: 'PilatesSettingsPage 중복 데이터 카드를 데이터 복구 아코디언으로 통합',
  },
  'settings-page-duplicate-wal-card': {
    disposition: 'delete-duplicate',
    openSettingsDialog: true,
    focusSettingsSection: 'data-recovery',
    expandAdvancedRecoveryDisclosure: true,
    canonicalTestId: 'wal-admin-disclosure',
    rationale: '중복 WAL 카드를 제거하고 단일 WAL 스냅샷 아코디언으로 직결',
  },
};

export function resolveCanonicalSurfaceAction(
  trigger: SurfaceTriggerKey,
  currentState: ActiveStudioNavigationState = DEFAULT_STUDIO_NAVIGATION_STATE,
): CanonicalSurfaceResolution {
  const rule = TRIGGER_RULES[trigger];
  const targetSurface = rule.targetSurface ?? currentState.activeSurface;
  const studioPanel = rule.studioPanel ?? currentState.studioPanel;
  const binderTab = rule.binderTab ?? currentState.binderTab;
  const isCurrentPrimary =
    !rule.openSettingsDialog && targetSurface === currentState.activeSurface;

  return {
    trigger,
    disposition: rule.disposition,
    targetSurface,
    studioPanel,
    binderTab,
    openSettingsDialog: rule.openSettingsDialog,
    focusSettingsSection: rule.focusSettingsSection,
    expandAdvancedRecoveryDisclosure: rule.expandAdvancedRecoveryDisclosure,
    canonicalTestId: rule.canonicalTestId,
    ariaCurrentValue: isCurrentPrimary ? 'page' : undefined,
    rationale: rule.rationale,
  };
}

export function applyCanonicalNavigationTrigger(
  currentState: ActiveStudioNavigationState,
  trigger: SurfaceTriggerKey,
): ActiveStudioNavigationState {
  const resolved = resolveCanonicalSurfaceAction(trigger, currentState);
  return {
    activeSurface: resolved.targetSurface,
    studioPanel: resolved.studioPanel,
    binderTab: resolved.binderTab,
    isSettingsOpen: resolved.openSettingsDialog,
    activeSettingsSection: resolved.openSettingsDialog
      ? resolved.focusSettingsSection
      : null,
    isAdvancedRecoveryExpanded:
      resolved.openSettingsDialog && resolved.expandAdvancedRecoveryDisclosure,
  };
}

export function deduplicateSurfaceActions(
  actions: ReadonlyArray<RawActionDescriptor>,
  currentState: ActiveStudioNavigationState = DEFAULT_STUDIO_NAVIGATION_STATE,
): ReadonlyArray<DeduplicatedActionItem> {
  const byCanonicalKey = new Map<
    string,
    {
      trigger: SurfaceTriggerKey;
      label: string;
      targetSurface: CanonicalSurfaceId;
      focusSettingsSection: ConsolidatedSettingsSectionId | null;
      wantsPrimary: boolean;
      testId: string;
      mergedTriggers: SurfaceTriggerKey[];
    }
  >();

  for (const action of actions) {
    const res = resolveCanonicalSurfaceAction(action.trigger, currentState);
    const key = res.openSettingsDialog
      ? `settings:${res.focusSettingsSection ?? 'root'}:${res.expandAdvancedRecoveryDisclosure ? 'adv' : 'std'}`
      : `surface:${res.targetSurface}:${res.targetSurface === 'studio' ? res.studioPanel : res.targetSurface === 'binder' ? res.binderTab : 'main'}`;

    const existing = byCanonicalKey.get(key);
    if (!existing) {
      byCanonicalKey.set(key, {
        trigger: action.trigger,
        label: action.label.trim(),
        targetSurface: res.targetSurface,
        focusSettingsSection: res.focusSettingsSection,
        wantsPrimary: Boolean(action.isPrimaryCta),
        testId: action.testId ?? res.canonicalTestId,
        mergedTriggers: [action.trigger],
      });
    } else {
      existing.mergedTriggers.push(action.trigger);
      if (res.disposition === 'keep-canonical') {
        existing.trigger = action.trigger;
        existing.label = action.label.trim();
        existing.testId = action.testId ?? res.canonicalTestId;
      }
      if (action.isPrimaryCta) {
        existing.wantsPrimary = true;
      }
    }
  }

  let primaryAssigned = false;
  const output: DeduplicatedActionItem[] = [];
  for (const [canonicalKey, entry] of byCanonicalKey.entries()) {
    const grantPrimary = entry.wantsPrimary && !primaryAssigned;
    if (grantPrimary) {
      primaryAssigned = true;
    }
    output.push({
      canonicalKey,
      trigger: entry.trigger,
      label: entry.label,
      targetSurface: entry.targetSurface,
      focusSettingsSection: entry.focusSettingsSection,
      isPrimaryCta: grantPrimary,
      testId: entry.testId,
      mergedTriggers: entry.mergedTriggers,
    });
  }
  return output;
}
