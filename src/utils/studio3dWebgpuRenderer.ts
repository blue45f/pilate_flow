/**
 * Zero-dependency Hardware WebGPU Studio PBR / SSS / Fresnel Rim Renderer
 * (Priority 1 backend for Pilates Flow Atelier realtime 3D viewport).
 *
 * Rendering Priority Pipeline:
 *   1. WebGPU (`navigator.gpu` + WGSL PBR/SSS/Rim + 4x MSAA + `depth24plus`)
 *   2. WebGL2 (`Studio3DWebGL2Renderer`) — fallback for browsers without WebGPU
 *   3. Canvas 2D — safe fallback for jsdom/headless tests & software-only devices
 *
 * Declares minimal self-contained WebGPU TypeScript interfaces so `@webgpu/types`
 * is not required and `tsc --noEmit` / `eslint` remain 0-error clean.
 */

import {
  FLOATS_PER_VERTEX,
  MeshPackerScratch,
  Studio3DWebGL2Renderer,
  packSimdTessellatedBufferDirectToGpuScratch,
  triangulateAndWeldQuads,
  type Studio3DGpuRenderer,
  type Studio3DRenderBackend,
  type StudioGpuUploadMode,
  type StudioQuadFace,
  type StudioWebGLRenderParams,
  type StudioWebGLShaderMode,
} from './studio3dWebgl2Renderer';

// Standard WebGPU bitflag constants (spec-defined values; no global dependency required)
const GPU_BUFFER_USAGE_VERTEX = 0x0020;
const GPU_BUFFER_USAGE_UNIFORM = 0x0040;
const GPU_BUFFER_USAGE_COPY_DST = 0x0008;
const GPU_TEXTURE_USAGE_COPY_SRC = 0x0001;
const GPU_TEXTURE_USAGE_RENDER_ATTACHMENT = 0x0010;

export interface MinimalGPUAdapter {
  requestDevice(descriptor?: Record<string, unknown>): Promise<MinimalGPUDevice>;
}

export interface MinimalGPUDeviceLostInfo {
  readonly reason?: string;
  readonly message?: string;
}

export interface MinimalGPUBuffer {
  destroy(): void;
}

export interface MinimalGPUTextureView {
  readonly label?: string;
}

export interface MinimalGPUTexture {
  createView(): MinimalGPUTextureView;
  destroy(): void;
}

export interface MinimalGPUShaderModule {
  readonly label?: string;
}

export interface MinimalGPUBindGroupLayout {
  readonly label?: string;
}

export interface MinimalGPUBindGroup {
  readonly label?: string;
}

export interface MinimalGPURenderPipeline {
  getBindGroupLayout(index: number): MinimalGPUBindGroupLayout;
}

export interface MinimalGPURenderPassEncoder {
  setPipeline(pipeline: MinimalGPURenderPipeline): void;
  setBindGroup(index: number, bindGroup: MinimalGPUBindGroup): void;
  setVertexBuffer(slot: number, buffer: MinimalGPUBuffer): void;
  draw(vertexCount: number, instanceCount?: number, firstVertex?: number, firstInstance?: number): void;
  end(): void;
}

export interface MinimalGPUCommandBuffer {
  readonly label?: string;
}

export interface MinimalGPUCommandEncoder {
  beginRenderPass(descriptor: Record<string, unknown>): MinimalGPURenderPassEncoder;
  finish(): MinimalGPUCommandBuffer;
}

export interface MinimalGPUQueue {
  writeBuffer(
    buffer: MinimalGPUBuffer,
    bufferOffset: number,
    data: ArrayBufferView,
    dataOffset?: number,
    size?: number,
  ): void;
  submit(commandBuffers: readonly MinimalGPUCommandBuffer[]): void;
}

export interface MinimalGPUDevice {
  readonly queue: MinimalGPUQueue;
  readonly lost?: Promise<MinimalGPUDeviceLostInfo>;
  createShaderModule(descriptor: { readonly code: string; readonly label?: string }): MinimalGPUShaderModule;
  createBuffer(descriptor: {
    readonly size: number;
    readonly usage: number;
    readonly mappedAtCreation?: boolean;
    readonly label?: string;
  }): MinimalGPUBuffer;
  createTexture(descriptor: {
    readonly size: readonly [number, number] | { readonly width: number; readonly height: number };
    readonly sampleCount?: number;
    readonly format: string;
    readonly usage: number;
    readonly label?: string;
  }): MinimalGPUTexture;
  createRenderPipeline(descriptor: Record<string, unknown>): MinimalGPURenderPipeline;
  createBindGroup(descriptor: Record<string, unknown>): MinimalGPUBindGroup;
  createCommandEncoder(descriptor?: Record<string, unknown>): MinimalGPUCommandEncoder;
  destroy(): void;
}

export interface MinimalGPUCanvasContext {
  configure(configuration: {
    readonly device: MinimalGPUDevice;
    readonly format: string;
    readonly alphaMode?: 'opaque' | 'premultiplied';
    readonly usage?: number;
  }): void;
  unconfigure?(): void;
  getCurrentTexture(): MinimalGPUTexture;
}

export interface MinimalNavigatorGPU {
  requestAdapter(options?: { readonly powerPreference?: 'high-performance' | 'low-power' }): Promise<MinimalGPUAdapter | null>;
  getPreferredCanvasFormat?(): string;
}

const SHADER_MODE_TO_F32: Record<StudioWebGLShaderMode, number> = {
  'studio-pbr': 0,
  'biomech-xray': 1,
  'game-arena': 2,
  'clay-wire': 3,
  'matte-sculpt': 4,
  'studio-ultra-aniso-pbr': 5,
};

const NEAR_PLANE = 0.12;
const FAR_PLANE = 24.0;
const MSAA_SAMPLE_COUNT = 4;
const UNIFORM_FLOATS = 28; // 7 x vec4<f32> = 112 bytes (16-byte aligned)

