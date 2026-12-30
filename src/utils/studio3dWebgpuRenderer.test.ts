import React from 'react';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StudioInteractive3DViewport } from '../components/StudioInteractive3DViewport';
import { INITIAL_EXERCISES } from '../data/pilatesCatalog';
import {
  FLOATS_PER_VERTEX,
  STUDIO_3D_FRAGMENT_SHADER,
  Studio3DWebGL2Renderer,
  triangulateAndWeldQuads,
  type StudioQuadFace,
} from './studio3dWebgl2Renderer';
import {
  acquirePreferredStudio3DBackend,
  evaluateDynamicContactShadowProfile,
  evaluateWgslComputeTessellationCpuReference,
  resetSharedStudio3DWebGPURendererForTests,
  STUDIO_3D_WGSL_SHADER,
  STUDIO_3D_WGSL_TESSELLATION_COMPUTE_SHADER,
  Studio3DWebGPURenderer,
  WGSL_DEFORM_TAG_CARRIAGE_X,
  WGSL_DEFORM_TAG_MANNEQUIN,
  WGSL_DEFORM_TAG_SPRING_COIL,
  WGSL_DEFORM_TAG_STRIDE,
  type MinimalGPUDeviceLostInfo,
  type MinimalNavigatorGPU,
} from './studio3dWebgpuRenderer';

function createMockWebGPUHarness() {
  let triggerLost: ((info: MinimalGPUDeviceLostInfo) => void) | null = null;
  const lostPromise = new Promise<MinimalGPUDeviceLostInfo>((resolve) => {
    triggerLost = resolve;
  });

  const pass = {
    setPipeline: vi.fn(),
    setBindGroup: vi.fn(),
    setVertexBuffer: vi.fn(),
    draw: vi.fn(),
    end: vi.fn(),
  };
  const computePass = {
    setPipeline: vi.fn(),
    setBindGroup: vi.fn(),
    dispatchWorkgroups: vi.fn(),
    end: vi.fn(),
  };
  const encoder = {
    beginComputePass: vi.fn(() => computePass),
    beginRenderPass: vi.fn(() => pass),
    finish: vi.fn(() => ({ label: 'cmd-buf' })),
  };
  const queue = {
    writeBuffer: vi.fn(),
    submit: vi.fn(),
  };
  const createdTextures: Array<{
    descriptor: Record<string, unknown>;
    destroy: ReturnType<typeof vi.fn>;
  }> = [];
  const createdBuffers: Array<{
    descriptor: Record<string, unknown>;
    destroy: ReturnType<typeof vi.fn>;
  }> = [];
  const createdPipelines: Array<Record<string, unknown>> = [];
  const createdComputePipelines: Array<Record<string, unknown>> = [];

  const device = {
    queue,
    lost: lostPromise,
    createShaderModule: vi.fn((descriptor: { code: string }) => ({ label: 'wgsl', descriptor })),
    createBuffer: vi.fn((descriptor: Record<string, unknown>) => {
      const destroy = vi.fn();
      createdBuffers.push({ descriptor, destroy });
      return { destroy };
    }),
    createTexture: vi.fn((descriptor: Record<string, unknown>) => {
      const destroy = vi.fn();
      createdTextures.push({ descriptor, destroy });
      return {
        createView: vi.fn(() => ({ label: String(descriptor.label ?? 'view') })),
        destroy,
      };
    }),
    createRenderPipeline: vi.fn((descriptor: Record<string, unknown>) => {
      createdPipelines.push(descriptor);
      return {
        getBindGroupLayout: vi.fn(() => ({ label: `bgl-${createdPipelines.length}` })),
      };
    }),
    createComputePipeline: vi.fn((descriptor: Record<string, unknown>) => {
      createdComputePipelines.push(descriptor);
      return {
        getBindGroupLayout: vi.fn(() => ({ label: `compute-bgl-${createdComputePipelines.length}` })),
      };
    }),
    createBindGroup: vi.fn((descriptor: Record<string, unknown>) => ({ label: 'bg', descriptor })),
    createCommandEncoder: vi.fn(() => encoder),
    destroy: vi.fn(),
  };

  const gpuContext = {
    configure: vi.fn(),
    unconfigure: vi.fn(),
    getCurrentTexture: vi.fn(() => ({
      createView: vi.fn(() => ({ label: 'swapchain-view' })),
      destroy: vi.fn(),
    })),
  };

  const gpu: MinimalNavigatorGPU = {
    requestAdapter: vi.fn(async () => ({
      requestDevice: vi.fn(async () => device),
    })),
    getPreferredCanvasFormat: vi.fn(() => 'bgra8unorm'),
  };

  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn((kind: string) => (kind === 'webgpu' ? gpuContext : null)),
  } as unknown as HTMLCanvasElement;

  return {
    gpu,
    device,
    queue,
    encoder,
    pass,
    computePass,
    gpuContext,
    canvas,
    createdTextures,
    createdBuffers,
    createdPipelines,
    createdComputePipelines,
    triggerLost: (info: MinimalGPUDeviceLostInfo) => triggerLost?.(info),
  };
}

function createSurfaceHarness() {
  const base = createMockWebGPUHarness();
  const writeTexture = vi.fn();
  Object.assign(base.queue, { writeTexture });
  const createSampler = vi.fn(() => ({ label: 'repeat-sampler' }));
  const popErrorScope = vi.fn(async (): Promise<{ message: string } | null> => null);
  Object.assign(base.device, { createSampler, pushErrorScope: vi.fn(), popErrorScope });
  return {
    ...base, writeTexture, createSampler, popErrorScope,
    create: () => Studio3DWebGPURenderer.create({ gpu: base.gpu, targetCanvas: base.canvas }),
  };
}

