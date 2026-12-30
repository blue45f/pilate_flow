// Both variants use explicit gradients: the material and projection branches can
// vary within a pixel quad. Nearly axis-aligned faces pay for a single projection.
export const studioSurfaceGlsl = /* glsl */ `
uniform highp sampler2D uStudioSurface;

vec2 sampleStudioSurface(vec3 p, vec3 dx, vec3 dy, vec2 tilesPerMeter) {
  vec3 w = abs(cross(dx, dy));
  w /= max(max(max(w.x, w.y), w.z), 1.0e-16);
  w *= w;
  w *= w;
  w /= max(dot(w, vec3(1.0)), 1.0e-8);
  vec2 detail = vec2(0.0);
  if (w.x > 0.003) {
    detail += w.x * textureGrad(uStudioSurface, p.yz * tilesPerMeter, dx.yz * tilesPerMeter, dy.yz * tilesPerMeter).rg;
  }
  if (w.y > 0.003) {
    detail += w.y * textureGrad(uStudioSurface, p.xz * tilesPerMeter, dx.xz * tilesPerMeter, dy.xz * tilesPerMeter).rg;
  }
  if (w.z > 0.003) {
    detail += w.z * textureGrad(uStudioSurface, p.xy * tilesPerMeter, dx.xy * tilesPerMeter, dy.xy * tilesPerMeter).rg;
  }
  return detail - vec2(0.5);
}
`;

export const studioSurfaceWgsl = /* wgsl */ `
@group(0) @binding(1) var studioSurface: texture_2d<f32>;
@group(0) @binding(2) var studioSampler: sampler;

fn sampleStudioSurface(p: vec3<f32>, dx: vec3<f32>, dy: vec3<f32>, tilesPerMeter: vec2<f32>) -> vec2<f32> {
  var w = abs(cross(dx, dy));
  w /= max(max(max(w.x, w.y), w.z), 1.0e-16);
  w *= w;
  w *= w;
  w /= max(dot(w, vec3<f32>(1.0)), 1.0e-8);
  var detail = vec2<f32>(0.0);
  if (w.x > 0.003) {
    detail += w.x * textureSampleGrad(studioSurface, studioSampler, p.yz * tilesPerMeter, dx.yz * tilesPerMeter, dy.yz * tilesPerMeter).rg;
  }
  if (w.y > 0.003) {
    detail += w.y * textureSampleGrad(studioSurface, studioSampler, p.xz * tilesPerMeter, dx.xz * tilesPerMeter, dy.xz * tilesPerMeter).rg;
  }
  if (w.z > 0.003) {
    detail += w.z * textureSampleGrad(studioSurface, studioSampler, p.xy * tilesPerMeter, dx.xy * tilesPerMeter, dy.xy * tilesPerMeter).rg;
  }
  return detail - vec2<f32>(0.5);
}
`;