export const STUDIO_3D_WGSL_SHADER = /* wgsl */ `
struct Uniforms {
  camPos: vec4<f32>,
  camFwd: vec4<f32>,
  camRight: vec4<f32>,
  camUp: vec4<f32>,
  proj: vec4<f32>,
  keyDir: vec4<f32>,
  fillDir: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: Uniforms;

struct VertexInput {
  @location(0) pos: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) color: vec3<f32>,
  @location(3) mat: vec4<f32>,
  @location(4) extra: vec3<f32>,
};

struct VertexOutput {
  @builtin(position) clipPos: vec4<f32>,
  @location(0) worldPos: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) color: vec3<f32>,
  @location(3) mat: vec4<f32>,
  @location(4) quadUv: vec2<f32>,
};

@vertex
fn vsMain(in: VertexInput) -> VertexOutput {
  var out: VertexOutput;
  out.worldPos = in.pos;
  out.normal = in.normal;
  out.color = in.color;
  out.mat = in.mat;
  out.quadUv = in.extra.yz;

  let rel = in.pos - u.camPos.xyz;
  let zCam = dot(rel, u.camFwd.xyz);
  let xCam = dot(rel, u.camRight.xyz);
  let yCam = dot(rel, u.camUp.xyz);

  let nearP = u.proj.z;
  let farP = u.proj.w;
  // WebGPU clip-space depth is [0.0, 1.0]
  var clipZ = (farP / (farP - nearP)) * (zCam - nearP);
  clipZ = clipZ + in.extra.x * 0.025 * max(0.0, zCam);

  out.clipPos = vec4<f32>(
    xCam * u.proj.x,
    yCam * u.proj.y - 0.08 * zCam,
    clipZ,
    zCam
  );
  return out;
}

fn dGgx(NdotH: f32, roughness: f32) -> f32 {
  let a = roughness * roughness;
  let a2 = a * a;
  let d = (NdotH * NdotH) * (a2 - 1.0) + 1.0;
  return a2 / max(3.14159265 * d * d, 0.0001);
}

fn dAnisotropicGgx(NdotH: f32, TdotH: f32, BdotH: f32, ax: f32, ay: f32) -> f32 {
  let tx = TdotH / max(ax, 0.02);
  let by = BdotH / max(ay, 0.02);
  let d = tx * tx + by * by + NdotH * NdotH;
  return 1.0 / max(3.14159265 * ax * ay * d * d, 0.0001);
}

fn gSchlickGgx(NdotX: f32, roughness: f32) -> f32 {
  let r = roughness + 1.0;
  let k = (r * r) * 0.125;
  return NdotX / max(NdotX * (1.0 - k) + k, 0.0005);
}

fn fresnelSchlick(cosTheta: f32, F0: vec3<f32>) -> vec3<f32> {
  return F0 + (vec3<f32>(1.0) - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
}

fn ggxSpecular(
  NdotV: f32,
  NdotL: f32,
  NdotH: f32,
  VdotH: f32,
  roughness: f32,
  F0: vec3<f32>,
) -> vec3<f32> {
  if (NdotL <= 0.0001 || NdotV <= 0.0001) {
    return vec3<f32>(0.0);
  }
  let D = dGgx(NdotH, roughness);
  let G = gSchlickGgx(NdotV, roughness) * gSchlickGgx(NdotL, roughness);
  let F = fresnelSchlick(VdotH, F0);
  let denom = max(4.0 * NdotV * NdotL, 0.004);
  return min((D * G * F / denom) * NdotL, vec3<f32>(2.4));
}

fn filmicAgxRolloff(c: vec3<f32>) -> vec3<f32> {
  let x = max(c, vec3<f32>(0.0));
  let luma = dot(x, vec3<f32>(0.2126, 0.7152, 0.0722));
  // Soft AgX-inspired purity attenuation on bright highlights above 0.76
  let shoulder = max(luma - 0.76, 0.0);
  let desat = clamp(shoulder * 0.24, 0.0, 0.28);
  let inset = mix(x, vec3<f32>(luma), desat);
  // C1-smooth ACES/AgX soft-shoulder highlight rolloff preserving midtone calibration
  let knee = vec3<f32>(0.78);
  let head = vec3<f32>(0.22);
  let over = max(inset - knee, vec3<f32>(0.0));
  let rolled = min(inset, knee) + (head * over) / (head + over);
  return clamp(rolled, vec3<f32>(0.0), vec3<f32>(1.0));
}

@fragment
fn fsMain(in: VertexOutput) -> @location(0) vec4<f32> {
  // Compute derivatives unconditionally in uniform control flow for strict WGSL compliance
  let quadFw = max(fwidth(in.quadUv), vec2<f32>(0.0005));

  var N = normalize(in.normal);
  let V = normalize(u.camPos.xyz - in.worldPos);
  if (dot(N, V) < 0.0) {
    N = -N;
  }

  let NdotV = max(0.0, dot(N, V));
  let keyDir = normalize(u.keyDir.xyz);
  let fillDir = normalize(u.fillDir.xyz);
  // Camera-tracked 3/4 overhead studio backlight rim light for sculptural silhouette glow
  let rimDir = normalize(-u.camFwd.xyz * 0.56 + u.camUp.xyz * 0.66 - u.camRight.xyz * 0.44);

  let rawNdl = dot(N, keyDir);
  let diffKey = max(0.0, rawNdl);
  let diffFill = max(0.0, dot(N, fillDir));
  let diffBounce = max(0.0, dot(N, vec3<f32>(0.0, 0.0, -1.0))) * 0.11;

  let shaderMode = i32(floor(u.camPos.w + 0.5));

  // Enhanced vertical + hemisphere contact ambient occlusion (deeper floor contact soft occlusion in mode 5)
  let zPos = max(0.0, in.worldPos.z);
  let floorAo = mix(select(0.76, 0.64, shaderMode == 5), 1.0, smoothstep(0.0, 0.28, zPos));
  let hemiAo = mix(0.84, 1.0, clamp(N.z * 0.5 + 0.5, 0.0, 1.0));
  let underContact = 1.0 - (1.0 - smoothstep(0.0, 0.32, zPos)) * max(0.0, -N.z) * select(0.22, 0.34, shaderMode == 5);
  let ao = clamp(floorAo * hemiAo * underContact, select(0.62, 0.54, shaderMode == 5), 1.0);

  let H = normalize(keyDir + V);
  let NdotH = max(0.0, dot(N, H));
  let VdotH = max(0.0, dot(V, H));
  let fillH = normalize(fillDir + V);
  let fillNdotH = max(0.0, dot(N, fillH));
  let fillVdotH = max(0.0, dot(V, fillH));

  var alpha = clamp(in.mat.x, 0.0, 1.0);
  let role = i32(floor(in.mat.y + 0.5));
  let specW = in.mat.z;
  let emissive = max(0.0, in.mat.w);
  let emissiveLift = emissive * 0.24;
  let bodyEmissiveLift = emissive * 0.08;

  let base = in.color;
  let keyTint = vec3<f32>(1.03, 0.99, 0.94);
  let fillTint = vec3<f32>(0.91, 0.95, 1.00);
  let bounceTint = vec3<f32>(0.98, 0.94, 0.87);

  var col: vec3<f32>;

  if (role == 10) {
    // Ground-plane Contact Soft Shadow receiver (key-light-shifted elliptical umbra + penumbra)
    let uvCentered = (in.quadUv - vec2<f32>(0.5)) * 2.0;
    let lightShift = -keyDir.xy * 0.14;
    let pUmbra = (uvCentered - lightShift * 0.45) * vec2<f32>(1.04, 1.28);
    let pPenumbra = (uvCentered - lightShift) * vec2<f32>(0.88, 1.06);
    let umbra = (1.0 - smoothstep(0.12, 0.68, length(pUmbra))) * 0.62;
    let penumbra = (1.0 - smoothstep(0.24, 0.98, length(pPenumbra))) * 0.38;
    let shadowMask = clamp(umbra + penumbra, 0.0, 1.0);
    col = base;
    alpha = clamp(alpha * shadowMask * select(1.0, 1.18, shaderMode == 5), 0.0, 0.52);
  } else if (role == 9) {
    // Physical 3D springs, ropes & piping ribbons with GGX glint
    let ribSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.28, vec3<f32>(0.08)).x;
    let ribShade = 0.76 + diffKey * 0.24 + ribSpec * 0.85;
    col = base * ribShade * mix(0.88, 1.0, ao);
  } else if (shaderMode == 4) {
    // Zero-texture Matte Architectural Porcelain-Clay Sculpture (zero wireframe noise, pure form & shadow)
    let wrapKey = clamp((rawNdl + 0.34) / 1.34, 0.0, 1.0);
    let fresnel = pow(max(0.0, 1.0 - NdotV), 2.6);
    let backMask = smoothstep(-0.20, 0.85, dot(N, rimDir) * 0.68 + 0.32);
    let rimCol = vec3<f32>(0.99, 0.96, 0.90) * fresnel * (0.14 + 0.22 * backMask);
    let softSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.58, vec3<f32>(0.028)) * 0.55;
    let diffuse = (vec3<f32>(0.46)
      + wrapKey * 0.44 * keyTint
      + diffFill * 0.22 * fillTint
      + diffBounce * bounceTint
      + vec3<f32>(bodyEmissiveLift)) * ao;
    col = base * diffuse + rimCol + softSpec;
  } else if (shaderMode == 3) {
    // Clay-wire sculptural mode with GGX sheen & anti-aliased quad edges
    let rim = pow(max(0.0, 1.0 - NdotV), 2.5) * 0.20;
    let spec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.44, vec3<f32>(0.04)) * max(0.5, specW * 3.0);
    let shade = (0.46 + diffKey * 0.42 + diffFill * 0.22 + diffBounce + rim) * ao;
    col = base * shade + spec;

    let edgeDist = min(in.quadUv, vec2<f32>(1.0) - in.quadUv);
    let edgeAlpha = vec2<f32>(1.0) - smoothstep(vec2<f32>(0.0), quadFw * 1.15, edgeDist);
    let wire = max(edgeAlpha.x, edgeAlpha.y) * 0.22;
    col = mix(col, vec3<f32>(0.16, 0.23, 0.20), wire);
  } else if (shaderMode == 1) {
    // Biomech X-Ray holographic mode
    let rim = pow(max(0.0, 1.0 - NdotV), 2.1);
    let shade = (0.42 + diffKey * 0.36 + diffFill * 0.20 + emissiveLift) * ao;
    let holoSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.34, vec3<f32>(0.06)) * max(0.4, specW * 2.4);
    col = base * shade
      + vec3<f32>(0.32, 0.92, 0.74) * rim * 0.52
      + holoSpec;
    alpha = clamp(alpha + rim * 0.28, 0.18, 0.96);
  } else if (role == 1) {
    // Porcelain-Peach Skin with Dual-Lobe Subsurface Scattering Wrap, Soft GGX Dermal Micro-Sheen & Champagne Rim
    let wrapKey = clamp((rawNdl + 0.46) / 1.46, 0.0, 1.0);
    let wrapFill = clamp((dot(N, fillDir) + 0.36) / 1.36, 0.0, 1.0);
    let sssShift = (rawNdl + 0.08) * 2.35;
    let scatterBand = exp(-(sssShift * sssShift));
    let sssGlow = vec3<f32>(0.98, 0.48, 0.36) * scatterBand * 0.145;
    let fresnel = fresnelSchlick(NdotV, vec3<f32>(0.028)).x;
    let backMask = smoothstep(-0.22, 0.85, dot(N, rimDir) * 0.68 + 0.32);
    let rimCol = vec3<f32>(1.00, 0.94, 0.87) * (fresnel * 0.34 + pow(max(0.0, 1.0 - NdotV), 2.8) * 0.10) * (0.45 + 0.85 * backMask);
    let dermalSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.44, vec3<f32>(0.032)) * (0.65 + min(specW, 0.18) * 3.2)
      + ggxSpecular(NdotV, diffFill, fillNdotH, fillVdotH, 0.52, vec3<f32>(0.026)) * 0.35;
    let diffuse = (vec3<f32>(0.44)
      + wrapKey * 0.47 * keyTint
      + wrapFill * 0.21 * fillTint
      + diffBounce * bounceTint
      + vec3<f32>(bodyEmissiveLift)) * ao;
    col = base * diffuse + base * sssGlow + rimCol + vec3<f32>(1.00, 0.96, 0.92) * dermalSpec;
  } else if (role == 2) {
    // Silky Espresso Hair with Dual-Band Anisotropic GGX Microfacet Sheen & Crisp Champagne Rim Light
    let fresnel = fresnelSchlick(NdotV, vec3<f32>(0.046)).x;
    let backMask = smoothstep(-0.25, 0.88, dot(N, rimDir) * 0.72 + 0.28);
    let shiftN1 = normalize(N + u.camUp.xyz * 0.14);
    let shiftN2 = normalize(N - u.camUp.xyz * 0.10);
    let primarySilk = dGgx(max(0.0, dot(shiftN1, H)), 0.25) * fresnel * diffKey * 0.24;
    let secondarySilk = dGgx(max(0.0, dot(shiftN2, H)), 0.44) * fresnel * diffKey * 0.34;
    let fillSilk = dGgx(max(0.0, dot(shiftN1, fillH)), 0.30) * fresnel * diffFill * 0.12;
    let diffuse = (vec3<f32>(0.40)
      + diffKey * 0.44 * keyTint
      + diffFill * 0.21 * fillTint
      + diffBounce * bounceTint) * ao;
    let silkHighlight = vec3<f32>(0.95, 0.83, 0.73) * min(primarySilk + fillSilk, 0.55)
      + vec3<f32>(0.72, 0.48, 0.34) * min(secondarySilk, 0.36);
    let hairRim = vec3<f32>(0.98, 0.90, 0.80) * pow(max(0.0, 1.0 - NdotV), 2.4) * (0.16 + 0.34 * backMask);
    col = base * diffuse + silkHighlight + hairRim;
  } else if (role == 3) {
    // Matte Botanical Velvet Athleisure Fabric (velvet Fresnel sheen + subtle woven GGX micro-spec)
    let fresnel = pow(max(0.0, 1.0 - NdotV), 2.75);
    let backMask = smoothstep(-0.20, 0.85, dot(N, rimDir) * 0.65 + 0.35);
    let velvetSheen = mix(base, vec3<f32>(0.84, 0.89, 0.85), 0.42) * fresnel * (0.18 + 0.18 * backMask);
    let microSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.78, vec3<f32>(0.025)) * 0.85;
    let diffuse = (vec3<f32>(0.45)
      + diffKey * 0.43 * keyTint
      + diffFill * 0.22 * fillTint
      + diffBounce * bounceTint
      + vec3<f32>(bodyEmissiveLift)) * ao;
    col = base * diffuse + velvetSheen + vec3<f32>(0.88, 0.90, 0.88) * microSpec;
  } else if (role == 4) {
    // Satin European White-Oak Wood with ultra-clean minimal grain (0.008) & dual-lobe GGX satin
    let grainWave = sin(in.worldPos.x * 24.0 + in.worldPos.y * 7.5);
    let grain = 1.0 + 0.008 * grainWave;
    let coatRim = fresnelSchlick(NdotV, vec3<f32>(0.04)).x * 0.16;
    let baseSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.38, vec3<f32>(0.042)) * (0.95 + specW * 1.2);
    let coatSpec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.20, vec3<f32>(0.048)) * 0.32;
    let diffuse = (vec3<f32>(0.45)
      + diffKey * 0.44 * keyTint
      + diffFill * 0.21 * fillTint
      + diffBounce * bounceTint
      + vec3<f32>(coatRim + emissiveLift)) * ao * grain;
    col = base * diffuse + vec3<f32>(0.99, 0.96, 0.90) * (baseSpec + coatSpec);
  } else if (role == 5) {
    // Supple Sage Leather Upholstery with GGX microfacet satin sheen
    let edgeCatch = fresnelSchlick(NdotV, vec3<f32>(0.04)).x * 0.22;
    let spec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.44, vec3<f32>(0.042)) * (0.90 + min(specW, 0.28) * 1.4);
    let diffuse = (vec3<f32>(0.45)
      + diffKey * 0.42 * keyTint
      + diffFill * 0.21 * fillTint
      + diffBounce * bounceTint
      + vec3<f32>(emissiveLift)) * ao;
    col = base * diffuse + vec3<f32>(0.68, 0.74, 0.69) * edgeCatch + vec3<f32>(0.94, 0.95, 0.92) * spec;
  } else if (role == 6 || role == 7) {
    // Brushed Chrome (6) & Satin Champagne Brass (7) with Conductor GGX + Ward-GGX Anisotropic Coil Highlight
    let refl = reflect(-V, N);
    let skyT = clamp(N.z * 0.55 + refl.z * 0.45, -1.0, 1.0);
    let envCol = select(
      mix(vec3<f32>(0.84, 0.82, 0.79), vec3<f32>(0.54, 0.52, 0.48), -skyT),
      mix(vec3<f32>(0.84, 0.82, 0.79), vec3<f32>(0.99, 0.97, 0.94), skyT),
      skyT >= 0.0
    );
    let metalF0 = clamp(base * 1.05, vec3<f32>(0.55), vec3<f32>(1.0));
    let metalRough = select(0.22, 0.25, role == 7);
    let keyMetal = ggxSpecular(NdotV, diffKey, NdotH, VdotH, metalRough, metalF0) * 0.34;
    let fillMetal = ggxSpecular(NdotV, diffFill, fillNdotH, fillVdotH, metalRough + 0.06, metalF0) * 0.14;
    let fEnv = fresnelSchlick(NdotV, metalF0);
    let dirBoost = (0.64 + diffKey * 0.36 + diffFill * 0.18) * ao;
    let metalSpecTint = select(vec3<f32>(0.97, 0.98, 1.00), vec3<f32>(1.00, 0.93, 0.76), role == 7);
    var anisoAdd = vec3<f32>(0.0);
    if (shaderMode == 5 && diffKey > 0.0001 && NdotV > 0.0001) {
      let coilAxis = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(N.x) < 0.92);
      let T = normalize(cross(coilAxis, N));
      let B = cross(N, T);
      let ax = select(0.11, 0.085, role == 7);
      let ay = select(0.28, 0.34, role == 7);
      let dAniso = dAnisotropicGgx(NdotH, dot(T, H), dot(B, H), ax, ay);
      let gAniso = gSchlickGgx(NdotV, 0.22) * gSchlickGgx(diffKey, 0.22);
      let fAniso = fresnelSchlick(VdotH, metalF0);
      let anisoSpec = min((dAniso * gAniso * fAniso / max(4.0 * NdotV * diffKey, 0.004)) * diffKey, vec3<f32>(2.8));
      let coilSheenTint = select(vec3<f32>(0.95, 0.98, 1.00), vec3<f32>(1.00, 0.88, 0.64), role == 7);
      anisoAdd = coilSheenTint * anisoSpec * select(0.28, 0.42, role == 7);
    }
    col = (base / 0.92) * envCol * dirBoost + fEnv * envCol * 0.16 * ao + metalSpecTint * (keyMetal + fillMetal) + anisoAdd;
  } else if (role == 8) {
    // Glossy Eye Iris, Catchlight Pearls & Hydrated MLBB Rose Lips with Crisp Clearcoat GGX
    let sparkle = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.12, vec3<f32>(0.055)) * 0.48
      + ggxSpecular(NdotV, diffFill, fillNdotH, fillVdotH, 0.16, vec3<f32>(0.05)) * 0.18;
    let rim = fresnelSchlick(NdotV, vec3<f32>(0.05)).x * 0.18;
    let diffuse = (vec3<f32>(0.52)
      + diffKey * 0.40 * keyTint
      + diffFill * 0.22 * fillTint
      + vec3<f32>(emissiveLift)) * ao;
    col = base * diffuse + vec3<f32>(1.0, 0.98, 0.95) * (sparkle + vec3<f32>(rim));
  } else {
    let rim = fresnelSchlick(NdotV, vec3<f32>(0.04)).x * 0.18;
    let spec = ggxSpecular(NdotV, diffKey, NdotH, VdotH, 0.40, vec3<f32>(0.04)) * max(0.4, specW * 2.5);
    let diffuse = (vec3<f32>(0.45)
      + diffKey * 0.43 * keyTint
      + diffFill * 0.21 * fillTint
      + diffBounce * bounceTint
      + vec3<f32>(rim + emissiveLift)) * ao;
    col = base * diffuse + vec3<f32>(0.96, 0.95, 0.92) * spec;
  }

  if (emissive > 0.05 && (role == 1 || role == 3)) {
    // Fresnel-contoured warm botanical terracotta-gold anatomical rim & gentle subsurface lift
    let anatMask = smoothstep(0.05, 0.14, emissive);
    let anatFresnel = pow(max(0.0001, 1.0 - max(dot(N, V), 0.0)), 1.8);
    let anatActivation = emissive * (0.38 + 0.62 * anatFresnel) * anatMask;
    let anatTerracotta = vec3<f32>(0.92, 0.48, 0.28) * anatActivation;
    col = col + anatTerracotta * 0.78 + base * vec3<f32>(0.96, 0.56, 0.34) * (emissive * 0.24 * anatMask);
  }

  if (shaderMode == 2) {
    let arenaRim = pow(max(0.0, 1.0 - NdotV), 2.4) * 0.26;
    col = col + vec3<f32>(0.18, 0.78, 0.58) * arenaRim;
  }

  // Soft ACES/AgX-inspired filmic highlight rolloff for creamy, non-clipping studio luminance
  col = filmicAgxRolloff(col);

  // Premultiplied alpha output for clean Canvas2D drawImage compositing
  return vec4<f32>(col * alpha, alpha);
}
`;

