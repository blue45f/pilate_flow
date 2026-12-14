import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { SequenceStudioWorkbench } from '../components/SequenceStudioWorkbench';
import { EditorialApparatusImage } from '../components/EditorialApparatusCard';
import { usePilatesStore } from '../store/usePilatesStore';
import { parseApparatusDynamicGlb } from '../utils/apparatusDynamicGlbLoader';
import {
  ATELIER_SPLIT_APPARATUS_GLB_URLS,
  hasLoadedApparatusInAsset,
  loadAtelierApparatusForView,
  setCachedAtelierApparatusSuiteGlb,
  type AtelierMotionViewApparatus,
} from '../utils/atelierSchematic3dOverlay';
import { App } from '../App';

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');

function readGlbJsonHeader(filePath: string): {
  readonly meshes?: ReadonlyArray<{ readonly primitives: ReadonlyArray<unknown> }>;
  readonly extras?: Record<string, unknown>;
} {
  const buf = fs.readFileSync(filePath);
  const jsonLength = buf.readUInt32LE(12);
  return JSON.parse(buf.subarray(20, 20 + jsonLength).toString('utf8')) as {
    readonly meshes?: ReadonlyArray<{ readonly primitives: ReadonlyArray<unknown> }>;
    readonly extras?: Record<string, unknown>;
  };
}

