/**
 * Share the specular slot with a character flag. A negative value marks an
 * instructor triangle. Its absolute value is still the specular weight.
 * Material IDs, deformation tags, wire corners and the 64-byte stride stay intact.
 */
export function packStudioSpecular(weight: number, characterSurface?: boolean): number {
  return characterSurface ? -Math.max(weight, 1e-6) : Math.max(0, weight);
}

// The same three tones and narrow inner rim on both backends. All normals,
// lighting and view vectors use Studio Z-up world space. Evaluate derivatives
// outside non-uniform material branches so small faces stay stable in motion.
export function characterShading(backend: 'glsl' | 'wgsl') {
  const glsl = backend === 'glsl';
  const scalar = glsl ? 'float' : 'let';
  const vector = glsl ? 'vec3' : 'let';
  const vec3 = glsl ? 'vec3' : 'vec3<f32>';
  const local = glsl ? 'vec3' : 'var';
  const mutableScalar = glsl ? 'float' : 'var';
  const mode = glsl ? 'uShaderMode' : 'shaderMode';
  const spec = glsl ? 'vMat.z' : 'in.mat.z';
  return {
    lighting: `
  ${scalar} toonLight = 0.30 + rawNdl * 0.25 + portrait * 0.45 + N.z * 0.14;
  ${scalar} bandWidth = clamp(fwidth(toonLight) * 0.88, 0.078, 0.145);
  ${scalar} edgeWidth = clamp(fwidth(NdotV) * 0.75, 0.024, 0.11);
`,
    condition: `${mode} == 0 && ${spec} < 0.0 && (role == 1 || role == 2 || role == 3 || role == 8)`,
    shade: `
    ${scalar} middle = smoothstep(0.31 - bandWidth, 0.31 + bandWidth, toonLight);
    ${scalar} high = smoothstep(0.68 - bandWidth, 0.68 + bandWidth, toonLight);
    ${mutableScalar} outline = 1.0 - smoothstep(0.11 - edgeWidth, 0.25 + edgeWidth, NdotV);
    ${scalar} facing = smoothstep(-0.21, 0.45, rawNdl + N.z * 0.36);
    ${local} shadowTone = base * ${vec3}(0.86, 0.77, 0.81) + ${vec3}(0.015, 0.012, 0.016);
    ${local} middleTone = base * ${vec3}(1.035, 0.935, 0.995) + ${vec3}(0.018, 0.009, 0.022);
    ${local} lightTone = base * ${vec3}(1.125, 1.00, 1.03) + ${vec3}(0.038, 0.017, 0.038);
    if (role == 2) {
      shadowTone = base * 0.80 + ${vec3}(0.014, 0.009, 0.012);
      middleTone = base * 1.00 + ${vec3}(0.033, 0.022, 0.018);
      lightTone = base * 1.14 + ${vec3}(0.072, 0.049, 0.039);
    } else if (role == 3) {
      ${scalar} darkFabric = 1.0 - smoothstep(0.18, 0.61, dot(base, ${vec3}(0.2126, 0.7152, 0.0722)));
      shadowTone = base * ${vec3}(0.78, 0.73, 0.78) + ${vec3}(0.017, 0.022, 0.023);
      middleTone = base * 0.95 + darkFabric * ${vec3}(0.032, 0.048, 0.044);
      lightTone = base * 1.06 + darkFabric * ${vec3}(0.078, 0.102, 0.096);
    } else if (role == 8) {
      // The eyes and lips already carry illustrated catchlights in the mesh.
      outline = 0.0;
      shadowTone = base * ${vec3}(0.91, 0.90, 0.91);
      middleTone = base * 0.98;
      lightTone = base * 1.03;
    }
    ${vector} tones = mix(mix(shadowTone, middleTone, middle), lightTone, high);
    ${vector} ink = tones * ${vec3}(0.65, 0.54, 0.62);
    ${vector} reflected = ${vec3}(1.00, 0.90, 0.78) * (outline * facing * 0.14);
    col = mix(tones, ink, outline * (1.0 - facing)) * (0.66 + 0.34 * ao)
      + reflected + base * bodyEmissiveLift;
`,
  };
}