export function readNavigatorGpu(): MinimalNavigatorGPU | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & { gpu?: MinimalNavigatorGPU };
  if (!nav.gpu || typeof nav.gpu.requestAdapter !== 'function') {
    return null;
  }
  return nav.gpu;
}

export class Studio3DWebGPURenderer implements Studio3DGpuRenderer {
  readonly backend = 'webgpu' as const;
  readonly canvas: HTMLCanvasElement;
  readonly sampleCount = MSAA_SAMPLE_COUNT;
  readonly depthFormat = 'depth24plus' as const;

  private readonly device: MinimalGPUDevice;
  private readonly context: MinimalGPUCanvasContext;
  private readonly format: string;
  private readonly opaquePipeline: MinimalGPURenderPipeline;
  private readonly translucentPipeline: MinimalGPURenderPipeline;
  private readonly uniformBuffer: MinimalGPUBuffer;
  private readonly opaqueBindGroup: MinimalGPUBindGroup;
  private readonly translucentBindGroup: MinimalGPUBindGroup;
  private readonly uniformScratch = new Float32Array(UNIFORM_FLOATS);
  private readonly packerScratch = new MeshPackerScratch();

  private opaqueVbo: MinimalGPUBuffer | null = null;
  private opaqueVboBytes = 0;
  private translucentVbo: MinimalGPUBuffer | null = null;
  private translucentVboBytes = 0;

