import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { pwaBuild } from './scripts/pwa-build';
import { createFreeAiRoutes, createFreeAiService } from './backend/freeAiService';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let localSdkFallback = false;
try {
  require.resolve('@appdeploy/client');
} catch {
  localSdkFallback = true;
}

function createStudioAiServerPlugin(mode: string): Plugin {
  const attachMiddleware = (middlewares: {
    use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void;
  }) => {
    const fileEnv = loadEnv(mode, process.cwd(), '');
    const mergedServerEnv: Record<string, string | undefined> = {
      ...fileEnv,
      ...process.env,
    };
    const service = createFreeAiService({ env: mergedServerEnv });
    const routes = createFreeAiRoutes(service);

    middlewares.use((req, res, next) => {
      const rawUrl = req.url ?? '';
      const parsedUrl = new URL(rawUrl, 'http://localhost');
      if (
        parsedUrl.pathname !== '/api/studio/ai/status' &&
        parsedUrl.pathname !== '/api/studio/ai/assist'
      ) {
        next();
        return;
      }

      const query: Record<string, string> = {};
      parsedUrl.searchParams.forEach((val, key) => {
        query[key] = val;
      });
      const userIdHeader = req.headers['x-studio-user-id'];
      const userId =
        typeof userIdHeader === 'string' && userIdHeader.trim()
          ? userIdHeader.trim()
          : 'local-studio-instructor';

      const sendRouterResponse = (out: {
        statusCode: number;
        headers?: Record<string, string>;
        body: string;
      }) => {
        res.statusCode = out.statusCode;
        if (out.headers) {
          for (const [k, v] of Object.entries(out.headers)) {
            res.setHeader(k, v);
          }
        }
        res.end(out.body);
      };

      if (req.method === 'GET' && parsedUrl.pathname === '/api/studio/ai/status') {
        void routes['GET /api/studio/ai/status']({
          query,
          user: { userId, scope: 'user' },
        }).then(sendRouterResponse);
        return;
      }

      if (req.method === 'POST' && parsedUrl.pathname === '/api/studio/ai/assist') {
        const chunks: Buffer[] = [];
        let totalBytes = 0;
        let payloadTooLarge = false;
        req.on('data', (chunk: Buffer) => {
          totalBytes += chunk.length;
          if (totalBytes > 512_000) {
            payloadTooLarge = true;
            return;
          }
          chunks.push(chunk);
        });
        req.on('end', () => {
          if (payloadTooLarge) {
            sendRouterResponse({
              statusCode: 413,
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': 'private, no-store',
              },
              body: JSON.stringify({
                error: 'payload_too_large',
                code: 'payload_too_large',
                message: '요청 본문이 허용 크기(512KB)를 초과했습니다.',
              }),
            });
            return;
          }
          let body: unknown;
          try {
            const rawBody = Buffer.concat(chunks).toString('utf8');
            body = rawBody.trim() ? JSON.parse(rawBody) : {};
          } catch {
            sendRouterResponse({
              statusCode: 400,
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': 'private, no-store',
              },
              body: JSON.stringify({
                error: 'invalid_request',
                code: 'invalid_request',
                message: '요청 본문 JSON 형식을 확인해 주세요.',
              }),
            });
            return;
          }
          void routes['POST /api/studio/ai/assist']({
            query,
            body,
            user: { userId, scope: 'user' },
          }).then(sendRouterResponse);
        });
        return;
      }

      next();
    });
  };

  return {
    name: 'pilates-flow-studio-ai-server',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

function createCompactArtworkManifestPlugin(): Plugin {
  return {
    name: 'pilates-flow-compact-artwork-manifest',
    enforce: 'pre',
    apply: 'build',
    transform(code, id) {
      if (!id.replace(/\\/g, '/').endsWith('/src/data/exerciseArtworkManifest.json')) {
        return null;
      }
      const parsed = JSON.parse(code) as {
        schemaVersion: number;
        renderer: string;
        width: number;
        height: number;
        format: string;
        purpose: string;
        professionalReviewVerified: boolean;
        sourceFrameMappingVerified: boolean;
        entries: Record<
          string,
          {
            apparatus: string;
            bodyPosition: string;
            archetypeId: string;
            phases: Record<
              string,
              {
                src: string;
                labelKo?: string;
              }
            >;
          }
        >;
      };
      const compactEntries: Record<string, unknown> = {};
      for (const [exerciseId, entry] of Object.entries(parsed.entries)) {
        const compactPhases: Record<string, { src: string; labelKo?: string }> = {};
        for (const [phaseId, phase] of Object.entries(entry.phases)) {
          compactPhases[phaseId] = phase.labelKo
            ? { src: phase.src, labelKo: phase.labelKo }
            : { src: phase.src };
        }
        compactEntries[exerciseId] = {
          apparatus: entry.apparatus,
          bodyPosition: entry.bodyPosition,
          archetypeId: entry.archetypeId,
          phases: compactPhases,
        };
      }
      return {
        code: JSON.stringify({
          schemaVersion: parsed.schemaVersion,
          renderer: parsed.renderer,
          width: parsed.width,
          height: parsed.height,
          format: parsed.format,
          purpose: parsed.purpose,
          professionalReviewVerified: parsed.professionalReviewVerified,
          sourceFrameMappingVerified: parsed.sourceFrameMappingVerified,
          entries: compactEntries,
        }),
        map: null,
      };
    },
  };
}

function createSplitApparatusEvidencePlugin(): Plugin {
  const VIRTUAL_PART_A = '\0virtual:track-d-apparatus-evidence-part-a';
  const VIRTUAL_PART_B = '\0virtual:track-d-apparatus-evidence-part-b';
  let partACode = 'export const PART_A = [];';
  let partBCode = 'export const PART_B = [];';

  return {
    name: 'pilates-flow-split-apparatus-evidence',
    enforce: 'pre',
    apply: 'build',
    resolveId(id) {
      if (id === VIRTUAL_PART_A || id === VIRTUAL_PART_B) {
        return id;
      }
      return null;
    },
    load(id) {
      if (id === VIRTUAL_PART_A) return partACode;
      if (id === VIRTUAL_PART_B) return partBCode;
      return null;
    },
    transform(code, id) {
      if (
        !id
          .replace(/\\/g, '/')
          .endsWith('/src/features/motionEvidenceReview/trackDExtendedApparatusEvidence.ts')
      ) {
        return null;
      }
      const arrStart = code.indexOf('[\n');
      const arrEnd = code.lastIndexOf('\n]');
      if (arrStart < 0 || arrEnd < 0) return null;
      const body = code.slice(arrStart + 2, arrEnd);
      const records = body
        .split(/(?=^ {2}\{\n {4}"exerciseId":)/m)
        .filter((item) => item.trim().length > 0)
        .map((item) => item.trimEnd().replace(/,\s*$/, ''));
      if (records.length < 4) return null;
      const mid = Math.ceil(records.length / 2);
      const preamble =
        "import { HONEST_DEFAULT_TRUTHFULNESS_FLAGS } from '/src/features/motionEvidenceReview/trackAMatEvidence';\n";
      partACode = `${preamble}export const PART_A = [\n${records.slice(0, mid).join(',\n')}\n];\n`;
      partBCode = `${preamble}export const PART_B = [\n${records.slice(mid).join(',\n')}\n];\n`;
      return {
        code: [
          `import { PART_A } from ${JSON.stringify(VIRTUAL_PART_A)};`,
          `import { PART_B } from ${JSON.stringify(VIRTUAL_PART_B)};`,
          `export const TRACK_D_EXTENDED_APPARATUS_EVIDENCE_RECORDS = [...PART_A, ...PART_B];`,
        ].join('\n'),
        map: null,
      };
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: './',
  esbuild: {
    legalComments: 'none',
  },
  plugins: [
    createCompactArtworkManifestPlugin(),
    createSplitApparatusEvidencePlugin(),
    react(),
    pwaBuild(),
    createStudioAiServerPlugin(mode),
  ],
  resolve: {
    alias: localSdkFallback
      ? {
          '@appdeploy/client': fileURLToPath(
            new URL('./src/lib/localAppDeploy.ts', import.meta.url),
          ),
        }
      : {},
  },
  build: {
    target: 'es2022',
    cssMinify: true,
    assetsInlineLimit: (filePath) => (filePath.endsWith('.wasm') ? false : undefined),
    rollupOptions: {
      output: {
        manualChunks(id) {
          const norm = id.replace(/\\/g, '/');
          if (id === '\0virtual:track-d-apparatus-evidence-part-a') {
            return 'data-evidence-apparatus-a';
          }
          if (id === '\0virtual:track-d-apparatus-evidence-part-b') {
            return 'data-evidence-apparatus-b';
          }
          if (norm.includes('/node_modules/@firebase/') || norm.includes('/node_modules/firebase/')) {
            return 'vendor-firebase';
          }
          if (norm.includes('node_modules/react') || norm.includes('node_modules/scheduler')) {
            return 'vendor-react';
          }
          if (norm.includes('node_modules/lucide-react')) {
            return 'vendor-lucide';
          }
          if (
            norm.includes('node_modules/framer-motion') ||
            norm.includes('node_modules/motion-dom') ||
            norm.includes('node_modules/motion-utils')
          ) {
            return 'vendor-motion';
          }
          if (norm.includes('node_modules/@radix-ui/')) {
            return 'vendor-radix';
          }
          if (
            norm.includes('node_modules/@tanstack/') ||
            norm.includes('node_modules/zod') ||
            norm.includes('node_modules/zustand')
          ) {
            return 'vendor-state';
          }

          // Leaf WASM64 + WebGPU + SoA + Rust Binary WAL compute kernels (strictly leaf: zero UI/store back-edges)
          if (
            norm.includes('/src/wasm/') ||
            norm.includes('/src/gpu/') ||
            norm.includes('/src/lib/rustBackendClient') ||
            norm.includes('/src/utils/ultraFastSoaIndex') ||
            norm.includes('/src/utils/atelierWorkerClient')
          ) {
            return 'engine-wasm64-webgpu';
          }

          // Split Specialty vs Competitor Repertoire shards so both stay well under 500 kB (acyclic leaf data)
          if (
            norm.includes('/src/data/directCompetitorExtendedRepertoire') ||
            norm.includes('/src/data/globalBenchmarkCompetitorRepertoire')
          ) {
            return 'data-competitor-repertoire';
          }
          if (norm.includes('/src/data/completePilatesSpecialtyRepertoire')) {
            return 'data-specialty-repertoire';
          }

          // Equipment catalog & field playbooks (acyclic leaf data -> types/ only)
          if (
            norm.includes('/src/data/equipmentCatalog') ||
            norm.includes('/src/data/studioFieldPlaybooksAndPresets')
          ) {
            return 'data-equipment-catalog';
          }

          // 48-App Startup Mega Suite + WASM64 Telemetry HUD (depends only on leaf engine & types)
          if (
            norm.includes('/src/utils/startupEcosystemMegaSuite') ||
            norm.includes('/src/components/StartupEcosystemMegaHub') ||
            norm.includes('/src/components/Wasm64GpuRustTelemetryHud')
          ) {
            return 'feature-startup-mega-suite';
          }

          if (norm.includes('/src/data/exerciseArtworkManifest.json')) {
            return 'data-artwork-manifest';
          }
          if (
            norm.includes('/src/data/expandedPilatesVideoCatalog.json') ||
            norm.includes('/src/data/additionalPilatesVideoCatalog.json') ||
            norm.includes('/src/data/expandedPilatesVideoProvenance.json') ||
            norm.includes('/src/data/verifiedPilatesYouTubeCatalog.json') ||
            norm.includes('/src/data/exerciseVideoBindings.ts')
          ) {
            return 'data-video-catalog';
          }
          if (
            norm.includes('/src/data/motionStudyLedger.json') ||
            norm.includes('/src/data/extendedMotionSourceLedger.json') ||
            norm.includes('/src/data/motionReviewSourceManifest.json') ||
            norm.includes('/src/data/courseCollectionSource.json')
          ) {
            return 'data-motion-ledgers';
          }
          if (norm.includes('/src/features/motionEvidenceReview/trackDExtendedApparatusEvidence.ts')) {
            return 'data-evidence-apparatus';
          }
          if (norm.includes('/src/features/motionEvidenceReview/trackCExtendedMatEvidence.ts')) {
            return 'data-evidence-mat';
          }
          if (
            norm.includes('/src/data/coreAbdominalDiagrams') ||
            norm.includes('/src/data/extensionMovementData') ||
            norm.includes('/src/data/hip-leg-diagram-data') ||
            norm.includes('/src/data/pelvisHipDiagramData') ||
            norm.includes('/src/data/rotationDiagramData') ||
            norm.includes('/src/data/shoulderSupportDiagrams') ||
            norm.includes('/src/data/spineArticulationDiagramData')
          ) {
            return 'data-visual-rig-archetypes';
          }
          if (norm.includes('/src/data/movementVisualRigCatalog.ts')) {
            return 'data-visual-rigs';
          }
          if (norm.includes('/src/data/universal3dExerciseRigs.ts')) {
            return 'data-universal-3d-rigs';
          }
          if (norm.includes('/src/data/classBlockPresets.ts')) {
            return 'data-class-presets';
          }
          if (
            norm.includes('/src/data/worldPilatesAtomicSeeds.ts') ||
            norm.includes('/src/data/worldPilatesFusionAndAdvancedSeeds.ts')
          ) {
            return 'data-world-atomic-seeds';
          }
          if (
            norm.includes('/src/data/worldPilatesRepertoire1000.ts') ||
            norm.includes('/src/data/globalCrawledRepertoirePack.ts') ||
            norm.includes('/src/data/creatorPilatesVideoCatalog.json') ||
            norm.includes('/src/utils/videoSemanticMatching.ts')
          ) {
            return 'data-world-repertoire';
          }
          if (
            norm.includes('/src/data/verifiedReferences.ts') ||
            norm.includes('/src/data/publicReferences.ts') ||
            norm.includes('/src/data/courseReferences.ts') ||
            norm.includes('/src/data/motionPatternReferences.ts')
          ) {
            return 'data-verified-references';
          }
          if (
            norm.includes('/src/data/extendedMotionVerificationCatalog.ts') ||
            norm.includes('/src/data/movementVisualSourceAudit.ts') ||
            norm.includes('/src/data/motionPhaseContextNotes.ts') ||
            norm.includes('/src/data/motionReferences.ts') ||
            norm.includes('/src/data/motionReferenceSource.json')
          ) {
            return 'data-motion-audit';
          }
          if (
            norm.includes('/src/data/footworkLowerDiagramData.ts') ||
            norm.includes('/src/data/footworkLowerSourceLedger.json') ||
            norm.includes('/src/data/lateralAndApparatusDiagramData.ts') ||
            norm.includes('/src/data/breathingPelvicDiagramData.ts') ||
            norm.includes('/src/data/breathingPelvicSourceLedger.json') ||
            norm.includes('/src/data/upperBodyArmDiagramData.ts')
          ) {
            return 'data-motion-diagrams';
          }
          if (
            norm.includes('/src/components/MovementPhaseDiagramSvg.tsx') ||
            norm.includes('/src/components/GeneratedPractitionerFigure.tsx') ||
            norm.includes('/src/utils/generatedPractitionerArt.ts') ||
            norm.includes('/src/utils/motionStudioMaterials.ts') ||
            norm.includes('/src/data/expandedMovementVisualBindings.ts')
          ) {
            return 'feature-motion-phase-svg';
          }
          if (
            norm.includes('/src/data/studioNeuralVoiceManifest.ts') ||
            norm.includes('/src/utils/studioNeuralVoiceResolver.ts') ||
            norm.includes('/src/utils/koreanVoiceNarration.ts') ||
            norm.includes('/src/utils/breathingCadenceEngine.ts') ||
            norm.includes('/src/utils/naturalVoiceScriptBuilder.ts') ||
            norm.includes('/src/utils/naturalVoiceEngine.ts') ||
            norm.includes('/src/utils/teachingVoiceCoachEngine.ts') ||
            norm.includes('/src/components/NaturalVoiceSpeakButton.tsx') ||
            norm.includes('/src/components/TeachingVoiceCoachPanel.tsx')
          ) {
            return 'feature-studio-voice';
          }
          if (
            norm.includes('/src/utils/composableHierarchyEngine.ts') ||
            norm.includes('/src/utils/sequenceAutomationEngine.ts') ||
            norm.includes('/src/utils/studioPropAllocator.ts') ||
            norm.includes('/src/utils/lessonFormatEngine.ts') ||
            norm.includes('/src/utils/onDevicePoseAnalyzer.ts') ||
            norm.includes('/src/utils/instructorChoreAutomation.ts') ||
            norm.includes('/src/utils/studioBusinessAdvisorEngine.ts') ||
            norm.includes('/src/components/StudioPropAllocatorPanel.tsx') ||
            norm.includes('/src/components/SequenceAutoPilotDrawer.tsx') ||
            norm.includes('/src/components/LessonModeSwitchPanel.tsx') ||
            norm.includes('/src/components/SmartBusinessAdvisorPanel.tsx')
          ) {
            return 'feature-studio-automation';
          }
          if (
            norm.includes('/src/data/pilatesCatalog.ts') ||
            norm.includes('/src/data/originalMovements.ts') ||
            norm.includes('/src/data/expandedMovements.ts')
          ) {
            return 'data-pilates-catalog';
          }
          if (
            norm.includes('/src/store/') ||
            norm.includes('/src/utils/sequenceEngine.ts') ||
            norm.includes('/src/utils/sequenceSimulation.ts') ||
            norm.includes('/src/utils/teachingHistorySnapshot.ts')
          ) {
            return 'core-store';
          }
          if (
            norm.includes('/src/components/AiQuickSequenceBar.tsx') ||
            norm.includes('/src/components/ExerciseKinesiologyCard.tsx') ||
            norm.includes('/src/components/IntuitiveAnatomyGuideCard.tsx') ||
            norm.includes('/src/components/ZeroTransitionNextStrip.tsx') ||
            norm.includes('/src/components/QuickRemixSheet.tsx') ||
            norm.includes('/src/components/RoutineTagManagerDialog.tsx') ||
            norm.includes('/src/components/StudioQuickFlowBar.tsx') ||
            norm.includes('/src/components/ApparatusLoadDiagramCard.tsx') ||
            norm.includes('/src/components/GroupStationWorkbenchSetupCard.tsx') ||
            norm.includes('/src/utils/pilatesKinesiologyIntelligence.ts') ||
            norm.includes('/src/utils/sequenceGapFill.ts') ||
            norm.includes('/src/utils/studioRoutineTags.ts')
          ) {
            return 'feature-workbench-panels';
          }
          if (norm.includes('/src/components/SequenceStudioWorkbench.tsx')) {
            return 'feature-studio-workbench';
          }
          if (norm.includes('/src/components/DatedSequencePlanningDialog.tsx')) {
            return 'feature-dated-planning';
          }
          if (
            norm.includes('/src/components/MemberBookingView.tsx') ||
            norm.includes('/src/booking-core/')
          ) {
            return 'feature-member-booking';
          }
          return undefined;
        },
      },
    },
  },
}));
