#!/usr/bin/env node
/**
 * Google Cloud Run + Firebase Hosting `/api/v1/**` Rewrite Orchestrator for `crates/pilates-rust-server`.
 *
 * Canonical Targets:
 * - GCP / Firebase Project: `deskcloud-fleet-auth`
 * - Cloud Run Service: `pilates-rust-server` (`asia-northeast3`, port `8080`, `nonroot` distroless)
 * - Firebase Hosting Site: `pilates-flow-atelier` (`https://pilates-flow-atelier.web.app`)
 *
 * Flags:
 * - `--doctor`         : Audits `firebase.json` rewrite order, `Dockerfile.rust`, `cloudbuild.rust.yaml`, and Rust manifests.
 * - `--dry-run`        : Runs `--doctor` and prints the exact Cloud Build + Cloud Run + Firebase Hosting pipeline without mutating cloud state.
 * - `--print-commands` : Outputs copy-pasteable shell commands for manual execution.
 * - `--skip-hosting`   : Deploys only the Cloud Run service without re-deploying Firebase Hosting.
 * - `--json`           : Emits structured JSON readiness output (with `--doctor`).
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

export const CANONICAL_CLOUD_RUN_CONFIG = Object.freeze({
  projectId: 'deskcloud-fleet-auth',
  hostingSite: 'pilates-flow-atelier',
  serviceId: 'pilates-rust-server',
  region: 'asia-northeast3',
  artifactRepo: 'pilates-flow',
  port: 8080,
  walPath: '/tmp/pilates-flow-atelier.wal',
});

function shellQuote(token) {
  return /^[A-Za-z0-9_./:=,@+-]+$/.test(token) ? token : `'${token.replace(/'/g, `'\\''`)}'`;
}

export function formatShellCommand([bin, ...cmdArgs]) {
  return [bin, ...cmdArgs].map(shellQuote).join(' ');
}

export function resolveGitShortSha(cwd = process.cwd()) {
  const res = spawnSync('git', ['rev-parse', '--short=12', 'HEAD'], { cwd, encoding: 'utf8' });
  return res.status === 0 && res.stdout.trim() ? res.stdout.trim() : 'latest';
}

export function inspectRustCloudRunReadiness(rootDir = process.cwd()) {
  const issues = [];
  const checks = {
    dockerfileExists: false,
    dockerfileNonRoot: false,
    dockerfilePort8080: false,
    cloudBuildYamlExists: false,
    rustServerCargoExists: false,
    firebaseRewriteConfigured: false,
    firebaseRewriteBeforeSpaFallback: false,
    firebaseApiNoStoreHeader: false,
    firebaseImmutableAssetsPreserved: false,
    firebaseNoCacheShellPreserved: false,
    gcloudCliInstalled: false,
    firebaseCliInstalled: false,
  };

  const dockerfilePath = resolve(rootDir, 'Dockerfile.rust');
  if (!existsSync(dockerfilePath)) {
    issues.push('Dockerfile.rust is missing');
  } else {
    checks.dockerfileExists = true;
    const rawDocker = readFileSync(dockerfilePath, 'utf8');
    checks.dockerfileNonRoot =
      rawDocker.includes('distroless/cc-debian12:nonroot') && rawDocker.includes('65532');
    checks.dockerfilePort8080 =
      rawDocker.includes('PORT=8080') && rawDocker.includes('EXPOSE 8080');
    if (!checks.dockerfileNonRoot) {
      issues.push('Dockerfile.rust must use gcr.io/distroless/cc-debian12:nonroot (UID 65532)');
    }
    if (!checks.dockerfilePort8080) {
      issues.push('Dockerfile.rust must expose PORT=8080 for Cloud Run');
    }
  }

  const cbPath = resolve(rootDir, 'cloudbuild.rust.yaml');
  if (!existsSync(cbPath)) {
    issues.push('cloudbuild.rust.yaml is missing');
  } else {
    checks.cloudBuildYamlExists = true;
    const rawCb = readFileSync(cbPath, 'utf8');
    if (!rawCb.includes('pilates-rust-server') || !rawCb.includes('/api/v1/ready')) {
      issues.push('cloudbuild.rust.yaml must configure pilates-rust-server and /api/v1/ready startup probe');
    }
  }

  const cargoPath = resolve(rootDir, 'crates/pilates-rust-server/Cargo.toml');
  if (!existsSync(cargoPath)) {
    issues.push('crates/pilates-rust-server/Cargo.toml is missing');
  } else {
    checks.rustServerCargoExists = true;
  }

  const fbPath = resolve(rootDir, 'firebase.json');
  if (!existsSync(fbPath)) {
    issues.push('firebase.json is missing');
  } else {
    const parsed = JSON.parse(readFileSync(fbPath, 'utf8'));
    const hosting = Array.isArray(parsed.hosting)
      ? parsed.hosting.find(
          (h) =>
            h.site === CANONICAL_CLOUD_RUN_CONFIG.hostingSite ||
            h.target === CANONICAL_CLOUD_RUN_CONFIG.hostingSite,
        )
      : parsed.hosting;

    if (!hosting) {
      issues.push(
        `firebase.json is missing hosting block for ${CANONICAL_CLOUD_RUN_CONFIG.hostingSite}`,
      );
    } else {
      const rewrites = hosting.rewrites || [];
      const apiIdx = rewrites.findIndex(
        (r) =>
          r.source === '/api/v1/**' &&
          r.run?.serviceId === CANONICAL_CLOUD_RUN_CONFIG.serviceId &&
          r.run?.region === CANONICAL_CLOUD_RUN_CONFIG.region,
      );
      const spaIdx = rewrites.findIndex(
        (r) => r.source === '**' && r.destination === '/index.html',
      );

      checks.firebaseRewriteConfigured = apiIdx !== -1;
      checks.firebaseRewriteBeforeSpaFallback =
        apiIdx !== -1 && spaIdx !== -1 && apiIdx < spaIdx;

      if (!checks.firebaseRewriteConfigured) {
        issues.push(
          `firebase.json missing /api/v1/** Cloud Run rewrite to ${CANONICAL_CLOUD_RUN_CONFIG.serviceId} (${CANONICAL_CLOUD_RUN_CONFIG.region})`,
        );
      } else if (!checks.firebaseRewriteBeforeSpaFallback) {
        issues.push('/api/v1/** Cloud Run rewrite MUST appear before "** -> /index.html"');
      }

      const headers = hosting.headers || [];
      const apiHeader = headers.find((h) => h.source === '/api/**');
      const apiCache = apiHeader?.headers?.find(
        (kv) => kv.key.toLowerCase() === 'cache-control',
      );
      checks.firebaseApiNoStoreHeader = Boolean(
        apiCache && apiCache.value.includes('no-store'),
      );
      if (!checks.firebaseApiNoStoreHeader) {
        issues.push('firebase.json missing /api/** Cache-Control no-store header');
      }

      const assetsHeader = headers.find((h) => h.source === '/assets/**');
      const assetsCache = assetsHeader?.headers?.find(
        (kv) => kv.key.toLowerCase() === 'cache-control',
      );
      checks.firebaseImmutableAssetsPreserved = Boolean(
        assetsCache && assetsCache.value.includes('immutable'),
      );
      if (!checks.firebaseImmutableAssetsPreserved) {
        issues.push('firebase.json /assets/** immutable header was lost or altered');
      }

      checks.firebaseNoCacheShellPreserved = [
        '/',
        '/index.html',
        '/sw.js',
        '/site.webmanifest',
      ].every((shellSource) =>
        headers.some(
          (h) =>
            h.source === shellSource &&
            h.headers?.some(
              (kv) =>
                kv.key.toLowerCase() === 'cache-control' && kv.value.includes('no-cache'),
            ),
        ),
      );
      if (!checks.firebaseNoCacheShellPreserved) {
        issues.push('firebase.json shell no-cache headers must be preserved');
      }
    }
  }

  checks.gcloudCliInstalled =
    spawnSync('gcloud', ['--version'], { encoding: 'utf8' }).status === 0;
  checks.firebaseCliInstalled =
    spawnSync('firebase', ['--version'], { encoding: 'utf8' }).status === 0 ||
    spawnSync('npx', ['--no-install', 'firebase', '--version'], { encoding: 'utf8' }).status ===
      0;

  return {
    ok: issues.length === 0,
    config: CANONICAL_CLOUD_RUN_CONFIG,
    checks,
    issues,
  };
}

export function buildRustCloudRunPipeline(options = {}) {
  const projectId = options.projectId || process.env.GCP_PROJECT_ID || CANONICAL_CLOUD_RUN_CONFIG.projectId;
  const hostingSite =
    options.hostingSite || process.env.FIREBASE_HOSTING_SITE || CANONICAL_CLOUD_RUN_CONFIG.hostingSite;
  const serviceId =
    options.serviceId || process.env.CLOUD_RUN_SERVICE || CANONICAL_CLOUD_RUN_CONFIG.serviceId;
  const region =
    options.region || process.env.CLOUD_RUN_REGION || CANONICAL_CLOUD_RUN_CONFIG.region;
  const artifactRepo =
    options.artifactRepo || process.env.AR_REPO || CANONICAL_CLOUD_RUN_CONFIG.artifactRepo;
  const imageTag = options.imageTag || process.env.IMAGE_TAG || resolveGitShortSha();
  const skipHosting = Boolean(options.skipHosting);

  const imageUri = `${region}-docker.pkg.dev/${projectId}/${artifactRepo}/${serviceId}:${imageTag}`;

  const commands = [
    [
      'gcloud',
      'artifacts',
      'repositories',
      'create',
      artifactRepo,
      `--project=${projectId}`,
      `--location=${region}`,
      '--repository-format=docker',
      '--quiet',
    ],
    [
      'gcloud',
      'builds',
      'submit',
      `--project=${projectId}`,
      '--config=cloudbuild.rust.yaml',
      `--substitutions=_REGION=${region},_AR_REPO=${artifactRepo},_SERVICE=${serviceId},_IMAGE_TAG=${imageTag}`,
      '.',
    ],
    [
      'gcloud',
      'run',
      'deploy',
      serviceId,
      `--project=${projectId}`,
      `--image=${imageUri}`,
      `--region=${region}`,
      '--platform=managed',
      '--allow-unauthenticated',
      '--memory=256Mi',
      '--cpu=1',
      '--min-instances=0',
      '--max-instances=10',
      '--concurrency=80',
      '--port=8080',
      `--set-env-vars=PILATES_RUST_WAL_PATH=${CANONICAL_CLOUD_RUN_CONFIG.walPath},WAL_PATH=${CANONICAL_CLOUD_RUN_CONFIG.walPath}`,
    ],
  ];

  if (!skipHosting) {
    commands.push([
      'npx',
      '--yes',
      'firebase-tools@13.29.1',
      'deploy',
      '--project',
      projectId,
      '--only',
      `hosting:${hostingSite}`,
    ]);
  }

  return {
    projectId,
    hostingSite,
    serviceId,
    region,
    artifactRepo,
    imageTag,
    imageUri,
    commands,
  };
}

async function runCli() {
  const args = new Set(process.argv.slice(2));
  const flags = {
    doctor: args.has('--doctor'),
    dryRun: args.has('--dry-run'),
    printCommands: args.has('--print-commands'),
    skipHosting: args.has('--skip-hosting'),
    json: args.has('--json'),
  };

  const rootDir = process.cwd();
  const readiness = inspectRustCloudRunReadiness(rootDir);
  const pipeline = buildRustCloudRunPipeline({ skipHosting: flags.skipHosting });

  if (flags.printCommands) {
    for (const cmd of pipeline.commands) {
      console.log(formatShellCommand(cmd));
    }
    process.exit(readiness.ok ? 0 : 1);
  }

  if (flags.doctor) {
    if (flags.json) {
      console.log(JSON.stringify(readiness, null, 2));
    } else if (readiness.ok) {
      console.log(
        `[rust-cloudrun:doctor] OK (${pipeline.projectId} -> ${pipeline.serviceId}@${pipeline.region} -> hosting:${pipeline.hostingSite})`,
      );
      console.log(
        `[rust-cloudrun:doctor] CLI tools: gcloud=${readiness.checks.gcloudCliInstalled ? 'ready' : 'install google-cloud-sdk for cloud upload'}, firebase=${readiness.checks.firebaseCliInstalled ? 'ready' : 'npx fallback'}`,
      );
    } else {
      console.error('[rust-cloudrun:doctor] FAILED:');
      for (const issue of readiness.issues) {
        console.error(`  - ${issue}`);
      }
    }
    process.exit(readiness.ok ? 0 : 1);
  }

  if (!readiness.ok) {
    console.error('[rust-cloudrun] Configuration audit failed:');
    for (const issue of readiness.issues) console.error(`  - ${issue}`);
    process.exit(1);
  }

  if (flags.dryRun) {
    console.log(
      `[rust-cloudrun:dry-run] Validated config for ${pipeline.serviceId} (${pipeline.region}) -> hosting:${pipeline.hostingSite}`,
    );
    for (const cmd of pipeline.commands) {
      console.log(`  $ ${formatShellCommand(cmd)}`);
    }
    process.exit(0);
  }

  if (!readiness.checks.gcloudCliInstalled) {
    console.error(
      '[rust-cloudrun] gcloud CLI is required for live Cloud Run upload. Run with --print-commands or install Google Cloud SDK (`brew install --cask google-cloud-sdk`).',
    );
    process.exit(1);
  }

  const arCmd = pipeline.commands[0];
  const arRes = spawnSync(arCmd[0], arCmd.slice(1), { encoding: 'utf8' });
  if (arRes.status !== 0 && !`${arRes.stderr}`.includes('ALREADY_EXISTS')) {
    console.error(arRes.stderr);
    process.exit(arRes.status ?? 1);
  }

  const buildCmd = pipeline.commands[1];
  const buildRes = spawnSync(buildCmd[0], buildCmd.slice(1), { stdio: 'inherit' });
  if (buildRes.status !== 0) {
    process.exit(buildRes.status ?? 1);
  }

  const urlRes = spawnSync(
    'gcloud',
    [
      'run',
      'services',
      'describe',
      pipeline.serviceId,
      `--project=${pipeline.projectId}`,
      `--region=${pipeline.region}`,
      '--format=value(status.url)',
    ],
    { encoding: 'utf8' },
  );
  const serviceUrl = urlRes.stdout.trim();
  if (urlRes.status !== 0 || !serviceUrl) {
    console.error('[rust-cloudrun] Failed to resolve deployed Cloud Run service URL');
    process.exit(1);
  }

  const readyResp = await fetch(`${serviceUrl}/api/v1/ready`);
  const cacheHeader = readyResp.headers.get('cache-control') || '';
  if (!readyResp.ok || !cacheHeader.includes('no-store')) {
    console.error(
      `[rust-cloudrun] Cloud Run readiness verification failed: status=${readyResp.status}, cache-control="${cacheHeader}"`,
    );
    process.exit(1);
  }
  console.log(`[rust-cloudrun] Verified live Cloud Run readiness: ${serviceUrl}/api/v1/ready`);

  if (!flags.skipHosting) {
    const hostCmd = pipeline.commands[pipeline.commands.length - 1];
    const hostRes = spawnSync(hostCmd[0], hostCmd.slice(1), { stdio: 'inherit' });
    if (hostRes.status !== 0) {
      process.exit(hostRes.status ?? 1);
    }
  }
}

const isDirectExecution =
  process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1]);

if (isDirectExecution) {
  void runCli();
}
