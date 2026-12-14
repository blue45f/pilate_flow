#!/usr/bin/env node
/**
 * Live Production Playwright Smoke Verifier (Desktop 1440x900 & Mobile 390x844).
 *
 * Opens the deployed HTTPS origin directly in isolated headless Chromium contexts
 * (one OS process per viewport) and verifies:
 *  1. Root HTML HTTP 200, live entry JS hash match against local dist/index.html,
 *     dynamic route chunk HTTP 200 responses, Service Worker registration, and 0px overflow.
 *  2. Member cumulative core-balance complement recommendation & 1-tap schedule filter
 *     with zero pass ledger mutation.
 *  3. ClassBinderView saved-card & StudioCommandPalette (Cmd/Ctrl+K) 1-tap 5-minute mat
 *     home-care closing brief copy.
 *  4. InstructorScheduleView daily scheduled class card 1-tap 5-minute mat home-care copy
 *     with zero studio store mutation.
 *  5. LiveStageView finish summary planned-fallback -> executed-steps transition and
 *     1-tap 5-minute mat home-care copy with zero clinical terms and zero runtime errors.
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PROHIBITED_MEDICAL_REGEX } from './release-preflight-check.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const REPO_ROOT = path.resolve(__dirname, '..');
export const DEFAULT_LIVE_ORIGIN = 'https://pilates-flow-atelier.web.app';
export const STUDIO_STORAGE_SUBSTRING = 'pilates-flow-atelier-storage';

export const VIEWPORT_PRESETS = {
  desktop: { key: 'desktop', name: 'desktop-1440x900', width: 1440, height: 900 },
  mobile: { key: 'mobile', name: 'mobile-390x844', width: 390, height: 844 },
};

const CLINICAL_TERM_DETECTOR = new RegExp(PROHIBITED_MEDICAL_REGEX.source);

export function containsProhibitedClinicalTerm(text) {
  return CLINICAL_TERM_DETECTOR.test(String(text ?? ''));
}

export function extractEntryScriptPathFromIndexHtml(indexHtml) {
  if (typeof indexHtml !== 'string' || indexHtml.length === 0) return null;
  const match = indexHtml.match(
    /<script\b[^>]*\btype=["']module["'][^>]*\bsrc=["']([^"']*assets\/index-[^"'?#]+\.js)["'][^>]*>/i,
  );
  if (!match?.[1]) {
    const reverseMatch = indexHtml.match(
      /<script\b[^>]*\bsrc=["']([^"']*assets\/index-[^"'?#]+\.js)["'][^>]*\btype=["']module["'][^>]*>/i,
    );
    if (!reverseMatch?.[1]) return null;
    return normalizeAssetPathname(reverseMatch[1]);
  }
  return normalizeAssetPathname(match[1]);
}

function normalizeAssetPathname(rawSrc) {
  const trimmed = String(rawSrc).trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return new URL(trimmed).pathname;
  }
  if (trimmed.startsWith('./')) {
    return `/${trimmed.slice(2)}`;
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export function resolveExpectedEntryScriptPath({
  repoRoot = REPO_ROOT,
  skipDistCheck = false,
  explicitExpectedEntryJs = null,
  readIndexHtml = null,
} = {}) {
  if (explicitExpectedEntryJs) {
    return normalizeAssetPathname(explicitExpectedEntryJs);
  }
  if (skipDistCheck) {
    return null;
  }
  if (typeof readIndexHtml === 'function') {
    const html = readIndexHtml();
    return html ? extractEntryScriptPathFromIndexHtml(html) : null;
  }
  const distIndexPath = path.join(repoRoot, 'dist', 'index.html');
  if (!fs.existsSync(distIndexPath)) {
    return null;
  }
  const html = fs.readFileSync(distIndexPath, 'utf8');
  return extractEntryScriptPathFromIndexHtml(html);
}

function requireOptionValue(argv, index, flag) {
  const val = argv[index + 1];
  if (val === undefined || val.startsWith('--')) {
    throw new Error(`옵션 값이 누락되었습니다: ${flag}`);
  }
  return val;
}

export function parseLiveSmokeArgs(argv = []) {
  const options = {
    origin: DEFAULT_LIVE_ORIGIN,
    viewport: 'all',
    workerViewport: null,
    skipDistCheck: false,
    expectedEntryJs: null,
    timeoutMs: 30000,
    outputPath: null,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--url' || arg === '--origin') {
      const rawUrl = requireOptionValue(argv, i, arg);
      let parsed;
      try {
        parsed = new URL(rawUrl);
      } catch {
        throw new Error(`유효하지 않은 URL입니다: ${rawUrl}`);
      }
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new Error(`지원하지 않는 URL 프로토콜입니다: ${parsed.protocol}`);
      }
      options.origin = parsed.origin;
      i += 1;
    } else if (arg === '--viewport') {
      const vp = requireOptionValue(argv, i, '--viewport').toLowerCase();
      if (!['all', 'desktop', 'mobile'].includes(vp)) {
        throw new Error(`지원하지 않는 뷰포트 옵션입니다: ${vp} (all | desktop | mobile)`);
      }
      options.viewport = vp;
      i += 1;
    } else if (arg === 'all' || arg === 'desktop' || arg === 'mobile') {
      options.viewport = arg;
    } else if (arg === '--worker-viewport') {
      const wvp = requireOptionValue(argv, i, '--worker-viewport').toLowerCase();
      if (!['desktop', 'mobile'].includes(wvp)) {
        throw new Error(`지원하지 않는 워커 뷰포트입니다: ${wvp}`);
      }
      options.workerViewport = wvp;
      i += 1;
    } else if (arg === '--skip-dist-check') {
      options.skipDistCheck = true;
    } else if (arg === '--expected-entry-js') {
      options.expectedEntryJs = normalizeAssetPathname(
        requireOptionValue(argv, i, '--expected-entry-js'),
      );
      i += 1;
    } else if (arg === '--timeout-ms') {
      const rawTimeout = Number(requireOptionValue(argv, i, '--timeout-ms'));
      if (!Number.isInteger(rawTimeout) || rawTimeout < 3000) {
        throw new Error(`--timeout-ms는 3000 이상의 정수여야 합니다: ${argv[i + 1]}`);
      }
      options.timeoutMs = rawTimeout;
      i += 1;
    } else if (arg === '--output') {
      options.outputPath = path.resolve(requireOptionValue(argv, i, '--output'));
      i += 1;
    } else {
      throw new Error(`지원하지 않는 옵션입니다: ${arg}`);
    }
  }

  return options;
}

function collectCandidatePackageJsonAnchors() {
  const anchors = [path.join(REPO_ROOT, 'package.json')];
  let cursor = os.homedir();
  for (let depth = 0; depth < 6 && cursor; depth += 1) {
    const candidate = path.join(cursor, 'package.json');
    if (fs.existsSync(candidate) && !anchors.includes(candidate)) {
      anchors.push(candidate);
    }
    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    cursor = parent;
  }
  return anchors;
}

async function resolvePlaywrightChromium() {
  if (process.env.PLAYWRIGHT_MODULE_PATH) {
    const mod = await import(pathToFileURL(path.resolve(process.env.PLAYWRIGHT_MODULE_PATH)).href);
    if (mod?.chromium) return mod.chromium;
  }
  for (const anchor of collectCandidatePackageJsonAnchors()) {
    try {
      const req = createRequire(anchor);
      const pw = req('playwright');
      if (pw?.chromium) return pw.chromium;
    } catch {
      // Try @playwright/test next
    }
    try {
      const req = createRequire(anchor);
      const pwTest = req('@playwright/test');
      if (pwTest?.chromium) return pwTest.chromium;
    } catch {
      // Continue searching parent anchors
    }
  }
  throw new Error(
    'Playwright 모듈을 찾을 수 없습니다. PLAYWRIGHT_MODULE_PATH를 지정하거나 playwright를 설치해 주세요.',
  );
}

async function launchHeadlessChromium(chromium) {
  if (process.env.PLAYWRIGHT_SINGLE_PROCESS !== '1') {
    try {
      return await chromium.launch({ headless: true, timeout: 6000 });
    } catch {
      // Fallback for Mach-port restricted sandbox shells
    }
  }
  return chromium.launch({
    headless: true,
    args: ['--single-process', '--no-zygote', '--disable-gpu'],
  });
}

async function measureOverflow(page) {
  return page.evaluate(() => {
    const sw = document.documentElement.scrollWidth;
    const iw = window.innerWidth;
    return { scrollWidth: sw, innerWidth: iw, overflowPx: Math.max(0, sw - iw) };
  });
}

async function readStudioStoreRaw(page) {
  return page.evaluate((sub) => {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.includes(sub)) {
        return window.localStorage.getItem(key);
      }
    }
    return null;
  }, STUDIO_STORAGE_SUBSTRING);
}

async function runSingleViewportWorker(options, viewportKey) {
  const vp = VIEWPORT_PRESETS[viewportKey];
  if (!vp) {
    throw new Error(`알 수 없는 뷰포트 키입니다: ${viewportKey}`);
  }

  const expectedEntryJs = resolveExpectedEntryScriptPath({
    repoRoot: REPO_ROOT,
    skipDistCheck: options.skipDistCheck,
    explicitExpectedEntryJs: options.expectedEntryJs,
  });

  const chromium = await resolvePlaywrightChromium();
  const browser = await launchHeadlessChromium(chromium);

  const pageErrors = [];
  const consoleErrors = [];
  const failedOriginRequests = [];
  const loadedJsChunks = new Set();
  let rootDocStatus = null;
  let rootLastModified = null;

  try {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      reducedMotion: 'reduce',
      locale: 'ko-KR',
      ignoreHTTPSErrors: false,
    });

    try {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], {
        origin: options.origin,
      });
    } catch {
      // Clipboard spy below handles deterministic verification in headless shells
    }

    await context.addInitScript(() => {
      window.__copiedTexts = [];
      const recordCopy = async (text) => {
        window.__copiedTexts.push(String(text));
      };
      try {
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: {
            writeText: recordCopy,
            readText: async () => window.__copiedTexts.at(-1) ?? '',
          },
        });
      } catch {
        if (navigator.clipboard) {
          navigator.clipboard.writeText = recordCopy;
        }
      }
    });

    const page = await context.newPage();

    page.on('pageerror', (err) => {
      pageErrors.push(String(err?.message ?? err));
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (!text.includes('favicon')) {
          consoleErrors.push(text);
        }
      }
    });
    page.on('response', (res) => {
      try {
        const u = new URL(res.url());
        if (u.origin === options.origin) {
          if ((u.pathname === '/' || u.pathname === '/index.html') && rootDocStatus === null) {
            rootDocStatus = res.status();
            rootLastModified = res.headers()['last-modified'] ?? null;
          }
          if (u.pathname.startsWith('/assets/') && u.pathname.endsWith('.js')) {
            loadedJsChunks.add(`${u.pathname} (${res.status()})`);
          }
          if (res.status() >= 400 && !u.pathname.includes('favicon')) {
            failedOriginRequests.push(`${res.status()} ${u.pathname}`);
          }
        }
      } catch {
        // Ignore non-HTTP URLs
      }
    });

    const startedAt = Date.now();
    const navTimeout = options.timeoutMs;

    // 1. Live Root Boot & Bundle Verification
    await page.goto(`${options.origin}/`, { waitUntil: 'networkidle', timeout: navTimeout });
    const entryScriptSrc = await page.evaluate(() => {
      const el = document.querySelector('script[type="module"][src*="assets/index-"]');
      return el ? new URL(el.src, window.location.href).pathname : null;
    });
    if (!entryScriptSrc || !/^\/assets\/index-[^/]+\.js$/.test(entryScriptSrc)) {
      throw new Error(`[${vp.name}] 유효한 라이브 엔트리 스크립트를 찾지 못했습니다: ${entryScriptSrc}`);
    }
    if (expectedEntryJs && entryScriptSrc !== expectedEntryJs) {
      throw new Error(
        `[${vp.name}] 라이브 엔트리 번들(${entryScriptSrc})이 로컬 빌드(${expectedEntryJs})와 일치하지 않습니다.`,
      );
    }
    const rootOverflow = await measureOverflow(page);
    if (rootOverflow.overflowPx > 1) {
      throw new Error(`[${vp.name}] 기본 워크벤치 가로 오버플로 감지: ${JSON.stringify(rootOverflow)}`);
    }

    const swReady = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const regs = await navigator.serviceWorker.getRegistrations();
      return regs.length > 0;
    });

    // 2. Member Core-Balance Complement Booking Filter
    await page.goto(`${options.origin}/?role=member&section=wallet`, {
      waitUntil: 'domcontentloaded',
      timeout: navTimeout,
    });
    await page.evaluate(() => {
      const todayIso = new Date().toLocaleDateString('sv-SE');
      const expDate = new Date(Date.now() + 55 * 86400_000).toLocaleDateString('sv-SE');
      window.localStorage.removeItem('pf_member_companion_v1');
      window.localStorage.setItem(
        'pf_member_booking_portal_v1',
        JSON.stringify({
          pass: {
            passId: 'pass-group-20',
            passTitle: '6:1 기구 필라테스 20회권',
            participantAlias: '라이브점검-01 (별칭)',
            remainingCount: 6,
            pendingReservedCount: 1,
            totalCount: 20,
            expiresAtIso: expDate,
          },
          slotDecisions: {
            'prior-anterior-booked-slot': {
              state: 'BOOKED',
              spotId: 'R2',
              slotTitle: '오전 속코어 플랭크 집중',
              slotDate: todayIso,
              slotTime: '08:00',
              chainBalanceSnapshot: { anteriorPct: 76, posteriorPct: 24 },
              updatedAt: new Date().toISOString(),
            },
          },
        }),
      );
    });
    await page.goto(`${options.origin}/?role=member&section=wallet`, {
      waitUntil: 'domcontentloaded',
      timeout: navTimeout,
    });

    const walletCard = page.getByTestId('member-wallet-cumulative-core-balance');
    await walletCard.waitFor({ state: 'visible', timeout: 15000 });
    const walletChainFocus = await walletCard.getAttribute('data-chain-focus');
    if (walletChainFocus !== 'anterior') {
      throw new Error(`[${vp.name}] 회원 누적 포커스 불일치: expected 'anterior', got '${walletChainFocus}'`);
    }

    const memberLedgerBefore = await page.evaluate(() =>
      window.localStorage.getItem('pf_member_booking_portal_v1'),
    );

    const walletComplementBtn = page.getByTestId('member-wallet-open-complement-schedule-btn');
    await walletComplementBtn.waitFor({ state: 'visible', timeout: 15000 });
    const walletBtnBox = await walletComplementBtn.boundingBox();
    if ((walletBtnBox?.height ?? 0) < 44) {
      throw new Error(`[${vp.name}] 회원 보완 일정 CTA 높이 미달: ${walletBtnBox?.height}px`);
    }
    await walletComplementBtn.click();

    const filterSummary = page.locator('.pf-member-filters-disclosure > summary');
    await filterSummary.waitFor({ state: 'visible', timeout: 15000 });
    const filterSummaryText = ((await filterSummary.textContent()) ?? '').trim();
    if (!filterSummaryText.includes('내 밸런스 보완 추천')) {
      throw new Error(`[${vp.name}] 활성 보완 추천 필터 요약 누락: ${filterSummaryText}`);
    }

    const fitBadges = page.locator('[data-testid^="member-slot-complement-fit-badge-"]');
    await fitBadges.first().waitFor({ state: 'visible', timeout: 15000 });
    const fitBadgeCount = await fitBadges.count();
    const fitBadgeText = ((await fitBadges.first().textContent()) ?? '').trim();
    const fitTargetComplement = await fitBadges.first().getAttribute('data-target-complement');
    if (fitTargetComplement !== 'posterior' || containsProhibitedClinicalTerm(fitBadgeText)) {
      throw new Error(`[${vp.name}] 회원 보완 배지 검증 실패: ${fitTargetComplement} / ${fitBadgeText}`);
    }

    await filterSummary.click();
    const complementChip = page.getByTestId('member-focus-chip-balance-complement');
    await complementChip.waitFor({ state: 'visible', timeout: 10000 });
    if ((await complementChip.getAttribute('aria-pressed')) !== 'true') {
      throw new Error(`[${vp.name}] 내 밸런스 보완 추천 필터 칩 aria-pressed 불일치`);
    }
    const memberOverflow = await measureOverflow(page);
    if (memberOverflow.overflowPx > 1) {
      throw new Error(`[${vp.name}] 회원 예약 화면 가로 오버플로 감지: ${JSON.stringify(memberOverflow)}`);
    }
    const memberLedgerAfter = await page.evaluate(() =>
      window.localStorage.getItem('pf_member_booking_portal_v1'),
    );
    if (memberLedgerAfter !== memberLedgerBefore) {
      throw new Error(`[${vp.name}] 보완 필터 탐색 중 수강권 원장 변조 감지`);
    }

    // 3. ClassBinderView + StudioCommandPalette 1-Tap Copy
    await page.goto(`${options.origin}/?tab=binder`, {
      waitUntil: 'domcontentloaded',
      timeout: navTimeout,
    });
    const savedCopyBtn = page.locator('[data-testid^="binder-saved-copy-homecare-btn-"]').first();
    await savedCopyBtn.waitFor({ state: 'visible', timeout: 15000 });
    const savedCopyBox = await savedCopyBtn.boundingBox();
    if ((savedCopyBox?.height ?? 0) < 44) {
      throw new Error(`[${vp.name}] 보관함 복습 복사 버튼 높이 미달: ${savedCopyBox?.height}px`);
    }
    await savedCopyBtn.click();
    await page.waitForFunction(
      () =>
        Array.isArray(window.__copiedTexts) &&
        window.__copiedTexts.length >= 1 &&
        window.__copiedTexts.at(-1).includes('[수업 후 5분 매트 코어 밸런스 복습 안내]'),
      null,
      { timeout: 5000 },
    );
    const binderCopiedText = await page.evaluate(() => window.__copiedTexts.at(-1) ?? '');
    if (containsProhibitedClinicalTerm(binderCopiedText)) {
      throw new Error(`[${vp.name}] 보관함 복습 안내문 내 금지 임상 용어 감지`);
    }

    await page.keyboard.press('Control+k');
    const cmdkInput = page.getByTestId('studio-command-palette-input');
    await cmdkInput.waitFor({ state: 'visible', timeout: 10000 });
    await cmdkInput.fill('5분 매트');
    const cmdkCopyBtn = page.locator('[data-testid^="cmdk-seq-copy-homecare-"]').first();
    await cmdkCopyBtn.waitFor({ state: 'visible', timeout: 10000 });
    const prevCopiesBeforeCmdk = await page.evaluate(() => window.__copiedTexts.length);
    await cmdkCopyBtn.click();
    await page.waitForFunction(
      (prev) => window.__copiedTexts.length > prev,
      prevCopiesBeforeCmdk,
      { timeout: 5000 },
    );
    const cmdkCopiedText = await page.evaluate(() => window.__copiedTexts.at(-1) ?? '');
    if (
      !cmdkCopiedText.includes('[수업 후 5분 매트 코어 밸런스 복습 안내]') ||
      containsProhibitedClinicalTerm(cmdkCopiedText)
    ) {
      throw new Error(`[${vp.name}] 커맨드 팔레트 복습 안내문 검증 실패`);
    }
    await page.keyboard.press('Escape');
    await cmdkInput.waitFor({ state: 'hidden', timeout: 5000 });

    // 4. InstructorScheduleView Daily Scheduled Class Cards 1-Tap Copy
    await page.evaluate((sub) => {
      const todayIso = new Date().toLocaleDateString('sv-SE');
      let targetKey = 'pilates-flow-atelier-storage-v3';
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && key.includes(sub)) {
          targetKey = key;
          break;
        }
      }
      const raw = window.localStorage.getItem(targetKey);
      const parsed = raw ? JSON.parse(raw) : { state: {}, version: 1 };
      const st = parsed.state ?? (parsed.state = {});
      const firstSavedId =
        Array.isArray(st.savedSequences) && st.savedSequences[0]?.id
          ? st.savedSequences[0].id
          : undefined;
      st.instructorSchedule = {
        locations: [
          {
            id: 'loc-live-smoke',
            alias: '송파 아틀리에 메인룸',
            equipmentIds: ['reformer', 'cadillac', 'chair', 'mat'],
            propIds: ['foam-roller'],
            notes: '',
          },
        ],
        classes: [
          {
            id: 'cls-live-linked',
            title: '오전 리포머 정규 그룹',
            participantAlias: '오전 A반',
            locationId: 'loc-live-smoke',
            startDate: todayIso,
            startTime: '10:00',
            endTime: '10:50',
            recurrence: 'once',
            weekdays: [],
            ...(firstSavedId ? { linkSavedSequenceId: firstSavedId } : {}),
            notes: '',
          },
          {
            id: 'cls-live-unlinked',
            title: '저녁 스완·둔근 후면 스트레치',
            participantAlias: '저녁 B반',
            locationId: 'loc-live-smoke',
            startDate: todayIso,
            startTime: '19:00',
            endTime: '19:50',
            recurrence: 'once',
            weekdays: [],
            notes: '',
          },
        ],
        exceptions: [],
      };
      window.localStorage.setItem(targetKey, JSON.stringify(parsed));
    }, STUDIO_STORAGE_SUBSTRING);

    await page.goto(`${options.origin}/?tab=schedule`, {
      waitUntil: 'domcontentloaded',
      timeout: navTimeout,
    });
    const schedulePills = page.locator('[data-testid^="schedule-homecare-summary-pill-"]');
    await schedulePills.first().waitFor({ state: 'visible', timeout: 15000 });
    const schedulePillCount = await schedulePills.count();
    if (schedulePillCount < 2) {
      throw new Error(`[${vp.name}] 강사 일정 복습 배지 수 부족: ${schedulePillCount}`);
    }

    const storeBeforeScheduleCopy = await readStudioStoreRaw(page);
    const scheduleCopyBtn = page.locator('[data-testid^="schedule-copy-homecare-btn-"]').first();
    const scheduleBtnBox = await scheduleCopyBtn.boundingBox();
    if ((scheduleBtnBox?.height ?? 0) < 44) {
      throw new Error(`[${vp.name}] 강사 일정 복사 버튼 높이 미달: ${scheduleBtnBox?.height}px`);
    }
    const prevCopiesBeforeSchedule = await page.evaluate(() => window.__copiedTexts.length);
    await scheduleCopyBtn.click();
    await page.waitForFunction(
      (prev) => window.__copiedTexts.length > prev,
      prevCopiesBeforeSchedule,
      { timeout: 5000 },
    );
    const scheduleCopiedText = await page.evaluate(() => window.__copiedTexts.at(-1) ?? '');
    if (
      !scheduleCopiedText.includes('오전 리포머 정규 그룹') ||
      containsProhibitedClinicalTerm(scheduleCopiedText)
    ) {
      throw new Error(`[${vp.name}] 강사 일정 복습 안내문 검증 실패`);
    }
    if ((await readStudioStoreRaw(page)) !== storeBeforeScheduleCopy) {
      throw new Error(`[${vp.name}] 강사 일정 1탭 복사 중 스토어 변조 감지`);
    }
    const scheduleOverflow = await measureOverflow(page);
    if (scheduleOverflow.overflowPx > 1) {
      throw new Error(`[${vp.name}] 강사 일정 가로 오버플로 감지: ${JSON.stringify(scheduleOverflow)}`);
    }

    // 5. LiveStageView Finish Summary Executed-Steps 1-Tap Copy
    await page.goto(`${options.origin}/?tab=binder`, {
      waitUntil: 'domcontentloaded',
      timeout: navTimeout,
    });
    const firstBinderCard = page.locator('article.flow-binder-card').first();
    await firstBinderCard.waitFor({ state: 'visible', timeout: 15000 });
    await firstBinderCard.getByRole('button', { name: /수업 시작/ }).click();

    const playToggle = page.getByTestId('live-thumb-play-toggle');
    await playToggle.waitFor({ state: 'visible', timeout: 15000 });

    const finishTrigger = page.getByRole('button', { name: /종료\s*\/\s*기록/ }).first();
    await finishTrigger.click();
    const finishCard = page.getByTestId('live-stage-finish-homecare-5min-mat');
    await finishCard.waitFor({ state: 'visible', timeout: 15000 });
    const initialBasis = await finishCard.getAttribute('data-basis');
    if (initialBasis !== 'planned-fallback') {
      throw new Error(`[${vp.name}] 초기 기준 배지 불일치: ${initialBasis}`);
    }

    await page.getByRole('button', { name: '계속 확인하기' }).click();
    await playToggle.click();
    await page.waitForTimeout(550);
    await playToggle.click();

    await finishTrigger.click();
    await finishCard.waitFor({ state: 'visible', timeout: 15000 });
    const executedBasis = await finishCard.getAttribute('data-basis');
    const executedCount = Number(await finishCard.getAttribute('data-executed-movement-count'));
    const basisPillText = (
      (await page.getByTestId('live-stage-finish-homecare-basis-pill').textContent()) ?? ''
    ).trim();
    if (executedBasis !== 'executed-steps' || executedCount !== 1) {
      throw new Error(
        `[${vp.name}] 실제 진행 스텝 기준 전환 실패: basis=${executedBasis}, count=${executedCount}`,
      );
    }

    const storeBeforeStageCopy = await readStudioStoreRaw(page);
    const stageCopyBtn = page.getByTestId('live-stage-finish-copy-homecare-btn');
    await stageCopyBtn.waitFor({ state: 'visible', timeout: 10000 });
    const stageCopyBox = await stageCopyBtn.boundingBox();
    if ((stageCopyBox?.height ?? 0) < 44) {
      throw new Error(`[${vp.name}] 종료 요약 복사 버튼 높이 미달: ${stageCopyBox?.height}px`);
    }
    const prevCopiesBeforeStage = await page.evaluate(() => window.__copiedTexts.length);
    await stageCopyBtn.click();
    await page.waitForFunction(
      (prev) => window.__copiedTexts.length > prev,
      prevCopiesBeforeStage,
      { timeout: 5000 },
    );
    const stageCopiedText = await page.evaluate(() => window.__copiedTexts.at(-1) ?? '');
    if (
      !stageCopiedText.includes('[수업 후 5분 매트 코어 밸런스 복습 안내]') ||
      containsProhibitedClinicalTerm(stageCopiedText)
    ) {
      throw new Error(`[${vp.name}] 종료 요약 복습 안내문 검증 실패`);
    }
    const stageStatusText = (
      (await page.getByTestId('live-stage-finish-homecare-copy-status').textContent()) ?? ''
    ).trim();
    if ((await readStudioStoreRaw(page)) !== storeBeforeStageCopy) {
      throw new Error(`[${vp.name}] 종료 요약 1탭 복사 중 스토어 변조 감지`);
    }
    const stageOverflow = await measureOverflow(page);
    if (stageOverflow.overflowPx > 1) {
      throw new Error(`[${vp.name}] 종료 요약 가로 오버플로 감지: ${JSON.stringify(stageOverflow)}`);
    }

    if (pageErrors.length > 0 || consoleErrors.length > 0 || failedOriginRequests.length > 0) {
      throw new Error(
        `[${vp.name}] 브라우저 점검 실패: pageErrors=${JSON.stringify(pageErrors)}, consoleErrors=${JSON.stringify(consoleErrors)}, failedOriginRequests=${JSON.stringify(failedOriginRequests)}`,
      );
    }

    return {
      viewport: vp.name,
      dimensions: `${vp.width}x${vp.height}`,
      elapsedMs: Date.now() - startedAt,
      liveOrigin: options.origin,
      rootDocStatus,
      rootLastModified,
      entryScriptSrc,
      expectedEntryJs,
      bundleMatchesExpected: expectedEntryJs ? entryScriptSrc === expectedEntryJs : null,
      serviceWorkerRegistered: swReady,
      keyChunksLoaded: Array.from(loadedJsChunks).filter(
        (c) =>
          c.includes('index-') ||
          c.includes('LiveStageView-') ||
          c.includes('InstructorScheduleView-') ||
          c.includes('ClassBinderView-') ||
          c.includes('MemberBookingView-'),
      ),
      pageErrors: pageErrors.length,
      consoleErrors: consoleErrors.length,
      failedOriginRequests: failedOriginRequests.length,
      maxOverflowPx: Math.max(
        rootOverflow.overflowPx,
        memberOverflow.overflowPx,
        scheduleOverflow.overflowPx,
        stageOverflow.overflowPx,
      ),
      journeys: {
        memberComplementFilter: {
          walletChainFocus,
          walletCtaHeightPx: Math.round(walletBtnBox?.height ?? 0),
          matchedComplementSlots: fitBadgeCount,
          complementChipPressed: true,
          ledgerUnchanged: true,
        },
        binderAndCmdkCopy: {
          savedBtnHeightPx: Math.round(savedCopyBox?.height ?? 0),
          binderCopiedChars: binderCopiedText.length,
          cmdkCopiedChars: cmdkCopiedText.length,
        },
        scheduleCardCopy: {
          scheduledCardsVerified: schedulePillCount,
          copyBtnHeightPx: Math.round(scheduleBtnBox?.height ?? 0),
          copiedChars: scheduleCopiedText.length,
          storeUnchanged: true,
        },
        liveStageFinishCopy: {
          initialBasis,
          executedBasis,
          basisPillText,
          copyBtnHeightPx: Math.round(stageCopyBox?.height ?? 0),
          copiedChars: stageCopiedText.length,
          statusText: stageStatusText,
          storeUnchanged: true,
        },
      },
      clinicalTermsDetected: 0,
    };
  } finally {
    await browser.close().catch(() => {});
  }
}

function printHelp() {
  console.log(`Usage: node scripts/verify-live-playwright-smoke.mjs [options]

Options:
  --url <origin>              Target live HTTPS origin (default: ${DEFAULT_LIVE_ORIGIN})
  --viewport <all|desktop|mobile>
                              Viewport preset to verify (default: all)
  --skip-dist-check           Skip comparing live entry JS hash against local dist/index.html
  --expected-entry-js <path>  Explicit expected entry JS path (e.g. /assets/index-XYZ.js)
  --timeout-ms <ms>           Navigation timeout in milliseconds (default: 30000)
  --output <path>             Write JSON verification report to file
  -h, --help                  Show this usage guide`);
}

function buildWorkerArgs(options, vpKey) {
  const args = [__filename, '--worker-viewport', vpKey, '--url', options.origin];
  if (options.skipDistCheck) args.push('--skip-dist-check');
  if (options.expectedEntryJs) args.push('--expected-entry-js', options.expectedEntryJs);
  args.push('--timeout-ms', String(options.timeoutMs));
  return args;
}

export async function runLiveSmokeCli(argv = process.argv.slice(2)) {
  const options = parseLiveSmokeArgs(argv);
  if (options.help) {
    printHelp();
    return { ok: true, help: true };
  }

  if (options.workerViewport) {
    const workerResult = await runSingleViewportWorker(options, options.workerViewport);
    process.stdout.write(`${JSON.stringify(workerResult)}\n`);
    return workerResult;
  }

  const targetViewports =
    options.viewport === 'all' ? ['desktop', 'mobile'] : [options.viewport];
  const startedAt = Date.now();
  const results = [];

  for (const vpKey of targetViewports) {
    const child = spawnSync(process.execPath, buildWorkerArgs(options, vpKey), {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      env: process.env,
    });
    if (child.status !== 0) {
      const detail = (child.stderr || child.stdout || '').trim();
      throw new Error(`[${vpKey}] 라이브 스모크 워커 실패 (exit ${child.status}):\n${detail}`);
    }
    const lines = (child.stdout || '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const jsonLine = lines.at(-1);
    if (!jsonLine) {
      throw new Error(`[${vpKey}] 워커 JSON 결과를 수신하지 못했습니다.`);
    }
    results.push(JSON.parse(jsonLine));
  }

  const report = {
    verified: true,
    liveOrigin: options.origin,
    checkedAt: new Date().toISOString(),
    totalElapsedMs: Date.now() - startedAt,
    viewportsVerified: results.map((r) => r.viewport),
    results,
  };

  if (options.outputPath) {
    fs.mkdirSync(path.dirname(options.outputPath), { recursive: true });
    fs.writeFileSync(options.outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  }

  console.log(JSON.stringify(report, null, 2));
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runLiveSmokeCli().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  });
}