describe('Pilates Flow 4대 고도화 통합 검증 (오늘 홈 · 1줄 시퀀스 시트 · 1-Draw-Call 분할 GLB · 모바일 미디어)', () => {
  const initialStoreSnapshot = usePilatesStore.getState();

  beforeEach(() => {
    setCachedAtelierApparatusSuiteGlb(null);
    usePilatesStore.setState({
      activeSteps: [],
      activeTitle: '리포머 코어 밸런스',
      activeTargetMinutes: 50,
      activeApparatus: 'reformer',
    });
  });

  afterEach(() => {
    setCachedAtelierApparatusSuiteGlb(null);
    usePilatesStore.setState({
      activeSteps: initialStoreSnapshot.activeSteps,
      activeTitle: initialStoreSnapshot.activeTitle,
      activeTargetMinutes: initialStoreSnapshot.activeTargetMinutes,
      activeApparatus: initialStoreSnapshot.activeApparatus,
    });
  });

  it('제안 1: 오늘 홈 카드에서 1탭 50분 자동 생성·바로 시작·최근 수업 이어가기 및 설정 내 회원 예약 미리보기가 동작한다', () => {
    const onStartClass = vi.fn();
    const view = render(
      <SequenceStudioWorkbench
        onOpenYouTubePreview={vi.fn()}
        onStartClass={onStartClass}
        onOpenInventory={vi.fn()}
        onOpenClipper={vi.fn()}
        onOpenLogModal={vi.fn()}
      />,
    );

    const homeCard = screen.getByTestId('today-studio-home-card');
    expect(homeCard).toBeInTheDocument();

    // 1) 빈 보드에서 50분 자동 생성 클릭 -> 즉시 다수 동작이 구성됨
    fireEvent.click(screen.getByTestId('today-home-autogen-50m-btn'));
    expect(usePilatesStore.getState().activeSteps.length).toBeGreaterThanOrEqual(4);

    // 2) 준비된 상태에서 '바로 시작' 클릭 -> 수업 진행 콜백 실행
    fireEvent.click(screen.getByTestId('today-home-start-btn'));
    expect(onStartClass).toHaveBeenCalledTimes(1);

    // 3) 최근 수업 이어가기 버튼 존재 및 동작 확인
    const resumeBtn = screen.getByTestId('today-home-resume-recent-btn');
    expect(resumeBtn).toBeInTheDocument();
    fireEvent.click(resumeBtn);

    view.unmount();

    // 4) App 설정('나의 스튜디오') 내 '회원 예약 화면 미리보기' 단축 진입 확인
    const appView = render(<App />);
    const settingsBtn = screen.getByRole('button', { name: '데이터 백업과 사용 안내' });
    fireEvent.click(settingsBtn);
    const previewMemberBtn = screen.getByTestId('settings-preview-member-portal-btn');
    expect(previewMemberBtn).toHaveTextContent('회원 예약 화면 미리보기');
    fireEvent.click(previewMemberBtn);
    expect(screen.getByTestId('member-booking-view')).toBeInTheDocument();
    appView.unmount();
  });

  it('제안 2: 시퀀스 스텝 행의 ··· 버튼과 좌측 터치 스와이프로 바텀 시트를 열어 레이어·시간·잠금·복제·삭제를 수행한다', () => {
    const view = render(
      <SequenceStudioWorkbench
        onOpenYouTubePreview={vi.fn()}
        onStartClass={vi.fn()}
        onOpenInventory={vi.fn()}
        onOpenClipper={vi.fn()}
        onOpenLogModal={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('today-home-autogen-50m-btn'));
    const stepsBefore = usePilatesStore.getState().activeSteps;
    expect(stepsBefore.length).toBeGreaterThanOrEqual(2);
    const firstStep = stepsBefore[0]!;

    // 1) ··· 빠른 편집 버튼으로 바텀 시트 열기
    const moreBtn = screen.getByTestId(`step-quick-actions-btn-${firstStep.stepId}`);
    fireEvent.click(moreBtn);

    const sheet = screen.getByTestId('step-quick-action-sheet');
    expect(sheet).toBeInTheDocument();

    // 난이도 레이어 '심화' 변경
    fireEvent.click(within(sheet).getByTestId('step-sheet-layer-hard'));
    expect(usePilatesStore.getState().activeSteps[0]?.selectedLayer).toBe('hard');

    // +30초 시간 증가
    const prevDuration = usePilatesStore.getState().activeSteps[0]!.durationMin;
    fireEvent.click(within(sheet).getByTestId('step-sheet-plus-30s'));
    expect(usePilatesStore.getState().activeSteps[0]!.durationMin).toBeCloseTo(
      prevDuration + 0.5,
      2,
    );

    // 순서 잠금 토글 (잠금 -> 해제)
    fireEvent.click(within(sheet).getByTestId('step-sheet-lock-btn'));
    expect(usePilatesStore.getState().activeSteps[0]?.locked).toBe(true);
    fireEvent.click(within(sheet).getByTestId('step-sheet-lock-btn'));
    expect(usePilatesStore.getState().activeSteps[0]?.locked).toBe(false);

    // 동작 복제 (스텝 1개 증가 & 시트 닫힘)
    const countBeforeDup = usePilatesStore.getState().activeSteps.length;
    fireEvent.click(within(sheet).getByTestId('step-sheet-duplicate-btn'));
    expect(usePilatesStore.getState().activeSteps.length).toBe(countBeforeDup + 1);

    // 2) 좌측 터치 스와이프로 다시 바텀 시트 열고 삭제 실행
    const rows = screen.getAllByTestId('sequence-studio-row');
    fireEvent.touchStart(rows[0]!, {
      touches: [{ clientX: 280, clientY: 160 }],
    });
    fireEvent.touchEnd(rows[0]!, {
      changedTouches: [{ clientX: 180, clientY: 164 }],
    });
    const reopenedSheet = screen.getByTestId('step-quick-action-sheet');
    fireEvent.click(within(reopenedSheet).getByTestId('step-sheet-delete-btn'));
    expect(usePilatesStore.getState().activeSteps.length).toBe(countBeforeDup);

    view.unmount();
  });

  it('제안 3: 1-draw-call 패킹 통합 GLB와 기구별 6종 분할 GLB가 단일 프리미티브·nodeExtras·지연 로더 계약을 만족한다', async () => {
    const suitePath = path.join(REPO_ROOT, 'public/models/atelier/pilates_atelier_apparatus_suite.glb');
    const suiteHeader = readGlbJsonHeader(suitePath);
    expect(suiteHeader.meshes?.length).toBe(1);
    expect(suiteHeader.meshes?.[0]?.primitives.length).toBe(1);

    const suiteBuf = fs.readFileSync(suitePath);
    const suiteParsed = parseApparatusDynamicGlb(
      suiteBuf.buffer.slice(suiteBuf.byteOffset, suiteBuf.byteOffset + suiteBuf.byteLength),
    );
    expect(suiteParsed.nodeNames.length).toBe(12);
    expect(suiteParsed.nodes.get('reformer_springs')?.extras).toMatchObject({
      anchorX: -0.92,
      hookRestX: -0.48,
      coilCount: 5,
    });
    expect(suiteParsed.pivots.get('reformer_footbar')?.axis).toBe('+Y');
    expect(suiteParsed.pivots.get('cadillac_ptb')?.axis).toBe('+Y');
    expect(suiteParsed.pivots.get('chair_pedal')?.axis).toBe('-Y');

    const apparatuses: AtelierMotionViewApparatus[] = [
      'reformer',
      'cadillac',
      'chair',
      'barrel',
      'spine-corrector',
      'mat',
    ];
    for (const apparatus of apparatuses) {
      const splitRel = ATELIER_SPLIT_APPARATUS_GLB_URLS[apparatus].replace(/^\//, '');
      const splitAbs = path.join(REPO_ROOT, 'public', splitRel);
      expect(fs.existsSync(splitAbs)).toBe(true);
      const header = readGlbJsonHeader(splitAbs);
      expect(header.meshes?.length).toBe(1);
      expect(header.meshes?.[0]?.primitives.length).toBe(1);

      const raw = fs.readFileSync(splitAbs);
      const parsed = parseApparatusDynamicGlb(
        raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
      );
      expect(hasLoadedApparatusInAsset(parsed, apparatus)).toBe(true);
      expect(parsed.nodes.has('mannequin_porcelain')).toBe(true);
    }

    // 지연 로더가 요청 기구 URL만 먼저 요청하고 정상 파싱하는지 검증
    const requestedUrls: string[] = [];
    const mockFetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      requestedUrls.push(url);
      const diskPath = path.join(REPO_ROOT, 'public', url.replace(/^\//, ''));
      const fileBuf = fs.readFileSync(diskPath);
      const ab = fileBuf.buffer.slice(fileBuf.byteOffset, fileBuf.byteOffset + fileBuf.byteLength);
      return {
        ok: true,
        arrayBuffer: async () => ab,
      } as Response;
    }) as typeof fetch;

    const chairOnly = await loadAtelierApparatusForView('chair', mockFetch);
    expect(requestedUrls).toEqual(['/models/atelier/apparatus/chair.glb']);
    expect(hasLoadedApparatusInAsset(chairOnly, 'chair')).toBe(true);
    expect(hasLoadedApparatusInAsset(chairOnly, 'reformer')).toBe(false);
  });

  it('제안 4: 세로 4:5 모바일 기구 카드 5종과 4초 무음 호흡 루프가 용량 예산 안에 존재하며 <picture> 모바일 소스를 제공한다', () => {
    const expectedCards = [
      'reformer-portrait.webp',
      'cadillac-portrait.webp',
      'chair-portrait.webp',
      'barrel-portrait.webp',
      'mat-portrait.webp',
    ];
    for (const fileName of expectedCards) {
      const cardPath = path.join(REPO_ROOT, 'public/images/atelier-mobile-cards', fileName);
      expect(fs.existsSync(cardPath)).toBe(true);
      const bytes = fs.statSync(cardPath).size;
      expect(bytes).toBeGreaterThan(2_000);
      expect(bytes).toBeLessThan(75_000);
    }

    const loopPath = path.join(
      REPO_ROOT,
      'public/media/atelier-ambient/reformer-breath-loop.webm',
    );
    expect(fs.existsSync(loopPath)).toBe(true);
    const loopBytes = fs.statSync(loopPath).size;
    expect(loopBytes).toBeGreaterThan(5_000);
    expect(loopBytes).toBeLessThan(260_000);

    const { container } = render(<EditorialApparatusImage apparatus="reformer" />);
    const source = container.querySelector('picture source[media="(max-width: 640px)"]');
    expect(source).not.toBeNull();
    expect(source?.getAttribute('srcset')).toBe(
      '/images/atelier-mobile-cards/reformer-portrait.webp',
    );
  });
});
