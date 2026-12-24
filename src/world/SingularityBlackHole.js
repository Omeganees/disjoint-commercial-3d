import * as THREE from 'three';
import { createSeededRandom } from '../utils/noise.js';

// End-of-the-World Hyper-Saturated Amber Black Hole:
// - Real `noise_deep.png` from https://github.com/MisterPrada/singularity (@master)
//   for 3-channel RGB volumetric plasma filaments + Keplerian twist + pseudo-normal relief shading
// - Exact Schwarzschild General Relativity null-geodesic bending (`1.5 * Rs * h^2 / r^5`)
//   producing a pure pitch-black Event Horizon void (#000000), blazing molten-amber Photon Ring,
//   hyper-saturated amber-orange foreground accretion disk, and towering Einstein lensed arches
// - 3,600 GPU-driven relativistic particles emerging directly from the Black Hole:
//     * Molten amber accretion-rim embers & solar-flare sparks peeling off the disk
//     * Dual polar Hawking/quasar particle jets streaming upward & downward into the black void!

export class SingularityBlackHole {
  constructor(position = new THREE.Vector3(0, 64, -695), scale = 315.0) {
    this.position = position.clone();
    this.scale = scale;
    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    const fallbackNoise = this._createProcedural3ChNoise(256);
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');

    this.uniforms = {
      uTime: { value: 0 },
      uNoiseDeep: { value: fallbackNoise },
      uBhPos: { value: this.position.clone() },
      uBhScale: { value: this.scale },
      uAudioBass: { value: 0 },
      uAbsorbBoost: { value: 0 },
    };

    // Load the real noise_deep.png from MisterPrada/singularity (@master) via jsDelivr GitHub CDN!
    loader.load(
      'https://cdn.jsdelivr.net/gh/MisterPrada/singularity@master/static/textures/noise_deep.png',
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.colorSpace = THREE.NoColorSpace;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.needsUpdate = true;
        this.uniforms.uNoiseDeep.value = tex;
      }
    );

