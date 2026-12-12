export interface CanonicalCloudRunConfig {
  readonly projectId: string;
  readonly hostingSite: string;
  readonly serviceId: string;
  readonly region: string;
  readonly artifactRepo: string;
  readonly port: number;
  readonly walPath: string;
}

export interface RustCloudRunReadinessChecks {
  readonly dockerfileExists: boolean;
  readonly dockerfileNonRoot: boolean;
  readonly dockerfilePort8080: boolean;
  readonly cloudBuildYamlExists: boolean;
  readonly rustServerCargoExists: boolean;
  readonly firebaseRewriteConfigured: boolean;
  readonly firebaseRewriteBeforeSpaFallback: boolean;
  readonly firebaseApiNoStoreHeader: boolean;
  readonly firebaseImmutableAssetsPreserved: boolean;
  readonly firebaseNoCacheShellPreserved: boolean;
  readonly gcloudCliInstalled: boolean;
  readonly firebaseCliInstalled: boolean;
}

export interface RustCloudRunReadinessReport {
  readonly ok: boolean;
  readonly config: CanonicalCloudRunConfig;
  readonly checks: RustCloudRunReadinessChecks;
  readonly issues: string[];
}

export interface RustCloudRunPipelineOptions {
  readonly projectId?: string;
  readonly hostingSite?: string;
  readonly serviceId?: string;
  readonly region?: string;
  readonly artifactRepo?: string;
  readonly imageTag?: string;
  readonly skipHosting?: boolean;
}

export interface RustCloudRunPipelinePlan {
  readonly projectId: string;
  readonly hostingSite: string;
  readonly serviceId: string;
  readonly region: string;
  readonly artifactRepo: string;
  readonly imageTag: string;
  readonly imageUri: string;
  readonly commands: string[][];
}

export const CANONICAL_CLOUD_RUN_CONFIG: CanonicalCloudRunConfig;
export function formatShellCommand(cmd: readonly string[]): string;
export function resolveGitShortSha(cwd?: string): string;
export function inspectRustCloudRunReadiness(rootDir?: string): RustCloudRunReadinessReport;
export function buildRustCloudRunPipeline(
  options?: RustCloudRunPipelineOptions,
): RustCloudRunPipelinePlan;