  private msaaColorTex: MinimalGPUTexture | null = null;
  private msaaColorView: MinimalGPUTextureView | null = null;
  private depthTex: MinimalGPUTexture | null = null;
  private depthView: MinimalGPUTextureView | null = null;
  private targetWidth = 0;
  private targetHeight = 0;

  private disposed = false;
  private deviceLost = false;
  private lastUploadMode: StudioGpuUploadMode = 'welded-quads';

  getLastUploadMode(): StudioGpuUploadMode {
    return this.lastUploadMode;
  }

  /**
   * Direct zero-copy entry point uploading a pre-assembled 16-float-stride (`64` B/vertex)
   * worker `Float32Array` straight into `GPUBuffer` via `device.queue.writeBuffer` without
   * unpacking `StudioQuadFace[]`.
   */
  renderPackedGpuBuffer(
    params: Omit<
      StudioWebGLRenderParams,
      'quads' | 'prepackedOpaqueVertices' | 'prepackedOpaqueVertexCount' | 'prepackedOpaqueTriangles'
    > & {
      readonly gpuOpaqueVertices: Float32Array;
      readonly gpuOpaqueVertexCount: number;
      readonly gpuOpaqueTriangles?: number;
      readonly translucentQuads?: readonly StudioQuadFace[];
    },
  ): {
    readonly ok: boolean;
    readonly triangles: number;
    readonly pixelWidth: number;
    readonly pixelHeight: number;
  } {
    return this.render({
      camera: params.camera,
      keyDir: params.keyDir,
      fillDir: params.fillDir,
      shader: params.shader,
      physicalLines: params.physicalLines,
      quads: params.translucentQuads ?? [],
      prepackedOpaqueVertices: params.gpuOpaqueVertices,
      prepackedOpaqueVertexCount: params.gpuOpaqueVertexCount,
      prepackedOpaqueTriangles: params.gpuOpaqueTriangles,
    });
  }