    this._buildBlackHoleSphere();
    this._buildEmergingParticles();
  }

  _buildBlackHoleSphere() {
    const geo = new THREE.SphereGeometry(1.0, 64, 40);

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vObjPos;
        void main() {
          vObjPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform sampler2D uNoiseDeep;
        uniform vec3 uBhPos;
        uniform float uBhScale;
        uniform float uAudioBass;
        uniform float uAbsorbBoost;

        varying vec3 vObjPos;

        float whiteNoise2D(vec2 coord) {
          return fract(sin(dot(coord, vec2(12.9898, 78.233))) * 43758.5453);
        }

        vec2 rot2D(vec2 v, float a) {
          float c = cos(a), s = sin(a);
          return vec2(v.x * c - v.y * s, v.x * s + v.y * c);
        }

        // Cinematic Interstellar 3/4 tilt showcasing pure pitch-black void + sweeping amber disk + Einstein arches
        vec3 toDiskSpace(vec3 p) {
          float ax = 0.14;
          float az = -0.07;
          float cx = cos(ax), sx = sin(ax);
          float cz = cos(az), sz = sin(az);
          p = vec3(p.x * cz - p.y * sz, p.x * sz + p.y * cz, p.z);
          p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
          return p;
        }

        // Hyper-saturated molten amber-gold MisterPrada/singularity volumetric plasma sampler!
        vec4 sampleDiskPlasma(vec3 dp, vec3 rdDisk, float spinTime, float rs) {
          float rDisk = length(dp.xz);
          float rIn = rs * 1.46;
          float rOut = 0.90;
          if (rDisk < rIn * 0.92 || rDisk > rOut * 1.04) return vec4(0.0);

          float radT = clamp((rDisk - rIn) / (rOut - rIn), 0.0, 1.0);

          float bw = mix(0.015, 0.046, radT);
          float yAbs = abs(dp.y);
          if (yAbs > bw * 2.2) return vec4(0.0);

          // Differential Keplerian shear + MisterPrada/singularity 3-channel noise_deep.png
          float shearAngle = 4.8 / (radT + 0.26) - spinTime;
          vec2 uvRot = rot2D(dp.xz, shearAngle);
          vec2 diskUV = uvRot * 1.7;

          vec3 nDeep = texture2D(uNoiseDeep, diskUV).rgb;
          vec3 nNorm = texture2D(uNoiseDeep, diskUV * 1.004 + vec2(0.002, -0.001)).rgb;

          vec3 dy = vec3(-bw, 0.0, bw) - vec3(dp.y);
          vec3 yBand = max(1.0 - (dy * dy) / (bw * bw), 0.0);
          float amp = length(nDeep * yBand);
          float ampN = length(nNorm * yBand);

          // Razor-crisp fiery filament relief + Keplerian shear bands
          float relief = clamp((amp - ampN) * 18.0, -0.38, 0.72);
          float rings = 0.46 + 0.54 * sin(radT * 62.0 + amp * 7.2 - spinTime * 2.0);
          float plasmaDens = pow(clamp(amp * 1.32 * rings + relief * 0.52, 0.0, 1.55), 1.35);

          float vFade = exp(-pow(yAbs / (bw * 0.46), 2.0));
          float rFade = smoothstep(0.0, 0.07, radT) * pow(1.0 - smoothstep(0.16, 1.0, radT), 1.65);
          float density = vFade * rFade * (0.20 + 1.02 * plasmaDens);

          // Strong Relativistic Doppler Beaming (incandescent liquid gold approaching, deep molten amber receding)
          vec3 tanVel = normalize(vec3(-dp.z, 0.0, dp.x) + 1e-5);
          float dopp = clamp(dot(tanVel, -rdDisk), -1.0, 1.0);
          float beam = clamp(pow(1.0 + dopp * 0.46, 1.9), 0.44, 1.95);

          // HYPER-SATURATED MOLTEN AMBER COLOR RAMP (zero washed-out beige — blazing gold -> fiery amber -> deep ember!)
          vec3 cLiquidGold  = vec3(1.00, 0.88, 0.36);
          vec3 cRichAmber   = vec3(1.00, 0.48, 0.02);
          vec3 cMoltenFlame = vec3(0.92, 0.17, 0.004);
          vec3 cDeepEmber   = vec3(0.28, 0.015, 0.00);

          float tempT = clamp(radT - relief * 0.24 - dopp * 0.11, 0.0, 1.0);
          vec3 col = mix(cLiquidGold, cRichAmber, smoothstep(0.0, 0.24, tempT));
          col = mix(col, cMoltenFlame, smoothstep(0.20, 0.62, tempT));
          col = mix(col, cDeepEmber, smoothstep(0.60, 1.0, tempT));

          // Extra chroma saturation punch in linear HDR for AgX + MipmapBlur Bloom
          vec3 linearCol = pow(max(col, vec3(0.0)), vec3(1.90)) * beam * (3.25 + uAudioBass * 0.65 + uAbsorbBoost * 1.15);
          return vec4(linearCol, density);
        }

        void main() {
          vec3 ro = (cameraPosition - uBhPos) / max(uBhScale, 0.001);
          vec3 fragLocal = vObjPos;
          float camDist = length(ro);

          if (camDist > 1.0 && !gl_FrontFacing) discard;
          if (camDist <= 1.0 && gl_FrontFacing) discard;

          vec3 rd = normalize(fragLocal - ro);
          vec3 p = (camDist <= 1.0) ? ro : fragLocal;

          float dither = whiteNoise2D(gl_FragCoord.xy * 0.73 + fract(uTime * 1.7));
          const float Rs = 0.145;
          p += rd * (dither * 0.012);

          float spinTime = uTime * (0.52 + uAbsorbBoost * 0.48);
          vec3 colorAcc = vec3(0.0);
          float alphaAcc = 0.0;
          bool hitHorizon = false;
          float minR = 10.0;

          for (int i = 0; i < 120; i++) {
            float r = length(p);
            minR = min(minR, r);

            if (r < Rs) {
              hitHorizon = true;
              break;
            }
            if (r > 1.05 && dot(p, rd) > 0.0) break;

            vec3 dp = toDiskSpace(p);
            float rDisk = length(dp.xz);
            bool nearDisk = abs(dp.y) < 0.085 && rDisk > Rs * 1.25 && rDisk < 0.94;

            float stepLen = nearDisk
              ? clamp((r - Rs) * 0.10 + 0.007, 0.007, 0.022)
              : clamp((r - Rs) * 0.16 + 0.014, 0.014, 0.045);

            // Exact Schwarzschild Null Geodesic Bending
            vec3 hVec = cross(p, rd);
            float h2 = dot(hVec, hVec);
            float rSafe = max(r, Rs * 0.75);
            float r5 = rSafe * rSafe * rSafe * rSafe * rSafe;
            rd = normalize(rd - p * ((1.5 * Rs * h2 / r5) * stepLen));

            vec3 nextP = p + rd * stepLen;
            vec3 nextDp = toDiskSpace(nextP);

            bool crossed = (dp.y * nextDp.y <= 0.0);
            if (nearDisk || crossed) {
              vec3 sampleDp = crossed
                ? mix(dp, nextDp, abs(dp.y) / max(1e-5, abs(dp.y - nextDp.y)))
                : dp;
              vec3 rdDisk = toDiskSpace(rd);
              vec4 plasma = sampleDiskPlasma(sampleDp, rdDisk, spinTime, Rs);

              if (plasma.a > 0.0005) {
                float stepAlpha = clamp(plasma.a * (crossed ? 0.44 : stepLen * 12.0), 0.0, 0.94);
                colorAcc += (1.0 - alphaAcc) * plasma.rgb * stepAlpha;
                alphaAcc += (1.0 - alphaAcc) * stepAlpha;
              }
            }

            p = nextP;
            if (alphaAcc > 0.992) break;
          }

          // Blazing Molten-Amber 360-degree Photon Sphere Ring & Fiery Amber Corona!
          float phDist = abs(minR - Rs * 1.50);
          float phRing = exp(-phDist * 72.0) * (3.2 + uAudioBass * 0.75 + uAbsorbBoost * 1.25);
          float phHalo = exp(-max(0.0, minR - Rs * 1.48) * 12.0) * (0.58 + uAbsorbBoost * 0.35);
          vec3 phCol = vec3(1.0, 0.62, 0.08) * phRing + vec3(0.95, 0.28, 0.01) * phHalo;

          if (hitHorizon) {
            // Pure absolute pitch-black Event Horizon void (#000000) behind the blazing amber foreground disk!
            gl_FragColor = vec4(colorAcc, 1.0);
          } else {
            vec3 finalCol = colorAcc + (1.0 - alphaAcc * 0.74) * phCol;
            float outAlpha = clamp(alphaAcc + phRing * 0.88 + phHalo * 0.58, 0.0, 1.0);
            if (outAlpha < 0.004) discard;
            gl_FragColor = vec4(finalCol, outAlpha);
          }
        }
      `,
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.scale.setScalar(this.scale);
    this.mesh.renderOrder = 2;
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
  }

  _buildEmergingParticles() {
    // 3,600 Molten Amber Relativistic Embers, Solar-Flare Sparks & Dual Polar Hawking Jets
    // emerging directly from the Black Hole into the pure pitch-black void!
    const count = 3600;
    const rand = createSeededRandom(994411);
    const positions = new Float32Array(count * 3);
    const aParam = new Float32Array(count * 4); // x: angle, y: speed/radius seed, z: phase, w: type(0=disk flare, 1=polar jet)

    for (let i = 0; i < count; i++) {
      positions[i * 3] = 0;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = 0;

      const isJet = i >= 2340 ? 1.0 : 0.0;
      aParam[i * 4]     = rand() * Math.PI * 2.0; // azimuth
      aParam[i * 4 + 1] = 0.25 + rand() * 0.75;   // radial/velocity spread
      aParam[i * 4 + 2] = rand();                 // lifecycle offset
      aParam[i * 4 + 3] = isJet ? (rand() > 0.5 ? 1.0 : -1.0) : 0.0; // +1 top jet, -1 bottom jet, 0 disk ember
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aParam', new THREE.BufferAttribute(aParam, 4));

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec4 aParam;
        uniform float uTime;
        uniform float uBhScale;
        uniform float uAudioBass;
        uniform float uAbsorbBoost;

        varying float vHeat;
        varying float vAlpha;

        vec3 fromDiskSpace(vec3 p) {
          float ax = -0.14;
          float az = 0.07;
          float cx = cos(ax), sx = sin(ax);
          float cz = cos(az), sz = sin(az);
          p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
          p = vec3(p.x * cz - p.y * sz, p.x * sz + p.y * cz, p.z);
          return p;
        }

        void main() {
          float spd = (0.14 + aParam.y * 0.22) * (1.0 + uAbsorbBoost * 0.85);
          float life = fract(uTime * spd + aParam.z);
          float isJet = abs(aParam.w);

          vec3 localP;
          float sizeBase;

          if (isJet > 0.5) {
            // Relativistic Polar Quasar Jet Plumes erupting gracefully upward & downward along spin axis!
            float jetSign = aParam.w;
            float yDist = (0.21 + pow(life, 0.88) * 1.15) * uBhScale;
            float coneR = (0.025 + pow(life, 1.35) * 0.22 * aParam.y) * uBhScale;
            float spiralA = aParam.x + life * 7.5 - uTime * 1.4;
            localP = vec3(cos(spiralA) * coneR, jetSign * yDist, sin(spiralA) * coneR);
            vHeat = 1.0 - life * 0.72;
            vAlpha = smoothstep(0.0, 0.14, life) * (1.0 - smoothstep(0.55, 1.0, life)) * (0.72 + uAbsorbBoost * 0.45);
            sizeBase = mix(3.8, 1.4, life) * (0.7 + aParam.y * 0.8);
          } else {
            // Molten Amber Accretion-Rim Embers & Plasma Sparks peeling outward off the blazing disk!
            float r = (0.22 + pow(life, 0.78) * (0.65 + aParam.y * 0.58)) * uBhScale;
            float ang = aParam.x + uTime * (0.45 + (1.0 - life) * 0.75) - life * 3.8;
            float flareY = sin(life * 3.14159 + aParam.x * 3.0) * (0.04 + life * 0.19) * (aParam.y - 0.5) * 2.0 * uBhScale;
            localP = vec3(cos(ang) * r, flareY, sin(ang) * r);
            vHeat = 1.0 - life * 0.82;
            vAlpha = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.45, 1.0, life)) * (0.85 + uAudioBass * 0.35 + uAbsorbBoost * 0.45);
            sizeBase = mix(4.6, 1.6, life) * (0.6 + aParam.y * 0.9);
          }

          vec3 tiltedP = fromDiskSpace(localP);
          vec4 mv = modelViewMatrix * vec4(tiltedP, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp((sizeBase * 340.0) / max(18.0, -mv.z), 1.6, 15.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vHeat;
        varying float vAlpha;

        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float core = exp(-d * d * 18.0);
          float glow = pow(1.0 - d * 2.0, 2.2);

          // Hyper-saturated molten amber-gold core -> fiery orange ember tail!
          vec3 cHot   = vec3(1.0, 0.92, 0.45);
          vec3 cAmber = vec3(1.0, 0.48, 0.02);
          vec3 cEmber = vec3(0.85, 0.14, 0.00);
          vec3 col = mix(cEmber, cAmber, smoothstep(0.0, 0.55, vHeat));
          col = mix(col, cHot, smoothstep(0.55, 1.0, vHeat));

          gl_FragColor = vec4(col * (1.4 + core * 1.8), (glow * 0.7 + core * 0.5) * vAlpha);
        }
      `,
    });

    this.ejectaParticles = new THREE.Points(geo, mat);
    this.ejectaParticles.frustumCulled = false;
    this.ejectaParticles.renderOrder = 3;
    this.group.add(this.ejectaParticles);
  }

  _createProcedural3ChNoise(size = 256) {
    const data = new Uint8Array(size * size * 4);
    const h = (x, y, s) => {
      const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const tileNoise = (u, v, freq, seed) => {
      const fx = u * freq;
      const fy = v * freq;
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      const tx = fx - ix;
      const ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx);
      const sy = ty * ty * (3 - 2 * ty);
      const x0 = ((ix % freq) + freq) % freq;
      const x1 = (x0 + 1) % freq;
      const y0 = ((iy % freq) + freq) % freq;
      const y1 = (y0 + 1) % freq;
      const a = h(x0, y0, seed);
      const b = h(x1, y0, seed);
      const c = h(x0, y1, seed);
      const d = h(x1, y1, seed);
      return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
    };
    const fbm = (u, v, seed) => {
      let sum = 0, amp = 0.5, freq = 6;
      for (let o = 0; o < 4; o++) {
        sum += tileNoise(u, v, freq, seed + o * 19) * amp;
        freq *= 2;
        amp *= 0.5;
      }
      return sum;
    };

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = (y * size + x) * 4;
        data[idx]     = Math.round(fbm(u, v, 1.0) * 255);
        data[idx + 1] = Math.round(fbm(u + 0.37, v + 0.19, 17.0) * 255);
        data[idx + 2] = Math.round(fbm(u + 0.71, v + 0.63, 43.0) * 255);
        data[idx + 3] = 255;
      }
    }

    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.NoColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }

  update(elapsed, audio, absorbBoost) {
    this.uniforms.uTime.value = elapsed;
    this.uniforms.uAudioBass.value = audio.bass;
    this.uniforms.uAbsorbBoost.value = absorbBoost;
  }
}