describe('WebGPU studio surface lifetime', () => {
  it('shares all RG8 mip levels and a trilinear sampler between opaque and translucent draws', async () => {
    const { create, device, createdTextures, createSampler, writeTexture } = createSurfaceHarness();
    const renderer = (await create())!;
    expect(renderer.hasSurfaceDetail()).toBe(true);
    expect(createdTextures).toHaveLength(1);
    expect(createdTextures[0].descriptor).toMatchObject({
      size: { width: 256, height: 64 }, mipLevelCount: 9, format: 'rg8unorm', usage: 6,
    });
    expect(createSampler).toHaveBeenCalledWith({
      addressModeU: 'repeat', addressModeV: 'repeat',
      minFilter: 'linear', magFilter: 'linear', mipmapFilter: 'linear',
    });
    expect(writeTexture).toHaveBeenCalledTimes(9);
    for (const [i, [destination, data, stride, size]] of writeTexture.mock.calls.entries()) {
      expect(destination.mipLevel).toBe(i);
      expect(stride.bytesPerRow).toBe(size.width * 2);
      expect(data.byteLength).toBe(size.width * size.height * 2);
    }
    expect(device.createBindGroup).toHaveBeenCalledTimes(2);
    for (const [group] of device.createBindGroup.mock.calls) {
      expect(group.entries).toEqual([
        { binding: 0, resource: { buffer: expect.any(Object) } },
        { binding: 1, resource: { label: 'studio3d-oak-leather' } },
        { binding: 2, resource: { label: 'repeat-sampler' } },
      ]);
    }
    renderer.dispose();
    renderer.dispose();
    expect(createdTextures[0].destroy).toHaveBeenCalledTimes(1);
    expect(renderer.hasSurfaceDetail()).toBe(false);
  });

  it.each(['upload', 'oom', 'wgsl'])('retries without GPU texture bindings after %s failure', async (fault) => {
    const { create, writeTexture, createdTextures, popErrorScope, device } = createSurfaceHarness();
    if (fault === 'upload') writeTexture.mockImplementationOnce(() => { throw new Error('Upload failed'); });
    if (fault === 'oom') popErrorScope.mockResolvedValueOnce({ message: 'Memory budget' });
    if (fault === 'wgsl') popErrorScope.mockResolvedValueOnce(null).mockResolvedValueOnce({ message: 'Invalid shader' });
    const renderer = (await create())!;
    expect(renderer.hasSurfaceDetail()).toBe(false);
    expect(renderer.isAvailable()).toBe(true);
    expect(createdTextures[0].destroy).toHaveBeenCalledTimes(1);
    expect(popErrorScope).toHaveBeenCalledTimes(4);
    const shader = device.createShaderModule.mock.calls.at(-1)![0].code;
    expect(shader).not.toMatch(/textureSample|texture_2d|studioSampler/);
    expect(shader).toContain('ggxSpecular');
    expect(device.createBindGroup.mock.calls.at(-1)![0].entries).toHaveLength(1);
    renderer.dispose();
    expect(createdTextures[0].destroy).toHaveBeenCalledTimes(1);
  });

  it('leaves a rejected WebGPU device unconfigured so WebGL2 can take over', async () => {
    const { create, popErrorScope, createdTextures, device, gpuContext } = createSurfaceHarness();
    popErrorScope.mockResolvedValue({ message: 'Both shaders invalid' });
    expect(await create()).toBeNull();
    expect(createdTextures[0].destroy).toHaveBeenCalledTimes(1);
    expect(gpuContext.unconfigure).toHaveBeenCalledTimes(1);
    expect(device.destroy).toHaveBeenCalledTimes(1);
  });
});

function createMockWebGL2Canvas() {
  const gl = {
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    ARRAY_BUFFER: 0x8892,
    FLOAT: 0x1406,
    DYNAMIC_DRAW: 0x88e8,
    COLOR_BUFFER_BIT: 0x4000,
    DEPTH_BUFFER_BIT: 0x0100,
    DEPTH_TEST: 0x0b71,
    LEQUAL: 0x0203,
    CULL_FACE: 0x0b44,
    BLEND: 0x0be2,
    ONE: 1,
    ONE_MINUS_SRC_ALPHA: 0x0303,
    TRIANGLES: 0x0004,
    createShader: vi.fn(() => ({})),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    getShaderParameter: vi.fn(() => true),
    deleteShader: vi.fn(),
    createProgram: vi.fn(() => ({})),
    attachShader: vi.fn(),
    linkProgram: vi.fn(),
    getProgramParameter: vi.fn(() => true),
    deleteProgram: vi.fn(),
    createBuffer: vi.fn(() => ({})),
    deleteBuffer: vi.fn(),
    createVertexArray: vi.fn(() => ({})),
    deleteVertexArray: vi.fn(),
    bindVertexArray: vi.fn(),
    bindBuffer: vi.fn(),
    enableVertexAttribArray: vi.fn(),
    vertexAttribPointer: vi.fn(),
    getUniformLocation: vi.fn(() => ({})),
    viewport: vi.fn(),
    clearColor: vi.fn(),
    clearDepth: vi.fn(),
    depthMask: vi.fn(),
    clear: vi.fn(),
    enable: vi.fn(),
    disable: vi.fn(),
    depthFunc: vi.fn(),
    useProgram: vi.fn(),
    uniform3f: vi.fn(),
    uniform4f: vi.fn(),
    uniform1i: vi.fn(),
    bufferData: vi.fn(),
    bufferSubData: vi.fn(),
    drawArrays: vi.fn(),
    blendFunc: vi.fn(),
    isContextLost: vi.fn(() => false),
  } as unknown as WebGL2RenderingContext;

  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn((kind: string) => (kind === 'webgl2' ? gl : null)),
    addEventListener: vi.fn(),
  } as unknown as HTMLCanvasElement;

  return { canvas, gl };
}