  private constructor(
    canvas: HTMLCanvasElement,
    device: MinimalGPUDevice,
    context: MinimalGPUCanvasContext,
    format: string,
    opaquePipeline: MinimalGPURenderPipeline,
    translucentPipeline: MinimalGPURenderPipeline,
    uniformBuffer: MinimalGPUBuffer,
    opaqueBindGroup: MinimalGPUBindGroup,
    translucentBindGroup: MinimalGPUBindGroup,
  ) {
    this.canvas = canvas;
    this.device = device;
    this.context = context;
    this.format = format;
    this.opaquePipeline = opaquePipeline;
    this.translucentPipeline = translucentPipeline;
    this.uniformBuffer = uniformBuffer;
    this.opaqueBindGroup = opaqueBindGroup;
    this.translucentBindGroup = translucentBindGroup;
  }

  /**
   * Creates a Priority-1 WebGPU renderer with 4x MSAA + `depth24plus` depth testing.
   * Returns `null` cleanly when WebGPU or an adapter/device is unavailable.
   */
  static async create(options?: {
    readonly targetCanvas?: HTMLCanvasElement;
    readonly gpu?: MinimalNavigatorGPU | null;
    readonly onDeviceLost?: (info: MinimalGPUDeviceLostInfo) => void;
  }): Promise<Studio3DWebGPURenderer | null> {
    const gpu = options?.gpu !== undefined ? options.gpu : readNavigatorGpu();
    if (!gpu) return null;

    if (
      !options?.targetCanvas &&
      (typeof document === 'undefined' || typeof document.createElement !== 'function')
    ) {
      return null;
    }
    const canvas = options?.targetCanvas ?? document.createElement('canvas');
    if (typeof canvas.getContext !== 'function') return null;

    let adapter: MinimalGPUAdapter | null;
    try {
      adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
    } catch {
      return null;
    }
    if (!adapter) return null;

    let device: MinimalGPUDevice;
    try {
      device = await adapter.requestDevice();
    } catch {
      return null;
    }
    if (!device) return null;

    let context: MinimalGPUCanvasContext | null;
    try {
      context = canvas.getContext('webgpu') as unknown as MinimalGPUCanvasContext | null;
    } catch {
      device.destroy();
      return null;
    }
    if (!context || typeof context.configure !== 'function') {
      device.destroy();
      return null;
    }

    const format =
      typeof gpu.getPreferredCanvasFormat === 'function'
        ? gpu.getPreferredCanvasFormat()
        : 'bgra8unorm';

    try {
      context.configure({
        device,
        format,
        alphaMode: 'premultiplied',
        usage: GPU_TEXTURE_USAGE_RENDER_ATTACHMENT | GPU_TEXTURE_USAGE_COPY_SRC,
      });

      const shaderModule = device.createShaderModule({
        label: 'studio3d-pbr-sss-wgsl',
        code: STUDIO_3D_WGSL_SHADER,
      });

      const vertexBufferLayout = {
        arrayStride: FLOATS_PER_VERTEX * 4,
        attributes: [
          { shaderLocation: 0, offset: 0, format: 'float32x3' },
          { shaderLocation: 1, offset: 12, format: 'float32x3' },
          { shaderLocation: 2, offset: 24, format: 'float32x3' },
          { shaderLocation: 3, offset: 36, format: 'float32x4' },
          { shaderLocation: 4, offset: 52, format: 'float32x3' },
        ],
      };

      const opaquePipeline = device.createRenderPipeline({
        label: 'studio3d-opaque-msaa4',
        layout: 'auto',
        vertex: {
          module: shaderModule,
          entryPoint: 'vsMain',
          buffers: [vertexBufferLayout],
        },
        fragment: {
          module: shaderModule,
          entryPoint: 'fsMain',
          targets: [{ format }],
        },
        primitive: {
          topology: 'triangle-list',
          cullMode: 'none',
        },
        depthStencil: {
          format: 'depth24plus',
          depthWriteEnabled: true,
          depthCompare: 'less-equal',
        },
        multisample: {
          count: MSAA_SAMPLE_COUNT,
        },
      });

      const translucentPipeline = device.createRenderPipeline({
        label: 'studio3d-translucent-msaa4',
        layout: 'auto',
        vertex: {
          module: shaderModule,
          entryPoint: 'vsMain',
          buffers: [vertexBufferLayout],
        },
        fragment: {
          module: shaderModule,
          entryPoint: 'fsMain',
          targets: [
            {
              format,
              blend: {
                color: {
                  srcFactor: 'one',
                  dstFactor: 'one-minus-src-alpha',
                  operation: 'add',
                },
                alpha: {
                  srcFactor: 'one',
                  dstFactor: 'one-minus-src-alpha',
                  operation: 'add',
                },
              },
            },
          ],
        },
        primitive: {
          topology: 'triangle-list',
          cullMode: 'none',
        },
        depthStencil: {
          format: 'depth24plus',
          depthWriteEnabled: false,
          depthCompare: 'less-equal',
        },
        multisample: {
          count: MSAA_SAMPLE_COUNT,
        },
      });

      const uniformBuffer = device.createBuffer({
        label: 'studio3d-uniforms',
        size: UNIFORM_FLOATS * 4,
        usage: GPU_BUFFER_USAGE_UNIFORM | GPU_BUFFER_USAGE_COPY_DST,
      });

      const opaqueBindGroup = device.createBindGroup({
        label: 'studio3d-opaque-uniform-bindgroup',
        layout: opaquePipeline.getBindGroupLayout(0),
        entries: [
          {
            binding: 0,
            resource: { buffer: uniformBuffer },
          },
        ],
      });

      const translucentBindGroup = device.createBindGroup({
        label: 'studio3d-translucent-uniform-bindgroup',
        layout: translucentPipeline.getBindGroupLayout(0),
        entries: [
          {
            binding: 0,
            resource: { buffer: uniformBuffer },
          },
        ],
      });

      const instance = new Studio3DWebGPURenderer(
        canvas,
        device,
        context,
        format,
        opaquePipeline,
        translucentPipeline,
        uniformBuffer,
        opaqueBindGroup,
        translucentBindGroup,
      );

      if (device.lost && typeof device.lost.then === 'function') {
        void device.lost.then((info) => {
          instance.deviceLost = true;
          if (!instance.disposed) {
            options?.onDeviceLost?.(info);
          }
        });
      }

      return instance;
    } catch {
      try {
        device.destroy();
      } catch {
        // Ignore teardown failure on broken driver
      }
      return null;
    }
  }

