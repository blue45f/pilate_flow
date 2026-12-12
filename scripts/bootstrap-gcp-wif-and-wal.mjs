#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const REQUIRED_GCP_APIS = Object.freeze([
  'iam.googleapis.com',
  'iamcredentials.googleapis.com',
  'sts.googleapis.com',
  'cloudresourcemanager.googleapis.com',
  'run.googleapis.com',
  'cloudbuild.googleapis.com',
  'artifactregistry.googleapis.com',
  'storage.googleapis.com',
]);

export const DEFAULT_BOOTSTRAP_CONFIG = Object.freeze({
  mode: 'plan',
  syncGithub: false,
  projectId: 'deskcloud-fleet-auth',
  region: 'asia-northeast3',
  githubRepo: 'blue45f/pilate_flow',
  workloadIdentityPoolId: 'github-actions-pool',
  workloadIdentityProviderId: 'github-oidc',
  deployerServiceAccountId: 'pilates-cloudrun-deployer',
  runtimeServiceAccountId: 'pilates-rust-runtime',
  artifactRegistryRepo: 'pilates-flow',
  walBucketName: 'deskcloud-fleet-auth-pilates-wal',
  cloudRunService: 'pilates-rust-server',
});

const GCP_ID_PATTERN = /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/;
const GCP_REGION_PATTERN = /^[a-z]{2,16}-[a-z]{2,20}[0-9]{1,2}$/;
const WIF_ID_PATTERN = /^(?!gcp-)[a-z0-9][a-z0-9-]{2,30}[a-z0-9]$/;
const ARTIFACT_REPO_PATTERN = /^[a-z][a-z0-9-]{0,61}[a-z0-9]$/;
const CLOUD_RUN_SERVICE_PATTERN = /^[a-z][a-z0-9-]{0,48}[a-z0-9]$/;
const GITHUB_REPO_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,38}\/[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$/;
const GCS_BUCKET_PATTERN = /^[a-z0-9][a-z0-9._-]{1,61}[a-z0-9]$/;
const IPV4_BUCKET_PATTERN = /^\d+\.\d+\.\d+\.\d+$/;
const SHELL_METACHAR_PATTERN = /[;&|`$<>\\'"\s\0]/;

const VALUE_FLAG_TO_FIELD = Object.freeze({
  '--project': 'projectId',
  '--region': 'region',
  '--github-repo': 'githubRepo',
  '--pool': 'workloadIdentityPoolId',
  '--provider': 'workloadIdentityProviderId',
  '--deployer-sa': 'deployerServiceAccountId',
  '--runtime-sa': 'runtimeServiceAccountId',
  '--wal-bucket': 'walBucketName',
});

const BOOLEAN_FLAGS = new Set([
  '--doctor',
  '--dry-run',
  '--plan',
  '--apply',
  '--sync-github',
]);

const VALID_MODES = new Set(['plan', 'doctor', 'apply']);

function deepFreeze(value) {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  for (const key of Reflect.ownKeys(value)) {
    const prop = value[key];
    if (prop !== null && typeof prop === 'object' && !Object.isFrozen(prop)) {
      deepFreeze(prop);
    }
  }
  return Object.freeze(value);
}

function assertSafeToken(label, value) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError(`Invalid ${label}: expected non-empty string.`);
  }
  if (SHELL_METACHAR_PATTERN.test(value)) {
    throw new RangeError(
      `Invalid ${label} "${value}": whitespace and shell metacharacters are forbidden.`,
    );
  }
}

function validateGithubRepo(githubRepo) {
  assertSafeToken('githubRepo', githubRepo);
  if (!GITHUB_REPO_PATTERN.test(githubRepo)) {
    throw new RangeError(
      `Invalid githubRepo "${githubRepo}": expected strict "<owner>/<repo>" format.`,
    );
  }
  const [owner, repo] = githubRepo.split('/');
  if (
    owner === '.' ||
    owner === '..' ||
    repo === '.' ||
    repo === '..' ||
    owner.includes('..') ||
    repo.includes('..') ||
    repo.endsWith('.git')
  ) {
    throw new RangeError(
      `Invalid githubRepo "${githubRepo}": traversal segments and ".git" suffix are forbidden.`,
    );
  }
}

function validateGcsBucketName(bucketName) {
  assertSafeToken('walBucketName', bucketName);
  if (!GCS_BUCKET_PATTERN.test(bucketName)) {
    throw new RangeError(
      `Invalid walBucketName "${bucketName}": must be 3-63 lowercase letters, digits, dots, underscores, or hyphens.`,
    );
  }
  if (
    IPV4_BUCKET_PATTERN.test(bucketName) ||
    bucketName.startsWith('goog') ||
    bucketName.includes('google') ||
    bucketName.includes('..') ||
    bucketName.includes('.-') ||
    bucketName.includes('-.')
  ) {
    throw new RangeError(
      `Invalid walBucketName "${bucketName}": violates Cloud Storage naming restrictions.`,
    );
  }
}

function normalizeBootstrapConfig(rawConfig = {}) {
  if (rawConfig === null || typeof rawConfig !== 'object' || Array.isArray(rawConfig)) {
    throw new TypeError('Bootstrap config must be a plain object.');
  }

  const merged = {
    ...DEFAULT_BOOTSTRAP_CONFIG,
    ...rawConfig,
  };

  if (!VALID_MODES.has(merged.mode)) {
    throw new RangeError(
      `Invalid mode "${String(merged.mode)}": expected "plan", "doctor", or "apply".`,
    );
  }
  if (typeof merged.syncGithub !== 'boolean') {
    throw new TypeError('Invalid syncGithub: expected boolean.');
  }

  assertSafeToken('projectId', merged.projectId);
  if (!GCP_ID_PATTERN.test(merged.projectId)) {
    throw new RangeError(
      `Invalid projectId "${merged.projectId}": must match GCP project ID rules.`,
    );
  }

  assertSafeToken('region', merged.region);
  if (!GCP_REGION_PATTERN.test(merged.region)) {
    throw new RangeError(
      `Invalid region "${merged.region}": must match GCP region format (e.g. asia-northeast3).`,
    );
  }

  validateGithubRepo(merged.githubRepo);

  assertSafeToken('workloadIdentityPoolId', merged.workloadIdentityPoolId);
  if (!WIF_ID_PATTERN.test(merged.workloadIdentityPoolId)) {
    throw new RangeError(
      `Invalid workloadIdentityPoolId "${merged.workloadIdentityPoolId}": must be 4-32 lowercase alphanumeric/hyphen chars and not start with "gcp-".`,
    );
  }

  assertSafeToken('workloadIdentityProviderId', merged.workloadIdentityProviderId);
  if (!WIF_ID_PATTERN.test(merged.workloadIdentityProviderId)) {
    throw new RangeError(
      `Invalid workloadIdentityProviderId "${merged.workloadIdentityProviderId}": must be 4-32 lowercase alphanumeric/hyphen chars and not start with "gcp-".`,
    );
  }

  assertSafeToken('deployerServiceAccountId', merged.deployerServiceAccountId);
  if (!GCP_ID_PATTERN.test(merged.deployerServiceAccountId)) {
    throw new RangeError(
      `Invalid deployerServiceAccountId "${merged.deployerServiceAccountId}": must be 6-30 lowercase alphanumeric/hyphen chars.`,
    );
  }

  assertSafeToken('runtimeServiceAccountId', merged.runtimeServiceAccountId);
  if (!GCP_ID_PATTERN.test(merged.runtimeServiceAccountId)) {
    throw new RangeError(
      `Invalid runtimeServiceAccountId "${merged.runtimeServiceAccountId}": must be 6-30 lowercase alphanumeric/hyphen chars.`,
    );
  }

  if (merged.deployerServiceAccountId === merged.runtimeServiceAccountId) {
    throw new RangeError(
      'deployerServiceAccountId and runtimeServiceAccountId must be distinct service accounts.',
    );
  }

  assertSafeToken('artifactRegistryRepo', merged.artifactRegistryRepo);
  if (!ARTIFACT_REPO_PATTERN.test(merged.artifactRegistryRepo)) {
    throw new RangeError(`Invalid artifactRegistryRepo "${merged.artifactRegistryRepo}".`);
  }

  assertSafeToken('cloudRunService', merged.cloudRunService);
  if (!CLOUD_RUN_SERVICE_PATTERN.test(merged.cloudRunService)) {
    throw new RangeError(`Invalid cloudRunService "${merged.cloudRunService}".`);
  }

  validateGcsBucketName(merged.walBucketName);

  return Object.freeze({
    mode: merged.mode,
    syncGithub: merged.syncGithub,
    projectId: merged.projectId,
    region: merged.region,
    githubRepo: merged.githubRepo,
    workloadIdentityPoolId: merged.workloadIdentityPoolId,
    workloadIdentityProviderId: merged.workloadIdentityProviderId,
    deployerServiceAccountId: merged.deployerServiceAccountId,
    runtimeServiceAccountId: merged.runtimeServiceAccountId,
    artifactRegistryRepo: merged.artifactRegistryRepo,
    walBucketName: merged.walBucketName,
    cloudRunService: merged.cloudRunService,
  });
}

export function parseBootstrapArgs(argv = []) {
  if (!Array.isArray(argv)) {
    throw new TypeError('parseBootstrapArgs expected an array of CLI arguments.');
  }

  const draft = { ...DEFAULT_BOOTSTRAP_CONFIG };
  const explicitModes = new Set();

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (typeof token !== 'string' || !token.startsWith('--') || token === '--') {
      throw new RangeError(`Unexpected positional or malformed CLI argument: "${String(token)}".`);
    }

    const eqIndex = token.indexOf('=');
    const flag = eqIndex === -1 ? token : token.slice(0, eqIndex);
    const inlineValue = eqIndex === -1 ? undefined : token.slice(eqIndex + 1);

    if (BOOLEAN_FLAGS.has(flag)) {
      if (inlineValue !== undefined) {
        throw new RangeError(`Boolean flag "${flag}" does not accept an inline value.`);
      }
      if (flag === '--doctor') {
        explicitModes.add('doctor');
        draft.mode = 'doctor';
      } else if (flag === '--plan' || flag === '--dry-run') {
        explicitModes.add('plan');
        draft.mode = 'plan';
      } else if (flag === '--apply') {
        explicitModes.add('apply');
        draft.mode = 'apply';
      } else if (flag === '--sync-github') {
        draft.syncGithub = true;
      }
      continue;
    }

    const targetField = VALUE_FLAG_TO_FIELD[flag];
    if (!targetField) {
      throw new RangeError(`Unknown CLI flag: "${flag}".`);
    }

    let resolvedValue = inlineValue;
    if (resolvedValue === undefined) {
      const nextToken = argv[i + 1];
      if (typeof nextToken !== 'string' || nextToken.length === 0 || nextToken.startsWith('-')) {
        throw new RangeError(`Flag "${flag}" requires a value.`);
      }
      resolvedValue = nextToken;
      i += 1;
    } else if (resolvedValue.length === 0) {
      throw new RangeError(`Flag "${flag}" cannot have an empty value.`);
    }

    draft[targetField] = resolvedValue;
  }

  if (explicitModes.size > 1) {
    throw new RangeError(
      `Conflicting mode flags specified (${[...explicitModes].join(', ')}); choose one of --plan/--dry-run, --doctor, or --apply.`,
    );
  }

  return normalizeBootstrapConfig(draft);
}

export function buildBootstrapPlan(
  config = DEFAULT_BOOTSTRAP_CONFIG,
  projectNumberPlaceholder = '<PROJECT_NUMBER>',
) {
  const cfg = normalizeBootstrapConfig(config);
  if (
    typeof projectNumberPlaceholder !== 'string' ||
    projectNumberPlaceholder.length === 0 ||
    !/^(?:<PROJECT_NUMBER>|\d+)$/.test(projectNumberPlaceholder)
  ) {
    throw new RangeError(
      `Invalid projectNumberPlaceholder "${String(projectNumberPlaceholder)}": expected "<PROJECT_NUMBER>" or numeric project number.`,
    );
  }

  const deployerEmail = `${cfg.deployerServiceAccountId}@${cfg.projectId}.iam.gserviceaccount.com`;
  const runtimeEmail = `${cfg.runtimeServiceAccountId}@${cfg.projectId}.iam.gserviceaccount.com`;
  const bucketUri = `gs://${cfg.walBucketName}`;
  const wifPoolResourceName = `projects/${projectNumberPlaceholder}/locations/global/workloadIdentityPools/${cfg.workloadIdentityPoolId}`;
  const wifProviderResourceName = `${wifPoolResourceName}/providers/${cfg.workloadIdentityProviderId}`;
  const attributeMapping =
    'google.subject=assertion.sub,attribute.actor=assertion.actor,attribute.repository=assertion.repository,attribute.repository_owner=assertion.repository_owner';
  const attributeCondition = `assertion.repository=='${cfg.githubRepo}'`;
  const wifPrincipalSet = `principalSet://iam.googleapis.com/${wifPoolResourceName}/attribute.repository/${cfg.githubRepo}`;

  const serviceAccounts = [
    {
      key: 'deployer',
      accountId: cfg.deployerServiceAccountId,
      email: deployerEmail,
      displayName: 'Pilates Flow Cloud Run CI/CD Deployer',
      description: `GitHub Actions OIDC deployer for ${cfg.githubRepo}`,
    },
    {
      key: 'runtime',
      accountId: cfg.runtimeServiceAccountId,
      email: runtimeEmail,
      displayName: 'Pilates Flow Rust Server Runtime',
      description: `Cloud Run runtime identity for ${cfg.cloudRunService} with bucket-scoped WAL access`,
    },
  ];

  const projectIamBindings = [
    {
      projectId: cfg.projectId,
      member: `serviceAccount:${deployerEmail}`,
      role: 'roles/run.admin',
    },
    {
      projectId: cfg.projectId,
      member: `serviceAccount:${deployerEmail}`,
      role: 'roles/cloudbuild.builds.editor',
    },
    {
      projectId: cfg.projectId,
      member: `serviceAccount:${deployerEmail}`,
      role: 'roles/artifactregistry.writer',
    },
  ];

  const bucketSpec = {
    name: cfg.walBucketName,
    uri: bucketUri,
    location: cfg.region,
    storageClass: 'STANDARD',
    uniformBucketLevelAccess: true,
    publicAccessPrevention: 'enforced',
    cliFlags: ['--uniform-bucket-level-access', '--public-access-prevention'],
  };

  const bucketIamBindings = [
    {
      bucketName: cfg.walBucketName,
      bucketUri,
      member: `serviceAccount:${runtimeEmail}`,
      role: 'roles/storage.objectAdmin',
    },
  ];

  const wifPoolSpec = {
    poolId: cfg.workloadIdentityPoolId,
    location: 'global',
    displayName: 'GitHub Actions OIDC Pool',
    description: `Workload Identity Pool for ${cfg.githubRepo}`,
    resourceName: wifPoolResourceName,
  };

  const wifProviderSpec = {
    providerId: cfg.workloadIdentityProviderId,
    poolId: cfg.workloadIdentityPoolId,
    location: 'global',
    displayName: 'GitHub Actions OIDC Provider',
    issuerUri: 'https://token.actions.githubusercontent.com',
    attributeMapping,
    attributeCondition,
    resourceName: wifProviderResourceName,
  };

  const wifImpersonationBinding = {
    serviceAccountEmail: deployerEmail,
    role: 'roles/iam.workloadIdentityUser',
    member: wifPrincipalSet,
  };

  const githubActionsOutputs = {
    GCP_PROJECT_ID: cfg.projectId,
    GCP_REGION: cfg.region,
    GCP_WORKLOAD_IDENTITY_PROVIDER: wifProviderResourceName,
    GCP_SERVICE_ACCOUNT: deployerEmail,
    GCP_RUNTIME_SERVICE_ACCOUNT: runtimeEmail,
    GCP_ARTIFACT_REGISTRY_REPO: cfg.artifactRegistryRepo,
    GCP_CLOUD_RUN_SERVICE: cfg.cloudRunService,
    PILATES_WAL_GCS_BUCKET: cfg.walBucketName,
  };

  const commands = [
    {
      id: 'resolve-project-number',
      description: 'Resolve numeric GCP project number',
      binary: 'gcloud',
      args: ['projects', 'describe', cfg.projectId, '--format=value(projectNumber)'],
    },
    {
      id: 'enable-apis',
      description: 'Enable required GCP APIs',
      binary: 'gcloud',
      args: ['services', 'enable', ...REQUIRED_GCP_APIS, `--project=${cfg.projectId}`, '--quiet'],
    },
    {
      id: 'create-deployer-sa',
      description: 'Create Cloud Run deployer service account',
      binary: 'gcloud',
      idempotentCheckArgs: [
        'iam',
        'service-accounts',
        'describe',
        deployerEmail,
        `--project=${cfg.projectId}`,
        '--format=value(email)',
      ],
      args: [
        'iam',
        'service-accounts',
        'create',
        cfg.deployerServiceAccountId,
        `--project=${cfg.projectId}`,
        `--display-name=${serviceAccounts[0].displayName}`,
        `--description=${serviceAccounts[0].description}`,
        '--quiet',
      ],
    },
    {
      id: 'create-runtime-sa',
      description: 'Create Cloud Run runtime service account',
      binary: 'gcloud',
      idempotentCheckArgs: [
        'iam',
        'service-accounts',
        'describe',
        runtimeEmail,
        `--project=${cfg.projectId}`,
        '--format=value(email)',
      ],
      args: [
        'iam',
        'service-accounts',
        'create',
        cfg.runtimeServiceAccountId,
        `--project=${cfg.projectId}`,
        `--display-name=${serviceAccounts[1].displayName}`,
        `--description=${serviceAccounts[1].description}`,
        '--quiet',
      ],
    },
    {
      id: 'create-artifact-registry',
      description: 'Create Artifact Registry Docker repository',
      binary: 'gcloud',
      idempotentCheckArgs: [
        'artifacts',
        'repositories',
        'describe',
        cfg.artifactRegistryRepo,
        `--project=${cfg.projectId}`,
        `--location=${cfg.region}`,
        '--format=value(name)',
      ],
      args: [
        'artifacts',
        'repositories',
        'create',
        cfg.artifactRegistryRepo,
        `--project=${cfg.projectId}`,
        `--location=${cfg.region}`,
        '--repository-format=docker',
        '--description=Pilates Flow Cloud Run container images',
        '--quiet',
      ],
    },
    ...projectIamBindings.map((binding) => ({
      id: `bind-project-iam-${binding.role.replace('roles/', '').replace(/\./g, '-')}`,
      description: `Grant ${binding.role} to deployer service account`,
      binary: 'gcloud',
      args: [
        'projects',
        'add-iam-policy-binding',
        cfg.projectId,
        `--member=${binding.member}`,
        `--role=${binding.role}`,
        '--condition=None',
        '--quiet',
      ],
    })),
    {
      id: 'bind-deployer-act-as-runtime',
      description: 'Allow deployer service account to actAs runtime service account only',
      binary: 'gcloud',
      args: [
        'iam',
        'service-accounts',
        'add-iam-policy-binding',
        runtimeEmail,
        `--project=${cfg.projectId}`,
        `--member=serviceAccount:${deployerEmail}`,
        '--role=roles/iam.serviceAccountUser',
        '--condition=None',
        '--quiet',
      ],
    },
    {
      id: 'create-wal-bucket',
      description: 'Create hardened WAL Cloud Storage bucket',
      binary: 'gcloud',
      idempotentCheckArgs: [
        'storage',
        'buckets',
        'describe',
        bucketUri,
        `--project=${cfg.projectId}`,
        '--format=value(name)',
      ],
      args: [
        'storage',
        'buckets',
        'create',
        bucketUri,
        `--project=${cfg.projectId}`,
        `--location=${cfg.region}`,
        '--default-storage-class=STANDARD',
        '--uniform-bucket-level-access',
        '--public-access-prevention',
        '--quiet',
      ],
    },
    {
      id: 'bind-wal-bucket-runtime-iam',
      description: 'Grant bucket-scoped roles/storage.objectAdmin to runtime service account',
      binary: 'gcloud',
      args: [
        'storage',
        'buckets',
        'add-iam-policy-binding',
        bucketUri,
        `--project=${cfg.projectId}`,
        `--member=serviceAccount:${runtimeEmail}`,
        '--role=roles/storage.objectAdmin',
        '--quiet',
      ],
    },
    {
      id: 'create-wif-pool',
      description: 'Create GitHub Actions Workload Identity Pool',
      binary: 'gcloud',
      idempotentCheckArgs: [
        'iam',
        'workload-identity-pools',
        'describe',
        cfg.workloadIdentityPoolId,
        `--project=${cfg.projectId}`,
        '--location=global',
        '--format=value(name)',
      ],
      args: [
        'iam',
        'workload-identity-pools',
        'create',
        cfg.workloadIdentityPoolId,
        `--project=${cfg.projectId}`,
        '--location=global',
        `--display-name=${wifPoolSpec.displayName}`,
        `--description=${wifPoolSpec.description}`,
        '--quiet',
      ],
    },
    {
      id: 'create-wif-oidc-provider',
      description: 'Create repository-locked GitHub OIDC Workload Identity Provider',
      binary: 'gcloud',
      idempotentCheckArgs: [
        'iam',
        'workload-identity-pools',
        'providers',
        'describe',
        cfg.workloadIdentityProviderId,
        `--project=${cfg.projectId}`,
        '--location=global',
        `--workload-identity-pool=${cfg.workloadIdentityPoolId}`,
        '--format=value(name)',
      ],
      args: [
        'iam',
        'workload-identity-pools',
        'providers',
        'create-oidc',
        cfg.workloadIdentityProviderId,
        `--project=${cfg.projectId}`,
        '--location=global',
        `--workload-identity-pool=${cfg.workloadIdentityPoolId}`,
        `--display-name=${wifProviderSpec.displayName}`,
        `--issuer-uri=${wifProviderSpec.issuerUri}`,
        `--attribute-mapping=${wifProviderSpec.attributeMapping}`,
        `--attribute-condition=${wifProviderSpec.attributeCondition}`,
        '--quiet',
      ],
    },
    {
      id: 'bind-wif-impersonation',
      description: 'Allow only the configured GitHub repository to impersonate deployer SA',
      binary: 'gcloud',
      args: [
        'iam',
        'service-accounts',
        'add-iam-policy-binding',
        deployerEmail,
        `--project=${cfg.projectId}`,
        `--member=${wifImpersonationBinding.member}`,
        `--role=${wifImpersonationBinding.role}`,
        '--condition=None',
        '--quiet',
      ],
    },
  ];

  if (cfg.syncGithub) {
    commands.push(
      {
        id: 'sync-gh-secret-wif-provider',
        description: 'Sync GCP_WORKLOAD_IDENTITY_PROVIDER secret via stdin',
        binary: 'gh',
        args: ['secret', 'set', 'GCP_WORKLOAD_IDENTITY_PROVIDER', '--repo', cfg.githubRepo],
        stdin: githubActionsOutputs.GCP_WORKLOAD_IDENTITY_PROVIDER,
      },
      {
        id: 'sync-gh-secret-service-account',
        description: 'Sync GCP_SERVICE_ACCOUNT secret via stdin',
        binary: 'gh',
        args: ['secret', 'set', 'GCP_SERVICE_ACCOUNT', '--repo', cfg.githubRepo],
        stdin: githubActionsOutputs.GCP_SERVICE_ACCOUNT,
      },
      {
        id: 'sync-gh-variable-wal-bucket',
        description: 'Sync PILATES_WAL_GCS_BUCKET variable via stdin',
        binary: 'gh',
        args: ['variable', 'set', 'PILATES_WAL_GCS_BUCKET', '--repo', cfg.githubRepo],
        stdin: githubActionsOutputs.PILATES_WAL_GCS_BUCKET,
      },
    );
  }

  return deepFreeze({
    config: cfg,
    apis: [...REQUIRED_GCP_APIS],
    serviceAccounts,
    projectIamBindings,
    bucketSpec,
    bucketIamBindings,
    wifPoolSpec,
    wifProviderSpec,
    wifImpersonationBinding,
    githubActionsOutputs,
    commands,
  });
}

function defaultExecProbe(binary, args = ['--version']) {
  try {
    const result = spawnSync(binary, [...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: false,
      timeout: 5_000,
    });
    return result.status === 0 && !result.error;
  } catch {
    return false;
  }
}

export function inspectBootstrapDoctor(
  config = DEFAULT_BOOTSTRAP_CONFIG,
  execProbe = defaultExecProbe,
) {
  const cfg = normalizeBootstrapConfig(config);
  if (typeof execProbe !== 'function') {
    throw new TypeError('inspectBootstrapDoctor expected execProbe to be a function.');
  }

  const probeSafely = (binary) => {
    try {
      return Boolean(execProbe(binary, ['--version']));
    } catch {
      return false;
    }
  };

  const gcloudAvailable = probeSafely('gcloud');
  const ghAvailable = probeSafely('gh');
  const missingTools = [];
  if (!gcloudAvailable) {
    missingTools.push('gcloud');
  }
  if (!ghAvailable) {
    missingTools.push('gh');
  }

  const toolStatusText = `gcloud=${gcloudAvailable ? 'available' : 'missing'}, gh=${ghAvailable ? 'available' : 'missing'}`;
  const guidance =
    missingTools.length === 0
      ? 'ready for --apply'
      : `offline config verified; install ${missingTools.join(' & ')} before --apply`;

  return deepFreeze({
    ok: true,
    projectId: cfg.projectId,
    region: cfg.region,
    githubRepo: cfg.githubRepo,
    walBucketName: cfg.walBucketName,
    tools: {
      gcloud: gcloudAvailable,
      gh: ghAvailable,
    },
    summary: `[gcp-wif-wal:doctor] OK (${cfg.projectId} -> ${cfg.githubRepo} -> gs://${cfg.walBucketName}) [${toolStatusText}; ${guidance}]`,
  });
}

function defaultCommandRunner(invocation) {
  const result = spawnSync(invocation.binary, [...invocation.args], {
    input: invocation.input,
    encoding: 'utf8',
    stdio: [invocation.input !== undefined ? 'pipe' : 'ignore', 'pipe', 'pipe'],
    shell: false,
    timeout: 120_000,
  });
  return {
    status: typeof result.status === 'number' ? result.status : 1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? (result.error ? String(result.error.message || result.error) : ''),
  };
}

export function executeBootstrap(
  config = DEFAULT_BOOTSTRAP_CONFIG,
  runner = defaultCommandRunner,
) {
  const cfg = normalizeBootstrapConfig(config);
  if (typeof runner !== 'function') {
    throw new TypeError('executeBootstrap expected runner to be a function.');
  }

  if (cfg.mode === 'doctor') {
    const doctor = inspectBootstrapDoctor(cfg);
    const plan = buildBootstrapPlan(cfg);
    return deepFreeze({
      mode: 'doctor',
      doctor,
      plan,
      executedCommands: [],
    });
  }

  if (cfg.mode === 'plan') {
    const plan = buildBootstrapPlan(cfg);
    return deepFreeze({
      mode: 'plan',
      plan,
      executedCommands: [],
    });
  }

  const initialPlan = buildBootstrapPlan(cfg);
  const resolveCmd = initialPlan.commands[0];
  const projectNumRes = runner({
    id: resolveCmd.id,
    binary: resolveCmd.binary,
    args: [...resolveCmd.args],
  });
  if (projectNumRes.status !== 0) {
    throw new Error(
      `Failed to resolve GCP project number for "${cfg.projectId}": ${(projectNumRes.stderr || '').trim()}`,
    );
  }

  const projectNumber = String(projectNumRes.stdout ?? '').trim();
  if (!/^\d+$/.test(projectNumber)) {
    throw new Error(
      `Resolved invalid numeric projectNumber "${projectNumber}" for project "${cfg.projectId}".`,
    );
  }

  const resolvedPlan = buildBootstrapPlan(cfg, projectNumber);
  const executedCommands = [
    {
      id: resolveCmd.id,
      binary: resolveCmd.binary,
      args: [...resolveCmd.args],
      skippedExisting: false,
      usedStdin: false,
    },
  ];

  for (const cmd of resolvedPlan.commands.slice(1)) {
    if (Array.isArray(cmd.idempotentCheckArgs) && cmd.idempotentCheckArgs.length > 0) {
      const checkRes = runner({
        id: `${cmd.id}:check`,
        binary: cmd.binary,
        args: [...cmd.idempotentCheckArgs],
        checkOnly: true,
      });
      if (checkRes.status === 0) {
        executedCommands.push({
          id: cmd.id,
          binary: cmd.binary,
          args: [...cmd.args],
          skippedExisting: true,
          usedStdin: false,
        });
        continue;
      }
    }

    const applyRes = runner({
      id: cmd.id,
      binary: cmd.binary,
      args: [...cmd.args],
      ...(cmd.stdin !== undefined ? { input: cmd.stdin } : {}),
    });
    if (applyRes.status !== 0) {
      throw new Error(
        `Bootstrap step "${cmd.id}" failed (${cmd.binary}): ${(applyRes.stderr || '').trim()}`,
      );
    }
    executedCommands.push({
      id: cmd.id,
      binary: cmd.binary,
      args: [...cmd.args],
      skippedExisting: false,
      usedStdin: cmd.stdin !== undefined,
    });
  }

  return deepFreeze({
    mode: 'apply',
    projectNumber,
    plan: resolvedPlan,
    executedCommands,
  });
}

function isDirectCliExecution(metaUrl, argv1) {
  if (!argv1 || typeof argv1 !== 'string') {
    return false;
  }
  try {
    const scriptReal = fs.realpathSync(fileURLToPath(metaUrl));
    const entryReal = fs.realpathSync(path.resolve(argv1));
    return scriptReal === entryReal;
  } catch {
    return false;
  }
}

export function runBootstrapCli(argv = process.argv.slice(2), io = console) {
  const cfg = parseBootstrapArgs(argv);
  if (cfg.mode === 'doctor') {
    const doc = inspectBootstrapDoctor(cfg);
    io.log(doc.summary);
    return 0;
  }
  if (cfg.mode === 'plan') {
    const plan = buildBootstrapPlan(cfg);
    io.log(
      `[gcp-wif-wal:plan] Project=${cfg.projectId} Region=${cfg.region} Repo=${cfg.githubRepo} Bucket=gs://${cfg.walBucketName}`,
    );
    for (const cmd of plan.commands) {
      io.log(`  - [${cmd.id}] ${cmd.binary} ${cmd.args.join(' ')}`);
    }
    io.log('[gcp-wif-wal:plan] Pass --apply (and optional --sync-github) to execute.');
    return 0;
  }
  const outcome = executeBootstrap(cfg);
  io.log(
    `[gcp-wif-wal:apply] Completed ${outcome.executedCommands.length} steps for project #${outcome.projectNumber}.`,
  );
  io.log(
    `  GCP_WORKLOAD_IDENTITY_PROVIDER=${outcome.plan.githubActionsOutputs.GCP_WORKLOAD_IDENTITY_PROVIDER}`,
  );
  io.log(`  GCP_SERVICE_ACCOUNT=${outcome.plan.githubActionsOutputs.GCP_SERVICE_ACCOUNT}`);
  io.log(`  PILATES_WAL_GCS_BUCKET=${outcome.plan.githubActionsOutputs.PILATES_WAL_GCS_BUCKET}`);
  return 0;
}

if (isDirectCliExecution(import.meta.url, process.argv[1])) {
  try {
    process.exitCode = runBootstrapCli(process.argv.slice(2));
  } catch (err) {
    console.error(`[gcp-wif-wal:error] ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  }
}