function makeSampleSkinQuads(): StudioQuadFace[] {
  return [
    {
      verts: [
        [0, 0, 0.5],
        [0.1, 0, 0.5],
        [0.1, 0.1, 0.5],
        [0, 0.1, 0.5],
      ],
      baseRgb: [246, 214, 195],
      alpha: 1,
      spec: 0.11,
      materialRole: 'skin',
    },
    {
      verts: [
        [0.1, 0, 0.5],
        [0.1866, 0, 0.55],
        [0.1866, 0.1, 0.55],
        [0.1, 0.1, 0.5],
      ],
      baseRgb: [246, 214, 195],
      alpha: 1,
      spec: 0.11,
      materialRole: 'skin',
    },
  ];
}

const originalNavGpu = Object.getOwnPropertyDescriptor(navigator, 'gpu');

afterEach(() => {
  cleanup();
  resetSharedStudio3DWebGPURendererForTests();
  vi.restoreAllMocks();
  if (originalNavGpu) {
    Object.defineProperty(navigator, 'gpu', originalNavGpu);
  } else {
    Reflect.deleteProperty(navigator, 'gpu');
  }
});

describe('Priority-1 WebGPU -> Priority-2 WebGL2 -> Priority-3 Canvas2D Studio 3D Pipeline', () => {
  it('validates WGSL shader source for PBR/SSS wrap, silk hair, Fresnel rim, anatomical terracotta activation, uniform fwidth, and WebGPU [0,1] depth', () => {
    expect(STUDIO_3D_WGSL_SHADER).toContain('@vertex');
    expect(STUDIO_3D_WGSL_SHADER).toContain('@fragment');
    expect(STUDIO_3D_WGSL_SHADER).toContain('let quadFw = max(fwidth(in.quadUv)');
    expect(STUDIO_3D_WGSL_SHADER).toContain('sssGlow');
    expect(STUDIO_3D_WGSL_SHADER).toContain('hairRim');
    expect(STUDIO_3D_WGSL_SHADER).toContain('rimDir');
    expect(STUDIO_3D_WGSL_SHADER).toContain('(farP / (farP - nearP)) * (zCam - nearP)');
    // Fresnel-contoured warm botanical terracotta-gold anatomical heatmap activation before AgX tone mapping
    expect(STUDIO_3D_WGSL_SHADER).toContain('if (emissive > 0.05 && (role == 1 || role == 3))');
    expect(STUDIO_3D_WGSL_SHADER).toContain('vec3<f32>(0.92, 0.48, 0.28)');
    expect(STUDIO_3D_WGSL_SHADER).toContain('0.38 + 0.62 * anatFresnel');
    expect(STUDIO_3D_WGSL_SHADER).toContain('1.8');
    const anatIdx = STUDIO_3D_WGSL_SHADER.indexOf('anatTerracotta');
    const agxIdx = STUDIO_3D_WGSL_SHADER.indexOf('col = filmicAgxRolloff(col)');
    expect(anatIdx).toBeGreaterThan(-1);
    expect(agxIdx).toBeGreaterThan(anatIdx);
  });

  it('always selects WebGPU as Priority 1 when navigator.gpu succeeds, even when WebGL2 is also available', async () => {
    const webgpuHarness = createMockWebGPUHarness();
    const webgl2Harness = createMockWebGL2Canvas();

    const acquired = await acquirePreferredStudio3DBackend({
      webgpuCanvas: webgpuHarness.canvas,
      webgl2Canvas: webgl2Harness.canvas,
      gpu: webgpuHarness.gpu,
    });

    expect(acquired.backend).toBe('webgpu');
    expect(acquired.renderer).toBeInstanceOf(Studio3DWebGPURenderer);
    // WebGL2 must not even be queried once Priority-1 WebGPU succeeds
    expect(webgl2Harness.canvas.getContext).not.toHaveBeenCalled();

    // Verify 4x MSAA + depth24plus pipeline configuration
    expect(webgpuHarness.createdPipelines).toHaveLength(2);
    expect(webgpuHarness.createdPipelines[0]).toMatchObject({
      multisample: { count: 4 },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less-equal' },
    });
    expect(webgpuHarness.createdPipelines[1]).toMatchObject({
      multisample: { count: 4 },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less-equal' },
    });

    // Execute a frame render and verify 4x MSAA color + depth24plus attachments and draw submission
    const result = acquired.renderer!.render({
      quads: makeSampleSkinQuads(),
      camera: {
        camPos: [0, -2, 1.2],
        camFwd: [0, 1, -0.2],
        camRight: [1, 0, 0],
        camUp: [0, 0.2, 1],
        focal: 520,
        width: 640,
        height: 400,
        dpr: 2,
      },
      keyDir: [-0.48, -0.56, 0.82],
      fillDir: [0.66, -0.38, 0.54],
      shader: 'studio-pbr',
    });

    expect(result).toEqual({
      ok: true,
      triangles: 4,
      pixelWidth: 1280,
      pixelHeight: 800,
    });
    expect(webgpuHarness.createdTextures.some((t) => t.descriptor.format === 'depth24plus' && t.descriptor.sampleCount === 4)).toBe(true);
    expect(webgpuHarness.pass.draw).toHaveBeenCalledWith(12);
    expect(webgpuHarness.queue.submit).toHaveBeenCalledTimes(1);

    // Clean disposal destroys GPU buffers, textures, and device
    acquired.renderer!.dispose();
    expect(acquired.renderer!.isAvailable()).toBe(false);
    expect(webgpuHarness.device.destroy).toHaveBeenCalledTimes(1);
    expect(webgpuHarness.gpuContext.unconfigure).toHaveBeenCalledTimes(1);
  });

  it('automatically falls back to Priority-2 WebGL2 when WebGPU adapter is unavailable, and Priority-3 Canvas2D when both are unavailable', async () => {
    const webgl2Harness = createMockWebGL2Canvas();
    const noAdapterGpu: MinimalNavigatorGPU = {
      requestAdapter: vi.fn(async () => null),
    };

    const fallbackWebgl2 = await acquirePreferredStudio3DBackend({
      webgl2Canvas: webgl2Harness.canvas,
      gpu: noAdapterGpu,
    });
    expect(fallbackWebgl2.backend).toBe('webgl2');
    expect(fallbackWebgl2.renderer).toBeInstanceOf(Studio3DWebGL2Renderer);
    fallbackWebgl2.renderer?.dispose();

    const emptyCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => null),
    } as unknown as HTMLCanvasElement;

    const fallbackCanvas2d = await acquirePreferredStudio3DBackend({
      webgpuCanvas: emptyCanvas,
      webgl2Canvas: emptyCanvas,
      gpu: null,
    });
    expect(fallbackCanvas2d.backend).toBe('canvas2d');
    expect(fallbackCanvas2d.renderer).toBeNull();
  });

  it('notifies device.lost recovery callback and marks WebGPU renderer unavailable cleanly', async () => {
    const webgpuHarness = createMockWebGPUHarness();
    const onDeviceLost = vi.fn();

    const renderer = await Studio3DWebGPURenderer.create({
      targetCanvas: webgpuHarness.canvas,
      gpu: webgpuHarness.gpu,
      onDeviceLost,
    });
    expect(renderer).not.toBeNull();
    expect(renderer!.isAvailable()).toBe(true);

    webgpuHarness.triggerLost({ reason: 'unknown', message: 'simulated gpu reset' });
    await waitFor(() => expect(onDeviceLost).toHaveBeenCalledTimes(1));
    expect(renderer!.isAvailable()).toBe(false);
    renderer!.dispose();
  });

  it('computes smooth welded vertex normals along shared organic skin edges with finite vertex attributes', () => {
    const packed = triangulateAndWeldQuads(makeSampleSkinQuads());
    expect(packed.totalTriangles).toBe(4);
    expect(packed.opaqueVertexCount).toBe(12);
    expect(packed.weldedVertexBuckets).toBe(6);

    // Inspect vertex at shared edge (0.1, 0, 0.5) on quad 0 (vertex index 1) and quad 1 (vertex index 6)
    const n1x = packed.opaqueData[1 * FLOATS_PER_VERTEX + 3]!;
    const n1y = packed.opaqueData[1 * FLOATS_PER_VERTEX + 4]!;
    const n1z = packed.opaqueData[1 * FLOATS_PER_VERTEX + 5]!;
    const n2x = packed.opaqueData[6 * FLOATS_PER_VERTEX + 3]!;
    const n2y = packed.opaqueData[6 * FLOATS_PER_VERTEX + 4]!;
    const n2z = packed.opaqueData[6 * FLOATS_PER_VERTEX + 5]!;

    // Both adjacent quads share the exact same welded smooth unit normal across their seam
    expect(n1x).toBeCloseTo(n2x, 5);
    expect(n1y).toBeCloseTo(n2y, 5);
    expect(n1z).toBeCloseTo(n2z, 5);
    expect(Math.hypot(n1x, n1y, n1z)).toBeCloseTo(1, 5);
    // Welded normal must tilt between (0,0,1) and (-0.5,0,0.866)
    expect(n1x).toBeLessThan(-0.15);
    expect(n1z).toBeGreaterThan(0.9);
  });

  it('exposes data-render-backend="webgpu" in StudioInteractive3DViewport when navigator.gpu is supported and "canvas2d" in default jsdom', async () => {
    const sample = INITIAL_EXERCISES[0]!;

    // Default jsdom (no navigator.gpu, no webgl2) -> canvas2d
    const defaultView = render(
      React.createElement(StudioInteractive3DViewport, { exercise: sample, compact: true }),
    );
    expect(screen.getByTestId('studio-interactive-3d-viewport')).toHaveAttribute(
      'data-render-backend',
      'canvas2d',
    );
    defaultView.unmount();

    // Browser with WebGPU support -> Priority-1 webgpu activated automatically
    const webgpuHarness = createMockWebGPUHarness();
    Object.defineProperty(navigator, 'gpu', {
      configurable: true,
      value: webgpuHarness.gpu,
    });
    type CanvasContextReturn = ReturnType<typeof HTMLCanvasElement.prototype.getContext>;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
      this: HTMLCanvasElement,
      kind: string,
    ) {
      if (kind === 'webgpu') {
        return webgpuHarness.gpuContext as unknown as CanvasContextReturn;
      }
      if (kind === '2d') {
        return {
          save: vi.fn(),
          restore: vi.fn(),
          scale: vi.fn(),
          beginPath: vi.fn(),
          closePath: vi.fn(),
          rect: vi.fn(),
          clip: vi.fn(),
          fillRect: vi.fn(),
          moveTo: vi.fn(),
          lineTo: vi.fn(),
          stroke: vi.fn(),
          fill: vi.fn(),
          arc: vi.fn(),
          ellipse: vi.fn(),
          fillText: vi.fn(),
          setLineDash: vi.fn(),
          drawImage: vi.fn(),
          createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
          lineCap: 'round',
          lineJoin: 'round',
          lineWidth: 1,
          strokeStyle: '#000',
          fillStyle: '#000',
          font: '10px sans-serif',
        } as unknown as CanvasContextReturn;
      }
      return null;
    } as unknown as typeof HTMLCanvasElement.prototype.getContext);

    await act(async () => {
      render(React.createElement(StudioInteractive3DViewport, { exercise: sample, compact: true }));
    });

    await waitFor(() =>
      expect(screen.getByTestId('studio-interactive-3d-viewport')).toHaveAttribute(
        'data-render-backend',
        'webgpu',
      ),
    );
  });

  it('renders WGSL & WebGL2 Contact Soft Shadow floor receiver (role 10) and Ward-GGX Anisotropic Brass/Chrome Coil Highlights (studio-ultra-aniso-pbr mode 5)', async () => {
    expect(STUDIO_3D_WGSL_SHADER).toContain('fn dAnisotropicGgx');
    expect(STUDIO_3D_WGSL_SHADER).toContain('if (role == 10)');
    expect(STUDIO_3D_WGSL_SHADER).toContain('shaderMode == 5');
    expect(STUDIO_3D_WGSL_SHADER).toContain('0.085');
    expect(STUDIO_3D_WGSL_SHADER).toContain('0.34');

    expect(STUDIO_3D_FRAGMENT_SHADER).toContain('float dAnisotropicGgx');
    expect(STUDIO_3D_FRAGMENT_SHADER).toContain('if (role == 10)');
    expect(STUDIO_3D_FRAGMENT_SHADER).toContain('uShaderMode == 5');
    expect(STUDIO_3D_FRAGMENT_SHADER).toContain('0.085');
    expect(STUDIO_3D_FRAGMENT_SHADER).toContain('0.34');

    const brassAndShadowQuads: StudioQuadFace[] = [
      {
        verts: [
          [-0.4, -0.04, 0.27],
          [0.4, -0.04, 0.27],
          [0.4, 0.04, 0.27],
          [-0.4, 0.04, 0.27],
        ],
        baseRgb: [184, 96, 62],
        alpha: 1,
        spec: 0.62,
        materialRole: 'brass',
      },
      {
        verts: [
          [-1.34, -0.58, 0.002],
          [1.34, -0.58, 0.002],
          [1.34, 0.58, 0.002],
          [-1.34, 0.58, 0.002],
        ],
        baseRgb: [34, 42, 37],
        alpha: 0.44,
        spec: 0,
        depthBias: 0.012,
        materialRole: 'floor-shadow',
      },
    ];

    const packed = triangulateAndWeldQuads(brassAndShadowQuads);
    expect(packed.opaqueVertexCount).toBe(6);
    expect(packed.translucentVertexCount).toBe(6);
    // Brass roleId = 7 in opaque stream; Floor-shadow roleId = 10 in translucent stream
    expect(packed.opaqueData[10]).toBe(7);
    expect(packed.translucentData[10]).toBe(10);

    const webgpuHarness = createMockWebGPUHarness();
    const renderer = await Studio3DWebGPURenderer.create({
      targetCanvas: webgpuHarness.canvas,
      gpu: webgpuHarness.gpu,
    });
    expect(renderer).not.toBeNull();

    const res = renderer!.render({
      quads: brassAndShadowQuads,
      camera: {
        camPos: [0, -2.4, 1.3],
        camFwd: [0, 0.92, -0.39],
        camRight: [1, 0, 0],
        camUp: [0, 0.39, 0.92],
        focal: 540,
        width: 560,
        height: 292,
        dpr: 2,
      },
      keyDir: [0.44, -0.38, 0.81],
      fillDir: [-0.52, 0.42, 0.74],
      shader: 'studio-ultra-aniso-pbr',
    });
    expect(res.ok).toBe(true);
    expect(res.triangles).toBe(4);

    // Uniform buffer slot u[3] encodes shaderMode == 5 ('studio-ultra-aniso-pbr')
    const uniformWriteCall = webgpuHarness.queue.writeBuffer.mock.calls[0];
    const uniformFloats = uniformWriteCall?.[2] as Float32Array;
    expect(uniformFloats[3]).toBe(5);
    // Both opaque (brass coil) and translucent (floor soft shadow) passes must draw
    expect(webgpuHarness.pass.draw).toHaveBeenCalledTimes(2);
    renderer!.dispose();
  });

  it('uploads atelierComputeWorker packed Float32Array directly into WebGPU GPUBuffer zero-copy without unpacking StudioQuadFace[]', async () => {
    const { buildViewportMeshPrefetchPayload, buildContactSoftShadowFloorQuad } = await import(
      './atelierGlbViewportGeometry'
    );
    const {
      clearTessellationPrefetchCacheForTests,
      prefetchSimdTessellatedMeshOffThread,
    } = await import('./atelierWorkerClient');

    clearTessellationPrefetchCacheForTests();
    const sampleExercise = INITIAL_EXERCISES[0]!;
    const payload = buildViewportMeshPrefetchPayload({
      exercise: sampleExercise,
      autoPlay: true,
    });
    expect(payload.quadCount).toBeGreaterThan(0);
    expect(payload.quadMatIn.length).toBe(payload.quadCount * 4);

    const entry = await prefetchSimdTessellatedMeshOffThread({
      cacheKey: payload.cacheKey,
      packedQuadsIn: payload.packedQuadsIn,
      quadMatIn: payload.quadMatIn,
      quadCount: payload.quadCount,
      curvatureStrength: 0.76,
      aoIntensity: 0.52,
    });

    expect(entry.outQuadCount).toBe(payload.quadCount * 4);
    expect(entry.gpuOpaqueVertexCount).toBe(entry.outQuadCount * 6);
    expect(entry.gpuOpaqueTriangleCount).toBe(entry.outQuadCount * 2);
    expect(entry.gpuOpaqueVerticesOut.length).toBe(entry.gpuOpaqueVertexCount * FLOATS_PER_VERTEX);

    const webgpuHarness = createMockWebGPUHarness();
    const renderer = await Studio3DWebGPURenderer.create({
      targetCanvas: webgpuHarness.canvas,
      gpu: webgpuHarness.gpu,
    });
    expect(renderer).not.toBeNull();

    const floorShadow = buildContactSoftShadowFloorQuad('reformer');
    const zeroCopyResult = renderer!.renderPackedGpuBuffer({
      gpuOpaqueVertices: entry.gpuOpaqueVerticesOut,
      gpuOpaqueVertexCount: entry.gpuOpaqueVertexCount,
      gpuOpaqueTriangles: entry.gpuOpaqueTriangleCount,
      translucentQuads: [floorShadow],
      camera: {
        camPos: [0, -2.4, 1.3],
        camFwd: [0, 0.92, -0.39],
        camRight: [1, 0, 0],
        camUp: [0, 0.39, 0.92],
        focal: 540,
        width: 560,
        height: 292,
        dpr: 2,
      },
      keyDir: [0.44, -0.38, 0.81],
      fillDir: [-0.52, 0.42, 0.74],
      shader: 'studio-ultra-aniso-pbr',
    });

    expect(zeroCopyResult).toEqual({
      ok: true,
      triangles: entry.gpuOpaqueTriangleCount + 2,
      pixelWidth: 1120,
      pixelHeight: 584,
    });
    expect(renderer!.getLastUploadMode()).toBe('zero-copy-worker-vbo');

    // writeBuffer call[0] = uniformBuffer, call[1] = opaqueVbo (exact worker Float32Array identity!), call[2] = translucentVbo
    const opaqueWriteData = webgpuHarness.queue.writeBuffer.mock.calls[1]?.[2] as Float32Array;
    expect(opaqueWriteData.buffer).toBe(entry.gpuOpaqueVerticesOut.buffer);
    expect(opaqueWriteData.byteLength).toBe(
      entry.gpuOpaqueVertexCount * FLOATS_PER_VERTEX * Float32Array.BYTES_PER_ELEMENT,
    );
    expect(webgpuHarness.pass.draw).toHaveBeenNthCalledWith(1, entry.gpuOpaqueVertexCount);
    expect(webgpuHarness.pass.draw).toHaveBeenNthCalledWith(2, 6);

    // Also verify direct-packed-quads streamer path (`packedTessellatedQuads`) without StudioQuadFace[] allocation
    const directPackedResult = renderer!.render({
      quads: [floorShadow],
      packedTessellatedQuads: entry.packedQuadsOut,
      packedTessellatedQuadCount: entry.outQuadCount,
      packedSourceQuadMeta: payload.quadMatIn,
      camera: {
        camPos: [0, -2.4, 1.3],
        camFwd: [0, 0.92, -0.39],
        camRight: [1, 0, 0],
        camUp: [0, 0.39, 0.92],
        focal: 540,
        width: 560,
        height: 292,
        dpr: 2,
      },
      keyDir: [0.44, -0.38, 0.81],
      fillDir: [-0.52, 0.42, 0.74],
      shader: 'studio-ultra-aniso-pbr',
    });
    expect(directPackedResult.ok).toBe(true);
    expect(directPackedResult.triangles).toBe(entry.gpuOpaqueTriangleCount + 2);
    expect(renderer!.getLastUploadMode()).toBe('direct-packed-quads');

    renderer!.dispose();
  });

  it('dispatches WGSL @compute 1:4 Phong curved tessellation directly into WebGPU STORAGE|VERTEX GPUBuffer without CPU subdivision or readback', async () => {
    expect(STUDIO_3D_WGSL_TESSELLATION_COMPUTE_SHADER).toContain('@compute @workgroup_size(64)');
    expect(STUDIO_3D_WGSL_TESSELLATION_COMPUTE_SHADER).toContain('fn csTessellateMain');
    expect(STUDIO_3D_WGSL_TESSELLATION_COMPUTE_SHADER).toContain(
      'var<storage, read_write> verticesOut',
    );

    const { buildViewportMeshPrefetchPayload, buildContactSoftShadowFloorQuad } = await import(
      './atelierGlbViewportGeometry'
    );
    const sampleExercise = INITIAL_EXERCISES[0]!;
    const payload = buildViewportMeshPrefetchPayload({
      exercise: sampleExercise,
      autoPlay: true,
    });
    expect(payload.quadCount).toBeGreaterThan(0);

    const webgpuHarness = createMockWebGPUHarness();
    const renderer = await Studio3DWebGPURenderer.create({
      targetCanvas: webgpuHarness.canvas,
      gpu: webgpuHarness.gpu,
    });
    expect(renderer).not.toBeNull();
    expect(renderer!.hasComputeTessellation()).toBe(true);
    expect(webgpuHarness.createdComputePipelines).toHaveLength(1);

    const floorShadow = buildContactSoftShadowFloorQuad('reformer');
    const computeResult = renderer!.render({
      quads: [floorShadow],
      computeBaseQuadsIn: payload.packedQuadsIn,
      computeBaseQuadMatIn: payload.quadMatIn,
      computeBaseQuadCount: payload.quadCount,
      computeCurvatureStrength: 0.76,
      computeAoIntensity: 0.52,
      camera: {
        camPos: [0, -2.4, 1.3],
        camFwd: [0, 0.92, -0.39],
        camRight: [1, 0, 0],
        camUp: [0, 0.39, 0.92],
        focal: 540,
        width: 560,
        height: 292,
        dpr: 2,
      },
      keyDir: [0.44, -0.38, 0.81],
      fillDir: [-0.52, 0.42, 0.74],
      shader: 'studio-ultra-aniso-pbr',
    });

    const expectedWorkgroups = Math.ceil(payload.quadCount / 64);
    const expectedOpaqueVertices = payload.quadCount * 24;
    const expectedOpaqueTriangles = payload.quadCount * 8;

    expect(computeResult).toEqual({
      ok: true,
      triangles: expectedOpaqueTriangles + 2,
      pixelWidth: 1120,
      pixelHeight: 584,
    });
    expect(renderer!.getLastUploadMode()).toBe('wgsl-compute-tessellation');
    expect(renderer!.getLastComputeWorkgroups()).toBe(expectedWorkgroups);
    expect(webgpuHarness.encoder.beginComputePass).toHaveBeenCalledTimes(1);
    expect(webgpuHarness.computePass.dispatchWorkgroups).toHaveBeenCalledWith(expectedWorkgroups);
    expect(webgpuHarness.pass.draw).toHaveBeenNthCalledWith(1, expectedOpaqueVertices);
    expect(webgpuHarness.pass.draw).toHaveBeenNthCalledWith(2, 6);

    // Verify mathematical parity of the WGSL @compute Phong displacement & AO kernel
    const cpuRefVertices = evaluateWgslComputeTessellationCpuReference({
      baseQuadsIn: payload.packedQuadsIn,
      baseQuadMatIn: payload.quadMatIn,
      baseQuadCount: payload.quadCount,
      curvatureStrength: 0.76,
      aoIntensity: 0.52,
    });
    expect(cpuRefVertices.length).toBe(expectedOpaqueVertices * FLOATS_PER_VERTEX);
    for (let v = 0; v < Math.min(48, expectedOpaqueVertices); v += 1) {
      const base = v * FLOATS_PER_VERTEX;
      const nx = cpuRefVertices[base + 3]!;
      const ny = cpuRefVertices[base + 4]!;
      const nz = cpuRefVertices[base + 5]!;
      const normLen = Math.hypot(nx, ny, nz);
      expect(normLen).toBeGreaterThan(0.99);
      expect(normLen).toBeLessThan(1.01);
    }

    renderer!.dispose();
  });

  it('deforms reformer carriage, spring coils, and articulated mannequin inside WGSL @compute while uploading static rig buffers only once across 30 animation frames', async () => {
    expect(STUDIO_3D_WGSL_TESSELLATION_COMPUTE_SHADER).toContain('carriageTravelM: f32');
    expect(STUDIO_3D_WGSL_TESSELLATION_COMPUTE_SHADER).toContain('springStretchRatio: f32');
    expect(STUDIO_3D_WGSL_TESSELLATION_COMPUTE_SHADER).toContain('mannequinPitchRad: f32');
    expect(STUDIO_3D_WGSL_TESSELLATION_COMPUTE_SHADER).toContain('fn readDeformedCorner');

    const {
      buildStaticGpuRigComputePayload,
      clearStaticGpuRigCacheForTests,
      resolveStaticGpuRigKinematics,
      buildContactSoftShadowFloorQuad,
    } = await import('./atelierGlbViewportGeometry');
    const { parseApparatusDynamicGlb } = await import('./apparatusDynamicGlbLoader');
    const fs = await import('node:fs');
    const path = await import('node:path');

    clearStaticGpuRigCacheForTests();
    const glbBytes = fs.readFileSync(
      path.resolve(__dirname, '../../public/models/atelier/pilates_atelier_apparatus_suite.glb'),
    );
    const glbAsset = parseApparatusDynamicGlb(
      glbBytes.buffer.slice(glbBytes.byteOffset, glbBytes.byteOffset + glbBytes.byteLength),
    );

    const rigPayload = buildStaticGpuRigComputePayload({
      asset: glbAsset,
      apparatus: 'reformer',
      springToken: '2R',
      showMannequin: true,
    });
    expect(rigPayload.baseQuadCount).toBeGreaterThan(20);

    // Confirm deform tags (carriage = 1, spring coil = 2, mannequin = 3) are encoded in mat.y
    const seenTags = new Set<number>();
    for (let qi = 0; qi < rigPayload.baseQuadCount; qi += 1) {
      const rawRole = rigPayload.baseQuadMatIn[qi * 4 + 1]!;
      seenTags.add(Math.floor(rawRole / WGSL_DEFORM_TAG_STRIDE));
    }
    expect(seenTags.has(WGSL_DEFORM_TAG_CARRIAGE_X)).toBe(true);
    expect(seenTags.has(WGSL_DEFORM_TAG_SPRING_COIL)).toBe(true);
    expect(seenTags.has(WGSL_DEFORM_TAG_MANNEQUIN)).toBe(true);

    const webgpuHarness = createMockWebGPUHarness();
    const renderer = await Studio3DWebGPURenderer.create({
      targetCanvas: webgpuHarness.canvas,
      gpu: webgpuHarness.gpu,
    });
    expect(renderer).not.toBeNull();

    const floorShadow = buildContactSoftShadowFloorQuad('reformer');
    const camera = {
      camPos: [0, -2.4, 1.3] as const,
      camFwd: [0, 0.92, -0.39] as const,
      camRight: [1, 0, 0] as const,
      camUp: [0, 0.39, 0.92] as const,
      focal: 540,
      width: 560,
      height: 292,
      dpr: 2,
    };

    // Animate 30 carriage + spring + mannequin frames: static rig storage buffers upload ONLY on frame 0!
    for (let frame = 0; frame < 30; frame += 1) {
      const t = frame / 29;
      const travelMeters = 0.44 * t;
      const kinematics = resolveStaticGpuRigKinematics({
        rigPayload,
        apparatus: 'reformer',
        travelMeters,
        springStretchRatio: 1 + 0.85 * t,
        pedalDeg: 0,
        ptbDeg: 0,
        mannequinPose: {
          offsetX: travelMeters,
          offsetZ: 0.03 * Math.sin(t * Math.PI),
          pitchDeg: 18 * t,
          rollDeg: 6 * t,
        },
      });
      const res = renderer!.render({
        quads: [floorShadow],
        computeBaseQuadsIn: rigPayload.baseQuadsIn,
        computeBaseQuadMatIn: rigPayload.baseQuadMatIn,
        computeBaseQuadCount: rigPayload.baseQuadCount,
        computeStaticRigKey: rigPayload.staticRigKey,
        computeKinematics: kinematics,
        computeCurvatureStrength: 0.76,
        computeAoIntensity: 0.52,
        camera,
        keyDir: [0.44, -0.38, 0.81],
        fillDir: [-0.52, 0.42, 0.74],
        shader: 'studio-ultra-aniso-pbr',
      });
      expect(res.ok).toBe(true);
    }

    expect(renderer!.getComputeStaticRigStats()).toEqual({
      uploads: 1,
      reusedFrames: 29,
      activeKey: rigPayload.staticRigKey,
    });
    expect(webgpuHarness.encoder.beginComputePass).toHaveBeenCalledTimes(30);

    // Verify deformed vertex displacement & clean unpacked material roleId (0..10) between rest and extended carriage
    const restVerts = evaluateWgslComputeTessellationCpuReference({
      baseQuadsIn: rigPayload.baseQuadsIn,
      baseQuadMatIn: rigPayload.baseQuadMatIn,
      baseQuadCount: rigPayload.baseQuadCount,
      kinematics: resolveStaticGpuRigKinematics({
        rigPayload,
        apparatus: 'reformer',
        travelMeters: 0,
        springStretchRatio: 1,
        pedalDeg: 0,
        ptbDeg: 0,
        mannequinPose: { offsetX: 0, offsetZ: 0, pitchDeg: 0, rollDeg: 0 },
      }),
    });
    const movedVerts = evaluateWgslComputeTessellationCpuReference({
      baseQuadsIn: rigPayload.baseQuadsIn,
      baseQuadMatIn: rigPayload.baseQuadMatIn,
      baseQuadCount: rigPayload.baseQuadCount,
      kinematics: resolveStaticGpuRigKinematics({
        rigPayload,
        apparatus: 'reformer',
        travelMeters: 0.42,
        springStretchRatio: 1.78,
        pedalDeg: 0,
        ptbDeg: 0,
        mannequinPose: { offsetX: 0.42, offsetZ: 0.04, pitchDeg: 22, rollDeg: 8 },
      }),
    });

    let displacedVertices = 0;
    let minRole = Number.POSITIVE_INFINITY;
    let maxRole = Number.NEGATIVE_INFINITY;
    const totalVerts = rigPayload.baseQuadCount * 24;
    for (let v = 0; v < totalVerts; v += 1) {
      const base = v * FLOATS_PER_VERTEX;
      const unpackedRole = movedVerts[base + 10]!;
      if (unpackedRole < minRole) minRole = unpackedRole;
      if (unpackedRole > maxRole) maxRole = unpackedRole;
      if (Math.abs(movedVerts[base]! - restVerts[base]!) > 0.05) {
        displacedVertices += 1;
      }
    }
    expect(minRole).toBeGreaterThanOrEqual(0);
    expect(maxRole).toBeLessThanOrEqual(10);
    expect(displacedVertices).toBeGreaterThan(40);

    renderer!.dispose();
  });

  it('couples WGSL and WebGL2 floor Contact Soft Shadow (role 10) umbra/penumbra center and elliptical radii in real time to carriage travel and mannequin pitch', async () => {
    expect(STUDIO_3D_WGSL_SHADER).toContain('let shadowTravelM = clamp(u.camFwd.w');
    expect(STUDIO_3D_WGSL_SHADER).toContain('let shadowPitchRad = clamp(u.camRight.w');
    expect(STUDIO_3D_WGSL_SHADER).toContain('let majorRadiusScale = clamp(');
    expect(STUDIO_3D_FRAGMENT_SHADER).toContain('uniform vec4 uShadowKinematics;');
    expect(STUDIO_3D_FRAGMENT_SHADER).toContain('float majorRadiusScale = clamp(');

    const restProfile = evaluateDynamicContactShadowProfile();
    expect(restProfile.centerShiftX).toBe(0);
    expect(restProfile.majorRadiusScale).toBe(1);
    expect(restProfile.minorRadiusScale).toBe(1);
    expect(restProfile.liftAttenuation).toBe(1);

    const extendedProfile = evaluateDynamicContactShadowProfile({
      carriageTravelM: 0.44,
      mannequinPitchRad: 0.36,
      springStretchDelta: 0.82,
      mannequinLiftZ: 0.14,
    });
    expect(extendedProfile.centerShiftX).toBeGreaterThan(0.22);
    expect(extendedProfile.majorRadiusScale).toBeGreaterThan(1.28);
    expect(extendedProfile.penumbraSpread).toBeGreaterThan(1.08);
    expect(extendedProfile.liftAttenuation).toBeLessThan(0.96);

    const { buildContactSoftShadowFloorQuad } = await import('./atelierGlbViewportGeometry');
    const floorShadow = buildContactSoftShadowFloorQuad('reformer');
    const camera = {
      camPos: [0, -2.4, 1.3] as const,
      camFwd: [0, 0.92, -0.39] as const,
      camRight: [1, 0, 0] as const,
      camUp: [0, 0.39, 0.92] as const,
      focal: 540,
      width: 560,
      height: 292,
      dpr: 2,
    };

    const webgpuHarness = createMockWebGPUHarness();
    const webgpuRenderer = await Studio3DWebGPURenderer.create({
      targetCanvas: webgpuHarness.canvas,
      gpu: webgpuHarness.gpu,
    });
    expect(webgpuRenderer).not.toBeNull();

    const gpuRes = webgpuRenderer!.render({
      quads: [floorShadow],
      contactShadowKinematics: {
        carriageTravelM: 0.44,
        mannequinPitchRad: 0.36,
        springStretchDelta: 0.82,
        mannequinLiftZ: 0.14,
      },
      camera,
      keyDir: [0.44, -0.38, 0.81],
      fillDir: [-0.52, 0.42, 0.74],
      shader: 'studio-ultra-aniso-pbr',
    });
    expect(gpuRes.ok).toBe(true);
    const uFloats = webgpuHarness.queue.writeBuffer.mock.calls[0]?.[2] as Float32Array;
    expect(uFloats[7]).toBeCloseTo(0.44, 4);
    expect(uFloats[11]).toBeCloseTo(0.36, 4);
    expect(uFloats[15]).toBeCloseTo(0.82, 4);
    expect(uFloats[23]).toBeCloseTo(0.14, 4);
    webgpuRenderer!.dispose();

    const webglHarness = createMockWebGL2Canvas();
    const webglRenderer = Studio3DWebGL2Renderer.create(webglHarness.canvas);
    expect(webglRenderer).not.toBeNull();
    const glRes = webglRenderer!.render({
      quads: [floorShadow],
      contactShadowKinematics: {
        carriageTravelM: 0.38,
        mannequinPitchRad: -0.24,
        springStretchDelta: 0.65,
        mannequinLiftZ: 0.08,
      },
      camera,
      keyDir: [0.44, -0.38, 0.81],
      fillDir: [-0.52, 0.42, 0.74],
      shader: 'studio-ultra-aniso-pbr',
    });
    expect(glRes.ok).toBe(true);
    expect(webglHarness.gl.uniform4f).toHaveBeenCalledTimes(2);
    webglRenderer!.dispose();
  });
});
