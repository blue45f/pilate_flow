import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_BOOTSTRAP_CONFIG,
  buildBootstrapPlan,
  executeBootstrap,
  inspectBootstrapDoctor,
  parseBootstrapArgs,
} from './bootstrap-gcp-wif-and-wal.mjs';

test('parseBootstrapArgs defaults to canonical deskcloud-fleet-auth non-mutating plan mode and rejects invalid inputs', () => {
  const cfg = parseBootstrapArgs([]);
  assert.equal(cfg.mode, 'plan');
  assert.equal(cfg.projectId, 'deskcloud-fleet-auth');
  assert.equal(cfg.region, 'asia-northeast3');
  assert.equal(cfg.githubRepo, 'blue45f/pilate_flow');
  assert.equal(cfg.walBucketName, 'deskcloud-fleet-auth-pilates-wal');
  assert.equal(cfg.syncGithub, false);

  assert.throws(() => parseBootstrapArgs(['--unknown-flag']), /Unknown CLI flag/);
  assert.throws(() => parseBootstrapArgs(['--apply', '--doctor']), /Conflicting mode flags/);
  assert.throws(() => parseBootstrapArgs(['--github-repo', 'not-a-slug']), /Invalid githubRepo/);
  assert.throws(
    () => parseBootstrapArgs(['--wal-bucket', 'bad;bucket$name']),
    /shell metacharacters/,
  );
});

test('buildBootstrapPlan locks GitHub OIDC attribute-condition and principalSet strictly to blue45f/pilate_flow', () => {
  const plan = buildBootstrapPlan(DEFAULT_BOOTSTRAP_CONFIG, '987654321012');
  assert.equal(
    plan.wifProviderSpec.attributeCondition,
    "assertion.repository=='blue45f/pilate_flow'",
  );
  assert.equal(
    plan.wifImpersonationBinding.member,
    'principalSet://iam.googleapis.com/projects/987654321012/locations/global/workloadIdentityPools/github-actions-pool/attribute.repository/blue45f/pilate_flow',
  );
  assert.equal(plan.wifImpersonationBinding.role, 'roles/iam.workloadIdentityUser');
});

test('buildBootstrapPlan scopes roles/storage.objectAdmin strictly to WAL bucket with uniform access and public prevention', () => {
  const plan = buildBootstrapPlan();
  assert.equal(plan.bucketSpec.uniformBucketLevelAccess, true);
  assert.equal(plan.bucketSpec.publicAccessPrevention, 'enforced');
  assert.deepEqual(plan.bucketIamBindings, [
    {
      bucketName: 'deskcloud-fleet-auth-pilates-wal',
      bucketUri: 'gs://deskcloud-fleet-auth-pilates-wal',
      member: 'serviceAccount:pilates-rust-runtime@deskcloud-fleet-auth.iam.gserviceaccount.com',
      role: 'roles/storage.objectAdmin',
    },
  ]);
  // Project-level IAM must NOT grant project-wide storage admin
  assert.equal(
    plan.projectIamBindings.some((b) => b.role.includes('storage')),
    false,
  );
});

test('inspectBootstrapDoctor succeeds offline even when gcloud and gh binaries are absent', () => {
  const report = inspectBootstrapDoctor(DEFAULT_BOOTSTRAP_CONFIG, () => false);
  assert.equal(report.ok, true);
  assert.equal(report.tools.gcloud, false);
  assert.equal(report.tools.gh, false);
  assert.match(report.summary, /offline config verified/);
});

test('executeBootstrap in plan and doctor modes executes 0 mutating commands', () => {
  let called = 0;
  const runner = () => {
    called += 1;
    return { status: 0, stdout: '', stderr: '' };
  };
  const planRes = executeBootstrap({ mode: 'plan' }, runner);
  assert.equal(planRes.executedCommands.length, 0);
  assert.equal(called, 0);

  const docRes = executeBootstrap({ mode: 'doctor' }, runner);
  assert.equal(docRes.executedCommands.length, 0);
  assert.equal(called, 0);
});

test('executeBootstrap in apply mode skips already-existing resources idempotently', () => {
  const calls = [];
  const res = executeBootstrap({ mode: 'apply', syncGithub: false }, (inv) => {
    calls.push(inv);
    if (inv.id === 'resolve-project-number') {
      return { status: 0, stdout: '112233445566\n', stderr: '' };
    }
    if (inv.checkOnly) {
      // Simulate every checkable resource already existing
      return { status: 0, stdout: 'exists\n', stderr: '' };
    }
    return { status: 0, stdout: 'ok\n', stderr: '' };
  });

  assert.equal(res.projectNumber, '112233445566');
  const skipped = res.executedCommands.filter((c) => c.skippedExisting);
  assert.equal(skipped.length, 6);
  // None of the `create` commands were invoked when `describe` returned 0
  assert.equal(
    calls.some((c) => !c.checkOnly && c.args.includes('create')),
    false,
  );
});

test('executeBootstrap with syncGithub passes WIF provider, SA email, and WAL bucket strictly via stdin and never on argv', () => {
  const ghInvocations = [];
  const res = executeBootstrap({ mode: 'apply', syncGithub: true }, (inv) => {
    if (inv.binary === 'gh') {
      ghInvocations.push(inv);
    }
    if (inv.id === 'resolve-project-number') {
      return { status: 0, stdout: '556677889900\n', stderr: '' };
    }
    if (inv.checkOnly) {
      return { status: 1, stdout: '', stderr: 'not found' };
    }
    return { status: 0, stdout: 'created\n', stderr: '' };
  });

  assert.equal(ghInvocations.length, 3);
  for (const inv of ghInvocations) {
    assert.equal(typeof inv.input, 'string');
    assert.ok(inv.input.length > 0);
    // The value passed on stdin MUST NOT appear anywhere in CLI args
    assert.equal(inv.args.includes(inv.input), false);
    assert.equal(
      inv.args.some((arg) => arg.includes('workloadIdentityPools') || arg.includes('gserviceaccount')),
      false,
    );
  }
  assert.equal(
    res.plan.githubActionsOutputs.GCP_WORKLOAD_IDENTITY_PROVIDER,
    'projects/556677889900/locations/global/workloadIdentityPools/github-actions-pool/providers/github-oidc',
  );
});
