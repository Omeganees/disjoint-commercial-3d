// Deterministic procedural noise & shared World Turtle carapace/mesa/biome height math.
// Mirrored identically in src/shaders/noiseGLSL.js for 1:1 CPU/GPU alignment.

export function clamp(x, minVal, maxVal) {
  return x < minVal ? minVal : (x > maxVal ? maxVal : x);
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

export function mix(a, b, t) {
  return a + (b - a) * t;
}

export function fract(x) {
  return x - Math.floor(x);
}

export function hash2(px, py) {
  const d1 = px * 127.1 + py * 311.7;
  const d2 = px * 269.5 + py * 183.3;
  return [
    fract(Math.sin(d1) * 43758.5453123),
    fract(Math.sin(d2) * 43758.5453123),
  ];
}

export function hash21(px, py) {
  return fract(Math.sin(px * 127.1 + py * 311.7) * 43758.5453123);
}

export function valueNoise2D(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uy = fy * fy * (3.0 - 2.0 * fy);

  const a = hash21(ix, iy);
  const b = hash21(ix + 1, iy);
  const c = hash21(ix, iy + 1);
  const d = hash21(ix + 1, iy + 1);

  return mix(mix(a, b, ux), mix(c, d, ux), uy);
}

export function fbm2D(x, y, octaves = 4) {
  let v = 0.0;
  let amp = 0.5;
  let px = x;
  let py = y;
  for (let i = 0; i < octaves; i++) {
    v += amp * valueNoise2D(px, py);
    const nx = (0.8 * px + 0.6 * py) * 2.02;
    const ny = (-0.6 * px + 0.8 * py) * 2.02;
    px = nx;
    py = ny;
    amp *= 0.5;
  }
  return v;
}

export function ridgedFbm2D(x, y, octaves = 4) {
  let v = 0.0;
  let amp = 0.5;
  let px = x;
  let py = y;
  for (let i = 0; i < octaves; i++) {
    const n = 1.0 - Math.abs(valueNoise2D(px, py) * 2.0 - 1.0);
    v += amp * n * n;
    const nx = (0.8 * px + 0.6 * py) * 2.05;
    const ny = (-0.6 * px + 0.8 * py) * 2.05;
    px = nx;
    py = ny;
    amp *= 0.5;
  }
  return v;
}

export function voronoiScute(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;

  let md1 = 8.0;
  let md2 = 8.0;
  let cellId = 0.0;

  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const [rx, ry] = hash2(ix + i, iy + j);
      const dx = i + rx * 0.72 + 0.14 - fx;
      const dy = j + ry * 0.72 + 0.14 - fy;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < md1) {
        md2 = md1;
        md1 = d;
        cellId = hash21(ix + i + 17.0, iy + j + 31.0);
      } else if (d < md2) {
        md2 = d;
      }
    }
  }
  return { edgeDist: md2 - md1, cellId };
}

// World Turtle Carapace Dimensions
export const SHELL_RX = 205.0;
export const SHELL_RZ = 250.0;
export const SHELL_DOME_H = 54.0;

// Biome spatial weights along the shell (+Z rear -> -Z front toward Black Hole)
// Rainforest (+250..+55) -> Canyon Mesas & Alpine (+55..-42) -> Volcanic Rift (-42..-135) -> Bioluminescent (-135..-245)
export function getBiomeWeights(x, z) {
  const warp = (fbm2D(x * 0.011 + 3.1, z * 0.011 - 1.7, 3) - 0.5) * 22.0;
  const zw = z + warp;

  const wRain = smoothstep(44.0, 68.0, zw);
  const wAlp = smoothstep(-48.0, -24.0, zw) * (1.0 - smoothstep(44.0, 68.0, zw));
  const wVolc = smoothstep(-142.0, -116.0, zw) * (1.0 - smoothstep(-48.0, -24.0, zw));
  const wBio = 1.0 - smoothstep(-142.0, -116.0, zw);

  const sum = wRain + wAlp + wVolc + wBio + 1e-5;
  return {
    rainforest: wRain / sum,
    alpine: wAlp / sum,
    volcanic: wVolc / sum,
    biolum: wBio / sum,
  };
}

// Winding central river / waterfall canyon / volcanic gorge X-centerline
export function getGorgeCenterX(z) {
  // Straightens neatly near waterfall cliff (z ~ 58) for dramatic central composition!
  const damp = smoothstep(16.0, 95.0, Math.abs(z - 58.0));
  return (Math.sin(z * 0.016) * 24.0 + Math.cos(z * 0.008) * 10.0) * (0.35 + 0.65 * damp);
}

