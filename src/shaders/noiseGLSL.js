// Shared GLSL procedural noise, 3D Voronoi beveled stone scales, sedimentary canyon mesas,
// biome blending, and carapace height mirrored 1:1 with src/utils/noise.js.

export const COMMON_NOISE_GLSL = /* glsl */ `
float hash21(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

vec2 hash22(vec2 p) {
  return vec2(
    fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123),
    fract(sin(dot(p, vec2(269.5, 183.3))) * 43758.5453123)
  );
}

vec3 hash33(vec3 p) {
  p = vec3(
    dot(p, vec3(127.1, 311.7, 74.7)),
    dot(p, vec3(269.5, 183.3, 246.1)),
    dot(p, vec3(113.5, 271.9, 124.6))
  );
  return fract(sin(p) * 43758.5453123);
}

float hash31(vec3 p) {
  return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123);
}

float valueNoise2D(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm2D_3(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    v += amp * valueNoise2D(p);
    p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.02;
    amp *= 0.5;
  }
  return v;
}

float fbm2D_4(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    v += amp * valueNoise2D(p);
    p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.02;
    amp *= 0.5;
  }
  return v;
}

float ridgedFbm2D_3(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    float n = 1.0 - abs(valueNoise2D(p) * 2.0 - 1.0);
    v += amp * n * n;
    p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.05;
    amp *= 0.5;
  }
  return v;
}

float ridgedFbm2D_4(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    float n = 1.0 - abs(valueNoise2D(p) * 2.0 - 1.0);
    v += amp * n * n;
    p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.05;
    amp *= 0.5;
  }
  return v;
}

vec2 voronoiScute(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float md1 = 8.0;
  float md2 = 8.0;
  float cellId = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 r = hash22(i + g);
      vec2 d = g + r * 0.72 + 0.14 - f;
      float dist = length(d);
      if (dist < md1) {
        md2 = md1;
        md1 = dist;
        cellId = hash21(i + g + vec2(17.0, 31.0));
      } else if (dist < md2) {
        md2 = dist;
      }
    }
  }
  return vec2(md2 - md1, cellId);
}

// 3D Voronoi for chiseled polygonal reptilian stone scales on the World Turtle Head & Neck!
// Returns vec2(edgeDist, cellId)
vec2 voronoi3D(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  float md1 = 8.0;
  float md2 = 8.0;
  float cid = 0.0;
  for (int z = -1; z <= 1; z++) {
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec3 g = vec3(float(x), float(y), float(z));
        vec3 r = hash33(i + g);
        vec3 d = g + r * 0.75 + 0.12 - f;
        float dist = length(d);
        if (dist < md1) {
          md2 = md1;
          md1 = dist;
          cid = hash31(i + g + vec3(13.0, 29.0, 47.0));
        } else if (dist < md2) {
          md2 = dist;
        }
      }
    }
  }
  return vec2(md2 - md1, cid);
}
`;

