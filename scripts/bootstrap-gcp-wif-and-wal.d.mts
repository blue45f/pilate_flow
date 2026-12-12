export type BootstrapMode = 'plan' | 'doctor' | 'apply';

export interface BootstrapConfig {
  readonly mode: BootstrapMode;
  readonly syncGithub: boolean;
  readonly projectId: string;
  readonly region: string;
  readonly githubRepo: string;
  readonly workloadIdentityPoolId: string;
  readonly workloadIdentityProviderId: string;
  readonly deployerServiceAccountId: string;
  readonly runtimeServiceAccountId: string;
  readonly artifactRegistryRepo: string;
  readonly walBucketName: string;
  readonly cloudRunService: string;
}

export interface BootstrapCommandSpec {
  readonly id: string;
  readonly description: string;
  readonly binary: 'gcloud' | 'gh';
  readonly args: readonly string[];
  readonly idempotentCheckArgs?: readonly string[];
  readonly stdin?: string;
}

export interface BootstrapPlan {
  readonly config: BootstrapConfig;
  readonly apis: readonly string[];
  readonly bucketSpec: {
    readonly name: string;
    readonly uri: string;
    readonly location: string;
    readonly storageClass: string;
    readonly uniformBucketLevelAccess: boolean;
    readonly publicAccessPrevention: string;
    readonly cliFlags: readonly string[];
  };
  readonly bucketIamBindings: readonly {
    readonly bucketName: string;
    readonly bucketUri: string;
    readonly member: string;
    readonly role: string;
  }[];
  readonly wifProviderSpec: {
    readonly providerId: string;
    readonly poolId: string;
    readonly location: string;
    readonly displayName: string;
    readonly issuerUri: string;
    readonly attributeMapping: string;
    readonly attributeCondition: string;
    readonly resourceName: string;
  };
  readonly wifImpersonationBinding: {
    readonly serviceAccountEmail: string;
    readonly role: string;
    readonly member: string;
  };
  readonly githubActionsOutputs: Readonly<Record<string, string>>;
  readonly commands: readonly BootstrapCommandSpec[];
}

export interface BootstrapDoctorReport {
  readonly ok: boolean;
  readonly projectId: string;
  readonly region: string;
  readonly githubRepo: string;
  readonly walBucketName: string;
  readonly tools: {
    readonly gcloud: boolean;
    readonly gh: boolean;
  };
  readonly summary: string;
}

export interface CommandRunnerInvocation {
  readonly id: string;
  readonly binary: string;
  readonly args: readonly string[];
  readonly input?: string;
  readonly checkOnly?: boolean;
}

export interface CommandRunnerResult {
  readonly status: number;
  readonly stdout: string;
  readonly stderr: string;
}

export const REQUIRED_GCP_APIS: readonly string[];
export const DEFAULT_BOOTSTRAP_CONFIG: BootstrapConfig;

export function parseBootstrapArgs(argv?: readonly string[]): BootstrapConfig;
export function buildBootstrapPlan(
  config?: Partial<BootstrapConfig>,
  projectNumberPlaceholder?: string,
): BootstrapPlan;
export function inspectBootstrapDoctor(
  config?: Partial<BootstrapConfig>,
  execProbe?: (binary: string, args?: readonly string[]) => boolean,
): BootstrapDoctorReport;
export function executeBootstrap(
  config?: Partial<BootstrapConfig>,
  runner?: (invocation: CommandRunnerInvocation) => CommandRunnerResult,
): {
  readonly mode: BootstrapMode;
  readonly projectNumber?: string;
  readonly doctor?: BootstrapDoctorReport;
  readonly plan: BootstrapPlan;
  readonly executedCommands: readonly {
    readonly id: string;
    readonly binary: string;
    readonly args: readonly string[];
    readonly skippedExisting: boolean;
    readonly usedStdin: boolean;
  }[];
};
export function runBootstrapCli(
  argv?: readonly string[],
  io?: Pick<Console, 'log' | 'error'>,
): number;