// Terraced sedimentary canyon mesa escarpment band flanking the central waterfall!
export function getMesaInfo(x, z) {
  // Mesa wall spans z in [+58 -> +2] flanking the central river gap (|x| > 15)
  const zBand = smoothstep(72.0, 48.0, z) * (1.0 - smoothstep(14.0, -14.0, z));
  const gorgeX = getGorgeCenterX(z);
  const distCenter = Math.abs(x - gorgeX);
  const sideMask = smoothstep(12.0, 34.0, distCenter);

  // Eroded flat-topped canyon mesas & stepped Monument Valley buttes spanning the horizon!
  const butteNoise = fbm2D(x * 0.025 + 1.4, z * 0.024 - 2.1, 4);
  const rawMesa = clamp((butteNoise - 0.20) * 2.5, 0.0, 1.0);
  // Crisp flat-topped sedimentary terraces (capped cleanly so mesa tops are horizontal plateaus!)
  const strata = 4.0;
  const stepped = Math.min(0.84, (Math.floor(rawMesa * strata) + smoothstep(0.14, 0.86, fract(rawMesa * strata))) / strata);

  const mesaMask = zBand * sideMask * smoothstep(0.06, 0.30, rawMesa);
  const mesaHeight = (8.0 + stepped * 26.0) * mesaMask;
  return { mesaHeight, mesaMask };
}

export function getCarapaceInfo(x, z) {
  const nx = x / SHELL_RX;
  const nz = z / SHELL_RZ;
  const r2 = nx * nx + nz * nz;
  const r = Math.sqrt(r2);

  const inside = Math.max(0.0, 1.0 - r2);
  const dome = Math.pow(inside, 0.56) * SHELL_DOME_H;
  const rimMask = smoothstep(1.0, 0.72, r);

  // Tectonic Voronoi scute plates
  const sc = voronoiScute(x * 0.014, z * 0.014);
  const scuteFissure = smoothstep(0.0, 0.14, sc.edgeDist);
  const scutePlateau = (scuteFissure * 5.8 + (sc.cellId - 0.5) * 3.5) * rimMask;

  const biomes = getBiomeWeights(x, z);
  const baseFbm = fbm2D(x * 0.018, z * 0.018, 4);
  const alpRidge = ridgedFbm2D(x * 0.022 + 5.2, z * 0.022 - 2.4, 4);
  const volcRidge = ridgedFbm2D(x * 0.021 + 1.0, z * 0.021 + 7.0, 3);
  const bioMound = fbm2D(x * 0.026 - 4.1, z * 0.026 + 8.3, 3);

  // Rainforest rises gently toward the waterfall escarpment at z ~ 56!
  const cliffStep = smoothstep(66.0, 48.0, z) * 22.0 * rimMask;

  const rainH = baseFbm * 14.0 - 4.0;
  const alpH = alpRidge * 34.0 - 5.0;
  const volcH = volcRidge * 26.0 - 7.0;
  const bioH = bioMound * 16.0 - 4.0;

  let relief = (
    rainH * biomes.rainforest +
    alpH * biomes.alpine +
    volcH * biomes.volcanic +
    bioH * biomes.biolum
  ) * rimMask + cliffStep;

  // Add stratified sandstone canyon mesas!
  const { mesaHeight, mesaMask } = getMesaInfo(x, z);
  relief += mesaHeight * rimMask;

  // Central winding river (rainforest) + volcanic lava gorge + crystal valley
  const gorgeX = getGorgeCenterX(z);
  const dx = Math.abs(x - gorgeX);
  const gorgeWidth = 15.0 + biomes.volcanic * 13.0 + biomes.rainforest * 4.0;
  const gorgeMask = (1.0 - smoothstep(gorgeWidth * 0.35, gorgeWidth * 1.35, dx)) * rimMask;
  const gorgeDepth = 11.5 * biomes.rainforest + 15.0 * biomes.alpine + 26.0 * biomes.volcanic + 12.0 * biomes.biolum;
  relief -= gorgeMask * gorgeDepth;

  const rimDrop = -smoothstep(0.88, 1.03, r) * 20.0;
  const y = dome + scutePlateau + relief + rimDrop;

  return {
    y,
    inShell: r <= 1.0,
    r,
    rimMask,
    scuteEdge: scuteFissure,
    gorgeMask,
    mesaMask: mesaMask * rimMask,
    biomes,
  };
}

export function getCarapaceHeight(x, z) {
  return getCarapaceInfo(x, z).y;
}

export function createSeededRandom(seed = 1451100464) {
  let s = seed >>> 0;
  return function rand() {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