  isAvailable(): boolean {
    return !this.disposed && !this.deviceLost;
  }

  private ensureAttachments(width: number, height: number): void {
    if (
      this.targetWidth === width &&
      this.targetHeight === height &&
      this.msaaColorView &&
      this.depthView
    ) {
      return;
    }
    this.msaaColorTex?.destroy();
    this.depthTex?.destroy();

    this.targetWidth = width;
    this.targetHeight = height;

    this.msaaColorTex = this.device.createTexture({
      label: 'studio3d-msaa4-color',
      size: [width, height],
      sampleCount: MSAA_SAMPLE_COUNT,
      format: this.format,
      usage: GPU_TEXTURE_USAGE_RENDER_ATTACHMENT,
    });
    this.msaaColorView = this.msaaColorTex.createView();

    this.depthTex = this.device.createTexture({
      label: 'studio3d-msaa4-depth24plus',
      size: [width, height],
      sampleCount: MSAA_SAMPLE_COUNT,
      format: 'depth24plus',
      usage: GPU_TEXTURE_USAGE_RENDER_ATTACHMENT,
    });
    this.depthView = this.depthTex.createView();
  }

  private ensureVertexBuffer(kind: 'opaque' | 'translucent', byteLength: number): MinimalGPUBuffer {
    const aligned = Math.max(256, Math.ceil(byteLength / 4) * 4);
    if (kind === 'opaque') {
      if (!this.opaqueVbo || aligned > this.opaqueVboBytes) {
        this.opaqueVbo?.destroy();
        this.opaqueVboBytes = Math.max(aligned, this.opaqueVboBytes * 2);
        this.opaqueVbo = this.device.createBuffer({
          label: 'studio3d-opaque-vbo',
          size: this.opaqueVboBytes,
          usage: GPU_BUFFER_USAGE_VERTEX | GPU_BUFFER_USAGE_COPY_DST,
        });
      }
      return this.opaqueVbo;
    }
    if (!this.translucentVbo || aligned > this.translucentVboBytes) {
      this.translucentVbo?.destroy();
      this.translucentVboBytes = Math.max(aligned, this.translucentVboBytes * 2);
      this.translucentVbo = this.device.createBuffer({
        label: 'studio3d-translucent-vbo',
        size: this.translucentVboBytes,
        usage: GPU_BUFFER_USAGE_VERTEX | GPU_BUFFER_USAGE_COPY_DST,
      });
    }
    return this.translucentVbo;
  }