export const CARAPACE_MATH_GLSL = /* glsl */ `
const float SHELL_RX = 205.0;
const float SHELL_RZ = 250.0;
const float SHELL_DOME_H = 54.0;

vec4 getBiomeWeightsGLSL(vec2 xz) {
  float warp = (fbm2D_3(xz * 0.011 + vec2(3.1, -1.7)) - 0.5) * 22.0;
  float zw = xz.y + warp;
  float wRain = smoothstep(44.0, 68.0, zw);
  float wAlp = smoothstep(-48.0, -24.0, zw) * (1.0 - smoothstep(44.0, 68.0, zw));
  float wVolc = smoothstep(-142.0, -116.0, zw) * (1.0 - smoothstep(-48.0, -24.0, zw));
  float wBio = 1.0 - smoothstep(-142.0, -116.0, zw);
  float s = wRain + wAlp + wVolc + wBio + 1e-5;
  return vec4(wRain, wAlp, wVolc, wBio) / s;
}

float getGorgeCenterXGLSL(float z) {
  float damp = smoothstep(16.0, 95.0, abs(z - 58.0));
  return (sin(z * 0.016) * 24.0 + cos(z * 0.008) * 10.0) * (0.35 + 0.65 * damp);
}

vec2 getMesaInfoGLSL(vec2 xz) {
  float zBand = smoothstep(72.0, 48.0, xz.y) * (1.0 - smoothstep(14.0, -14.0, xz.y));
  float gorgeX = getGorgeCenterXGLSL(xz.y);
  float distCenter = abs(xz.x - gorgeX);
  float sideMask = smoothstep(12.0, 34.0, distCenter);

  float butteNoise = fbm2D_4(xz * vec2(0.025, 0.024) + vec2(1.4, -2.1));
  float rawMesa = clamp((butteNoise - 0.20) * 2.5, 0.0, 1.0);
  float strata = 4.0;
  float stepped = min(0.84, (floor(rawMesa * strata) + smoothstep(0.14, 0.86, fract(rawMesa * strata))) / strata);

  float mesaMask = zBand * sideMask * smoothstep(0.06, 0.30, rawMesa);
  float mesaHeight = (8.0 + stepped * 26.0) * mesaMask;
  return vec2(mesaHeight, mesaMask);
}

// Returns vec4(heightY, scuteFissure, gorgeMask, mesaMask)
vec4 evalCarapaceGLSL(vec2 xz, out vec4 biomes, out float outRimMask) {
  vec2 n = vec2(xz.x / SHELL_RX, xz.y / SHELL_RZ);
  float r2 = dot(n, n);
  float r = sqrt(r2);

  float inside = max(0.0, 1.0 - r2);
  float dome = pow(inside, 0.56) * SHELL_DOME_H;
  float rimMask = smoothstep(1.0, 0.72, r);
  outRimMask = rimMask;

  vec2 sc = voronoiScute(xz * 0.014);
  float scuteFissure = smoothstep(0.0, 0.14, sc.x);
  float scutePlateau = (scuteFissure * 5.8 + (sc.y - 0.5) * 3.5) * rimMask;

  biomes = getBiomeWeightsGLSL(xz);
  float baseFbm = fbm2D_4(xz * 0.018);
  float alpRidge = ridgedFbm2D_4(xz * 0.022 + vec2(5.2, -2.4));
  float volcRidge = ridgedFbm2D_3(xz * 0.021 + vec2(1.0, 7.0));
  float bioMound = fbm2D_3(xz * 0.026 + vec2(-4.1, 8.3));

  float cliffStep = smoothstep(66.0, 48.0, xz.y) * 22.0 * rimMask;

  float rainH = baseFbm * 14.0 - 4.0;
  float alpH = alpRidge * 34.0 - 5.0;
  float volcH = volcRidge * 26.0 - 7.0;
  float bioH = bioMound * 16.0 - 4.0;

  float relief = (
    rainH * biomes.x +
    alpH * biomes.y +
    volcH * biomes.z +
    bioH * biomes.w
  ) * rimMask + cliffStep;

  vec2 mesa = getMesaInfoGLSL(xz);
  relief += mesa.x * rimMask;

  float gorgeX = getGorgeCenterXGLSL(xz.y);
  float dx = abs(xz.x - gorgeX);
  float gorgeWidth = 15.0 + biomes.z * 13.0 + biomes.x * 4.0;
  float gorgeMask = (1.0 - smoothstep(gorgeWidth * 0.35, gorgeWidth * 1.35, dx)) * rimMask;
  float gorgeDepth = 11.5 * biomes.x + 15.0 * biomes.y + 26.0 * biomes.z + 12.0 * biomes.w;
  relief -= gorgeMask * gorgeDepth;

  float rimDrop = -smoothstep(0.88, 1.03, r) * 20.0;
  float y = dome + scutePlateau + relief + rimDrop;
  return vec4(y, scuteFissure, gorgeMask, mesa.y * rimMask);
}
`;