  render(params: StudioWebGLRenderParams): {
    readonly ok: boolean;
    readonly triangles: number;
    readonly pixelWidth: number;
    readonly pixelHeight: number;
  } {
    if (!this.isAvailable()) {
      return { ok: false, triangles: 0, pixelWidth: 0, pixelHeight: 0 };
    }
    const { camera, quads, physicalLines, keyDir, fillDir, shader } = params;
    const clampedDpr = Math.max(1, Math.min(2.5, camera.dpr || 1));
    const pixelWidth = Math.max(1, Math.round(camera.width * clampedDpr));
    const pixelHeight = Math.max(1, Math.round(camera.height * clampedDpr));

    if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }

    try {
      this.ensureAttachments(pixelWidth, pixelHeight);
      const hasAuxQuads = quads.length > 0 || Boolean(physicalLines && physicalLines.length > 0);
      const auxPacked = hasAuxQuads
        ? triangulateAndWeldQuads(quads, {
            physicalLines,
            camera,
            scratch: this.packerScratch,
          })
        : {
            opaqueData: this.packerScratch.opaque.subarray(0, 0),
            opaqueVertexCount: 0,
            translucentData: this.packerScratch.translucent.subarray(0, 0),
            translucentVertexCount: 0,
            weldedVertexBuckets: 0,
            totalTriangles: 0,
          };

      const u = this.uniformScratch;
      u[0] = camera.camPos[0];
      u[1] = camera.camPos[1];
      u[2] = camera.camPos[2];
      u[3] = SHADER_MODE_TO_F32[shader];
      u[4] = camera.camFwd[0];
      u[5] = camera.camFwd[1];
      u[6] = camera.camFwd[2];
      u[7] = 0;
      u[8] = camera.camRight[0];
      u[9] = camera.camRight[1];
      u[10] = camera.camRight[2];
      u[11] = 0;
      u[12] = camera.camUp[0];
      u[13] = camera.camUp[1];
      u[14] = camera.camUp[2];
      u[15] = 0;
      u[16] = (2 * camera.focal) / Math.max(1, camera.width);
      u[17] = (2 * camera.focal) / Math.max(1, camera.height);
      u[18] = NEAR_PLANE;
      u[19] = FAR_PLANE;
      u[20] = keyDir[0];
      u[21] = keyDir[1];
      u[22] = keyDir[2];
      u[23] = 0;
      u[24] = fillDir[0];
      u[25] = fillDir[1];
      u[26] = fillDir[2];
      u[27] = 0;

      this.device.queue.writeBuffer(this.uniformBuffer, 0, u);

      let opaqueBuf: MinimalGPUBuffer | null = null;
      let totalOpaqueVertexCount = 0;
      let totalTriangles = auxPacked.totalTriangles;

      if (params.prepackedOpaqueVertices && (params.prepackedOpaqueVertexCount ?? 0) > 0) {
        // True Zero-Copy Worker Float32Array -> WebGPU GPUBuffer upload (`queue.writeBuffer`)
        this.lastUploadMode = 'zero-copy-worker-vbo';
        const directVertCount = Math.min(
          params.prepackedOpaqueVertexCount!,
          Math.floor(params.prepackedOpaqueVertices.length / FLOATS_PER_VERTEX),
        );
        const directFloats = directVertCount * FLOATS_PER_VERTEX;
        const directSlice =
          params.prepackedOpaqueVertices.length === directFloats
            ? params.prepackedOpaqueVertices
            : params.prepackedOpaqueVertices.subarray(0, directFloats);
        const totalOpaqueBytes =
          directSlice.byteLength +
          (auxPacked.opaqueVertexCount > 0 ? auxPacked.opaqueData.byteLength : 0);
        if (totalOpaqueBytes > 0) {
          opaqueBuf = this.ensureVertexBuffer('opaque', totalOpaqueBytes);
          if (directSlice.byteLength > 0) {
            this.device.queue.writeBuffer(opaqueBuf, 0, directSlice);
          }
          if (auxPacked.opaqueVertexCount > 0) {
            this.device.queue.writeBuffer(opaqueBuf, directSlice.byteLength, auxPacked.opaqueData);
          }
          totalOpaqueVertexCount = directVertCount + auxPacked.opaqueVertexCount;
        }
        totalTriangles += params.prepackedOpaqueTriangles ?? Math.floor(directVertCount / 3);
      } else if (params.packedTessellatedQuads && (params.packedTessellatedQuadCount ?? 0) > 0) {
        // Direct packed Float32Array -> scratch VBO streamer (zero `StudioQuadFace[]` allocation)
        this.lastUploadMode = 'direct-packed-quads';
        const streamed = packSimdTessellatedBufferDirectToGpuScratch(
          params.packedTessellatedQuads,
          params.packedTessellatedQuadCount!,
          params.packedSourceQuadMeta,
          {
            scratch: this.packerScratch,
            startVertexOffset: auxPacked.opaqueVertexCount,
          },
        );
        if (streamed.opaqueVertexCount > 0) {
          opaqueBuf = this.ensureVertexBuffer('opaque', streamed.opaqueData.byteLength);
          this.device.queue.writeBuffer(opaqueBuf, 0, streamed.opaqueData);
          totalOpaqueVertexCount = streamed.opaqueVertexCount;
        }
        totalTriangles += streamed.addedTriangles;
      } else {
        this.lastUploadMode = 'welded-quads';
        if (auxPacked.opaqueVertexCount > 0) {
          opaqueBuf = this.ensureVertexBuffer('opaque', auxPacked.opaqueData.byteLength);
          this.device.queue.writeBuffer(opaqueBuf, 0, auxPacked.opaqueData);
          totalOpaqueVertexCount = auxPacked.opaqueVertexCount;
        }
      }

      let translucentBuf: MinimalGPUBuffer | null = null;
      if (auxPacked.translucentVertexCount > 0) {
        translucentBuf = this.ensureVertexBuffer(
          'translucent',
          auxPacked.translucentData.byteLength,
        );
        this.device.queue.writeBuffer(translucentBuf, 0, auxPacked.translucentData);
      }

      const resolveView = this.context.getCurrentTexture().createView();
      const encoder = this.device.createCommandEncoder({ label: 'studio3d-frame-encoder' });
      const pass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: this.msaaColorView,
            resolveTarget: resolveView,
            clearValue: { r: 0, g: 0, b: 0, a: 0 },
            loadOp: 'clear',
            storeOp: 'discard',
          },
        ],
        depthStencilAttachment: {
          view: this.depthView,
          depthClearValue: 1.0,
          depthLoadOp: 'clear',
          depthStoreOp: 'discard',
        },
      });

      if (opaqueBuf && totalOpaqueVertexCount > 0) {
        pass.setPipeline(this.opaquePipeline);
        pass.setBindGroup(0, this.opaqueBindGroup);
        pass.setVertexBuffer(0, opaqueBuf);
        pass.draw(totalOpaqueVertexCount);
      }

      if (translucentBuf && auxPacked.translucentVertexCount > 0) {
        pass.setPipeline(this.translucentPipeline);
        pass.setBindGroup(0, this.translucentBindGroup);
        pass.setVertexBuffer(0, translucentBuf);
        pass.draw(auxPacked.translucentVertexCount);
      }

      pass.end();
      this.device.queue.submit([encoder.finish()]);

      return {
        ok: true,
        triangles: totalTriangles,
        pixelWidth,
        pixelHeight,
      };
    } catch {
      return { ok: false, triangles: 0, pixelWidth: 0, pixelHeight: 0 };
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    try {
      this.msaaColorTex?.destroy();
      this.depthTex?.destroy();
      this.opaqueVbo?.destroy();
      this.translucentVbo?.destroy();
      this.uniformBuffer.destroy();
      this.context.unconfigure?.();
      this.device.destroy();
    } catch {
      // Ignore teardown errors if device already lost
    }
    this.msaaColorTex = null;
    this.msaaColorView = null;
    this.depthTex = null;
    this.depthView = null;
    this.opaqueVbo = null;
    this.translucentVbo = null;
    this.canvas.width = 0;
    this.canvas.height = 0;
  }
}

export interface Studio3DBackendAcquisitionResult {
  readonly backend: Studio3DRenderBackend;
  readonly renderer: Studio3DGpuRenderer | null;
}

/**
 * Resolves the highest-priority available 3D rendering backend:
 * 1. WebGPU (`webgpu`) — always preferred whenever `navigator.gpu` & adapter/device succeed
 * 2. WebGL2 (`webgl2`) — automatic fallback when WebGPU is unavailable
 * 3. Canvas 2D (`canvas2d`) — safe fallback when neither GPU API is available
 */
export async function acquirePreferredStudio3DBackend(options?: {
  readonly webgpuCanvas?: HTMLCanvasElement;
  readonly webgl2Canvas?: HTMLCanvasElement;
  readonly gpu?: MinimalNavigatorGPU | null;
  readonly onDeviceLost?: (info: MinimalGPUDeviceLostInfo) => void;
}): Promise<Studio3DBackendAcquisitionResult> {
  const webgpu = await Studio3DWebGPURenderer.create({
    targetCanvas: options?.webgpuCanvas,
    gpu: options?.gpu,
    onDeviceLost: options?.onDeviceLost,
  });
  if (webgpu) {
    return { backend: 'webgpu', renderer: webgpu };
  }

  const webgl2 = Studio3DWebGL2Renderer.create(options?.webgl2Canvas);
  if (webgl2) {
    return { backend: 'webgl2', renderer: webgl2 };
  }

  return { backend: 'canvas2d', renderer: null };
}

let sharedWebgpuRenderer: Studio3DWebGPURenderer | null | undefined;
let sharedWebgpuInitPromise: Promise<Studio3DWebGPURenderer | null> | null = null;

/**
 * Non-blocking shared Priority-1 WebGPU accessor for direct `renderRealtimeStudio3DFrame`
 * callers (e.g. `LiveStageKinematicDiagram`). Initiates WebGPU asynchronously on first call
 * and serves WebGPU immediately on every subsequent frame once ready.
 */
export function getSharedStudio3DWebGPURenderer(): Studio3DWebGPURenderer | null {
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) {
    return null;
  }
  if (sharedWebgpuRenderer && sharedWebgpuRenderer.isAvailable()) {
    return sharedWebgpuRenderer;
  }
  if (sharedWebgpuRenderer === null) {
    return null;
  }
  if (!sharedWebgpuInitPromise && readNavigatorGpu()) {
    sharedWebgpuInitPromise = Studio3DWebGPURenderer.create({
      onDeviceLost: () => {
        sharedWebgpuRenderer?.dispose();
        sharedWebgpuRenderer = undefined;
        sharedWebgpuInitPromise = null;
      },
    }).then((renderer) => {
      sharedWebgpuRenderer = renderer;
      sharedWebgpuInitPromise = null;
      return renderer;
    });
  }
  return null;
}

export function resetSharedStudio3DWebGPURendererForTests(): void {
  if (sharedWebgpuRenderer) {
    sharedWebgpuRenderer.dispose();
  }
  sharedWebgpuRenderer = undefined;
  sharedWebgpuInitPromise = null;
}
