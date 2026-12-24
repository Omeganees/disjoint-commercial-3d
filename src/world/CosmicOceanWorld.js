import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { COMMON_NOISE_GLSL } from '../shaders/noiseGLSL.js';
import { createSeededRandom, smoothstep } from '../utils/noise.js';
import { applyBlackHoleAbsorption } from './blackHolePhysics.js';
import { SingularityBlackHole } from './SingularityBlackHole.js';

export const PORTAL_BH_POS = new THREE.Vector3(0, 64, -695);
export const WORLDS_EDGE_Z = -465;

export class CosmicOceanWorld {
  constructor(renderer, scene) {
    this.renderer = renderer;
    this.scene = scene;
    this.group = new THREE.Group();

    this.uniforms = {
      uTime: { value: 0 },
      uLoopPhase: { value: 0 },
      uAudioBass: { value: 0 },
      uAudioMid: { value: 0 },
      uAudioHigh: { value: 0 },
      uHeavenMix: { value: 1.0 },
      uBlackHolePos: { value: PORTAL_BH_POS.clone() },
      uSunDir: { value: new THREE.Vector3(-0.32, 0.36, -0.88).normalize() },
    };

    this._setupHDRIAndLights();
    this._buildAstrophotoCosmos();
    this._buildPlanarMirrorOcean();
    this._buildWorldsEdgeAbyss();
    this._buildKineticPortalRings();
    this.blackHole = new SingularityBlackHole(PORTAL_BH_POS, 315.0);
    this.group.add(this.blackHole.group);
    this._buildAbsorptionVortexStream();
  }

  _setupHDRIAndLights() {
    // Immediate high-end studio fallback IBL via PMREMGenerator + RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    const fallbackEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = fallbackEnv;
    this.scene.environmentIntensity = 1.15;

    // Upgrade seamlessly to real Poly Haven 1K HDRI (CC0) for photorealistic reflections on glass, chrome & obsidian!
    const rgbeLoader = new RGBELoader();
    rgbeLoader.setCrossOrigin('anonymous');
    rgbeLoader.load(
      'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/venice_sunset_1k.hdr',
      (hdrTex) => {
        const envRT = pmrem.fromEquirectangular(hdrTex);
        this.scene.environment = envRT.texture;
        this.scene.environmentIntensity = 1.35;
        hdrTex.dispose();
        pmrem.dispose();
      },
      undefined,
      () => {
        // Keep RoomEnvironment cleanly if offline
        pmrem.dispose();
      }
    );

    // Rich cinematic 3-point + Discord accent lighting rig
    this.sunLight = new THREE.DirectionalLight('#ffd199', 2.6);
    this.sunLight.position.set(-140, 180, -320);
    this.group.add(this.sunLight);

    this.rimBlurpleLight = new THREE.DirectionalLight('#6b7cff', 2.2);
    this.rimBlurpleLight.position.set(160, 95, 140);
    this.group.add(this.rimBlurpleLight);

    this.emeraldFill = new THREE.HemisphereLight('#3b5eff', '#080a1a', 0.95);
    this.group.add(this.emeraldFill);

    // Warm golden accretion-disk point light illuminating the corridor from ahead
    this.portalLight = new THREE.PointLight('#ff9a2e', 1800, 900, 1.4);
    this.portalLight.position.set(0, 70, -490);
    this.group.add(this.portalLight);
  }

  _buildAstrophotoCosmos() {
    const geo = new THREE.SphereGeometry(2400, 48, 32);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uLoopPhase;
        uniform float uAudioBass;
        uniform float uHeavenMix;
        uniform vec3 uBlackHolePos;
        varying vec3 vWorldPos;

        ${COMMON_NOISE_GLSL}

        vec3 starLayer(vec2 uv, float scale, float threshold, float tau) {
          vec2 g = uv * scale;
          vec2 id = floor(g);
          vec2 f = fract(g) - 0.5;
          float h = hash21(id);
          if (h < threshold) return vec3(0.0);
          vec2 jitter = (hash22(id + 7.3) - 0.5) * 0.62;
          float d = length(f - jitter);
          float bright = smoothstep(0.17, 0.0, d) * pow((h - threshold) / (1.0 - threshold), 0.72);
          float twinkle = 0.78 + 0.22 * sin(tau * 4.0 + h * 180.0);
          float temp = fract(h * 73.1);
          vec3 col = temp < 0.42
            ? vec3(0.70, 0.86, 1.0)
            : (temp < 0.78 ? vec3(0.96, 0.98, 1.0) : vec3(1.0, 0.86, 0.62));
          return col * bright * twinkle;
        }

        void main() {
          vec3 d = normalize(vWorldPos - cameraPosition);
          float tau = uLoopPhase * 6.2831853;

          vec3 bhDir = normalize(uBlackHolePos - cameraPosition);
          float bhDot = dot(d, bhDir);
          float elev = clamp(d.y, -0.25, 1.0);

          // 1. RADIANT HEAVEN SKY (Acts 1-4 inside the Stained-Glass Cathedral Sanctuary):
          // Ethereal sunlit ivory-gold horizon -> dreamy pastel rose-peach -> radiant cerulean heaven zenith!
          vec3 hZenith  = vec3(0.24, 0.48, 0.92);
          vec3 hMid     = vec3(0.58, 0.78, 1.00);
          vec3 hHorizon = vec3(1.00, 0.90, 0.74);
          vec3 heavenCol = mix(hHorizon, hMid, smoothstep(-0.02, 0.24, elev));
          heavenCol = mix(heavenCol, hZenith, smoothstep(0.22, 0.78, elev));

          vec2 baseUv = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0)));
          float cloudN = fbm2D_4(baseUv * 3.2 + vec2(tau * 0.08, -0.4));
          // Soft dreamy rose-gold & pearlescent upper heaven clouds
          heavenCol += vec3(1.0, 0.82, 0.72) * smoothstep(0.42, 0.85, cloudN) * 0.34 * smoothstep(-0.02, 0.35, elev);
          // Warm sunlit golden glow overhead filtering down through the stained glass
          float sunGlow = pow(max(0.0, dot(d, normalize(vec3(0.18, 0.65, -0.35)))), 4.0);
          heavenCol += vec3(1.0, 0.94, 0.72) * sunGlow * 0.55;

          // Keep a dramatic dark aperture directly behind the distant Black Hole portal even from inside Heaven!
          float farPortalVoid = smoothstep(0.86, 0.96, bhDot);
          heavenCol *= (1.0 - farPortalVoid * 0.88);

          // 2. END-OF-THE-WORLD INFINITE VOID SPACE (Act 5 after exiting the Stained-Glass Cathedral!):
          // Everything ahead & behind the Black Hole is PURE ABSOLUTE #000000 BLACK VOID!
          float forwardVoid = smoothstep(-0.08, 0.42, -d.z);
          float coneVoid = smoothstep(0.55, 0.86, bhDot);
          float abyssMask = clamp(max(forwardVoid, coneVoid), 0.0, 1.0);
          float spaceStarVis = (1.0 - abyssMask) * smoothstep(-0.02, 0.16, elev);

          vec3 voidSpaceCol = vec3(0.0);
          voidSpaceCol += starLayer(baseUv, 95.0,  0.972, tau) * 1.25 * spaceStarVis;
          voidSpaceCol += starLayer(baseUv, 210.0, 0.968, tau) * 0.95 * spaceStarVis;
          voidSpaceCol += starLayer(baseUv, 410.0, 0.962, tau) * 0.55 * spaceStarVis;

          // Seamless Heaven -> Infinite Black Void transition as camera exits the stained-glass dome!
          vec3 col = mix(voidSpaceCol, heavenCol, uHeavenMix);
          // Below ocean drop-off horizon transitions smoothly into deep void in Act 5
          col *= mix(smoothstep(-0.06, 0.04, d.y), 1.0, uHeavenMix * 0.75);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.skybox = new THREE.Mesh(geo, mat);
    this.group.add(this.skybox);
  }

  _createSeamlessWaterNormals(size = 512) {
    // 100% Procedural seamless tileable Gerstner/fBm ocean wave tangent normal map (zero 404 external fetches!)
    const data = new Uint8Array(size * size * 4);
    const TAU = Math.PI * 2.0;

    // Multi-directional periodic ocean wave harmonics (integer frequencies => 100% seamless tile!)
    const waves = [
      { fx: 2,  fy: 3,  amp: 0.42, ph: 0.5 },
      { fx: -4, fy: 2,  amp: 0.34, ph: 1.7 },
      { fx: 5,  fy: -6, amp: 0.24, ph: 2.9 },
      { fx: -7, fy: -5, amp: 0.18, ph: 4.1 },
      { fx: 11, fy: 8,  amp: 0.11, ph: 0.9 },
      { fx: -13, fy: 10, amp: 0.08, ph: 3.3 },
      { fx: 17, fy: -15, amp: 0.05, ph: 5.2 },
    ];

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        let dhdu = 0;
        let dhdv = 0;
        for (let k = 0; k < waves.length; k++) {
          const w = waves[k];
          const arg = TAU * (w.fx * u + w.fy * v) + w.ph;
          const c = Math.cos(arg) * w.amp;
          dhdu += c * w.fx * 0.14;
          dhdv += c * w.fy * 0.14;
        }
        // Tangent-space normal (-dh/du, -dh/dv, 1.0) normalized and encoded into [0..255]
        let nx = -dhdu;
        let ny = -dhdv;
        let nz = 1.0;
        const inv = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        nx *= inv;
        ny *= inv;
        nz *= inv;

        const idx = (y * size + x) * 4;
        data[idx]     = Math.round((nx * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }

    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }

  _buildPlanarMirrorOcean() {
    // REAL Three.js 1024x1024 Planar-Reflected Mirror Ocean that ENDS AT THE EDGE OF THE WORLD (z = -465)!
    // Beyond z = -465 there is NO water and NO horizon — only infinite pitch-black void around the Black Hole!
    const oceanWidth = 1800;
    const oceanLength = 740; // spans from z = +275 straight to the abyssal cliff drop-off at z = -465!
    const waterGeo = new THREE.PlaneGeometry(oceanWidth, oceanLength);
    const fallbackNormals = this._createSeamlessWaterNormals(256);

    this.water = new Water(waterGeo, {
      textureWidth: 1024,
      textureHeight: 1024,
      waterNormals: fallbackNormals,
      sunDirection: new THREE.Vector3(0.0, 0.22, -0.97).normalize(),
      sunColor: 0xffa62b,
      waterColor: 0x020612,
      distortionScale: 2.05,
      fog: false,
    });
    this.water.rotation.x = -Math.PI * 0.5;
    this.water.position.set(0.0, 0.0, WORLDS_EDGE_Z + oceanLength * 0.5);
    if (this.water.material.uniforms.size) {
      this.water.material.uniforms.size.value = 1.65;
    }
    this.group.add(this.water);

    // Upgrade seamlessly to official GitHub Three.js photographed ocean wave normal map!
    const texLoader = new THREE.TextureLoader();
    texLoader.setCrossOrigin('anonymous');
    texLoader.load(
      'https://cdn.jsdelivr.net/gh/mrdoob/three.js@master/examples/textures/waternormals.jpg',
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        if (this.water && this.water.material && this.water.material.uniforms.normalSampler) {
          this.water.material.uniforms.normalSampler.value = tex;
        }
      }
    );
  }

  _buildWorldsEdgeAbyss() {
    // Dramatic End-of-the-World Cascading Waterfall Curtain & Glowing Abyssal Mist right at z = -465
    // where the mirror ocean pours straight down into pure infinite black nothingness!
    const curtainGeo = new THREE.PlaneGeometry(1800, 140, 128, 16);
    const curtainMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          // Curve the falling ocean sheet gracefully downward into the abyss!
          float drop = 1.0 - uv.y;
          p.z -= drop * drop * 28.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uAbsorb;
        varying vec2 vUv;
        ${COMMON_NOISE_GLSL}

        void main() {
          // Cascading waterfall streaks lit with molten amber rimlight from the Black Hole ahead!
          float fall = fbm2D_3(vec2(vUv.x * 46.0, vUv.y * 6.0 + uTime * (1.8 + uAbsorb * 2.2)));
          float foamLip = exp(-pow((1.0 - vUv.y) * 9.0, 2.0));
          float fadeBottom = smoothstep(0.0, 0.72, vUv.y);
          float fadeSides = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);

          vec3 waterCol = mix(vec3(0.03, 0.10, 0.24), vec3(1.0, 0.54, 0.10), foamLip * 0.75 + uAbsorb * 0.45);
          vec3 col = waterCol * (0.35 + 1.15 * fall + foamLip * 1.4);
          float alpha = clamp((foamLip * 0.85 + fall * 0.55) * fadeBottom * fadeSides, 0.0, 0.92);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    const curtain = new THREE.Mesh(curtainGeo, curtainMat);
    curtain.position.set(0, -70, WORLDS_EDGE_Z);
    this.group.add(curtain);
  }

  _buildKineticPortalRings() {
    // 6 Colossal Mirror-Chrome & Glowing Neon Portal Arches soaring over the mirror ocean
    // (all 6 visibly spiral & spaghettify into the MisterPrada/singularity Black Hole during Act 5!)
    this.portalRings = [];

    const chromeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#c8d8f0'),
      metalness: 0.98,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.1,
    });

    const ringConfigs = [
      { z: 10,   r: 46, y: 24, col: '#5865F2', delay: 0.42 },
      { z: -75,  r: 50, y: 26, col: '#23A55A', delay: 0.34 },
      { z: -165, r: 54, y: 30, col: '#00F5D4', delay: 0.25 },
      { z: -255, r: 58, y: 34, col: '#F7A022', delay: 0.17 },
      { z: -350, r: 64, y: 40, col: '#5865F2', delay: 0.09 },
      { z: -445, r: 72, y: 48, col: '#ff7b29', delay: 0.02 },
    ];

    for (let i = 0; i < ringConfigs.length; i++) {
      const cfg = ringConfigs[i];
      const rig = new THREE.Group();
      rig.position.set(0, cfg.y, cfg.z);

      const outerMesh = new THREE.Mesh(new THREE.TorusGeometry(cfg.r, 1.25, 18, 96), chromeMat);
      rig.add(outerMesh);

      const innerMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(cfg.col).multiplyScalar(1.75),
      });
      const innerMesh = new THREE.Mesh(new THREE.TorusGeometry(cfg.r - 1.55, 0.36, 12, 96), innerMat);
      rig.add(innerMesh);

      const segGeo = new THREE.TorusGeometry(cfg.r + 3.0, 0.48, 10, 40, Math.PI * 0.42);
      const seg1 = new THREE.Mesh(segGeo, chromeMat);
      const seg2 = new THREE.Mesh(segGeo, chromeMat);
      seg2.rotation.z = Math.PI;
      rig.add(seg1, seg2);

      this.group.add(rig);
      this.portalRings.push({
        rig,
        basePos: new THREE.Vector3(0, cfg.y, cfg.z),
        home: {
          baseScale: new THREE.Vector3(1, 1, 1),
          delay: cfg.delay,
          swirlRadius: 16,
          spiralPhase: i * 1.1,
          tumbleX: 0.25,
          tumbleY: 0.45,
          tumbleZ: 0.85,
        },
        innerMat,
        baseCol: new THREE.Color(cfg.col),
        seg1,
        seg2,
        index: i,
      });
    }
  }

  _buildAbsorptionVortexStream() {
    // 4,200 Glowing Biome & Discord Matter Particles:
    // Gently drift in Acts 1-4, then tear violently off the terrains & water into a helical
    // gravitational accretion vortex straight into the Gargantua Black Hole in Act 5!
    const count = 4200;
    const rand = createSeededRandom(334455);
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 4);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 240;
      positions[i * 3 + 1] = 2 + rand() * 105;
      positions[i * 3 + 2] = 110 - rand() * 700;

      seeds[i * 4] = rand() * Math.PI * 2;
      seeds[i * 4 + 1] = 1.5 + rand() * 5.0;
      seeds[i * 4 + 2] = rand();
      seeds[i * 4 + 3] = 1.6 + rand() * 4.0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));

    this.uniforms.uAbsorb = { value: 0 };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec4 aSeed;
        uniform float uLoopPhase;
        uniform float uAbsorb;
        uniform float uAudioHigh;
        uniform vec3 uBlackHolePos;
        varying float vColMix;
        varying float vTwinkle;
        void main() {
          float tau = uLoopPhase * 6.2831853;
          vec3 p = position;
          p.y += sin(tau * 2.0 + aSeed.x) * aSeed.y;
          p.x += cos(tau + aSeed.x * 1.4) * aSeed.y * 0.5;

          // Act 5 Grand Absorption: all atmospheric & terrain particles funnel into the Black Hole!
          if (uAbsorb > 0.001) {
            float life = fract(uAbsorb * 2.2 + aSeed.z);
            vec3 toBH = uBlackHolePos - p;
            float spiralA = aSeed.x + life * 12.0 + tau * 2.0;
            float funnelR = mix(75.0, 4.0, pow(life, 0.85)) * (0.4 + 0.6 * aSeed.z);
            vec3 vortexP = mix(p, uBlackHolePos, pow(life, 1.15));
            vortexP.x += cos(spiralA) * funnelR * uAbsorb;
            vortexP.y += sin(spiralA) * funnelR * 0.6 * uAbsorb;
            p = mix(p, vortexP, uAbsorb);
          }

          vColMix = aSeed.z;
          vTwinkle = 0.55 + 0.45 * sin(tau * 4.0 + aSeed.x * 3.0) + uAudioHigh * 0.35 + uAbsorb * 0.55;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(((aSeed.w + uAbsorb * 2.5) * 150.0) / max(8.0, -mv.z), 1.4, 12.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vColMix;
        varying float vTwinkle;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = pow(1.0 - d * 2.0, 2.4);
          vec3 c1 = vec3(1.00, 0.56, 0.06);  // Saturated Molten Amber
          vec3 c2 = vec3(1.00, 0.82, 0.30);  // Blazing Liquid Gold
          vec3 c3 = vec3(0.95, 0.24, 0.02);  // Fiery Deep Ember
          vec3 col = vColMix < 0.5 ? mix(c1, c2, vColMix * 2.0) : mix(c2, c3, (vColMix - 0.5) * 2.0);
          gl_FragColor = vec4(col * 1.45, g * vTwinkle * 0.65);
        }
      `,
    });

    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    this.group.add(pts);
  }

  update(loopPhase, elapsed, audio) {
    this.uniforms.uTime.value = elapsed;
    this.uniforms.uLoopPhase.value = loopPhase;
    this.uniforms.uAudioBass.value = audio.bass;
    this.uniforms.uAudioMid.value = audio.mid;
    this.uniforms.uAudioHigh.value = audio.high;

    const absorb = smoothstep(0.70, 0.94, loopPhase) * (1.0 - smoothstep(0.96, 0.985, loopPhase));
    const heavenMix = 1.0 - smoothstep(0.68, 0.80, loopPhase) * (1.0 - smoothstep(0.955, 0.985, loopPhase));
    this.uniforms.uAbsorb.value = absorb;
    this.uniforms.uHeavenMix.value = heavenMix;

    // Smoothly transition world lighting & mirror ocean from Radiant Celestial Heaven -> Deep Amber Abyss!
    if (this.emeraldFill) {
      this.emeraldFill.color.set('#bce4ff').lerp(new THREE.Color('#283478'), 1.0 - heavenMix);
      this.emeraldFill.groundColor.set('#ffe0b5').lerp(new THREE.Color('#050712'), 1.0 - heavenMix);
      this.emeraldFill.intensity = 0.85 + heavenMix * 1.15;
    }
    if (this.sunLight) {
      this.sunLight.color.set('#fff0cf').lerp(new THREE.Color('#ff9d3b'), 1.0 - heavenMix);
      this.sunLight.intensity = 2.4 + heavenMix * 1.1;
    }

    if (this.blackHole) {
      this.blackHole.update(elapsed, audio, absorb);
    }

    if (this.water && this.water.material && this.water.material.uniforms.time) {
      // Ocean shimmers turquoise-gold in Heaven, deepening to mirror obsidian as you reach the Void Abyss!
      this.water.material.uniforms.time.value = elapsed * (0.62 + absorb * 1.85);
      this.water.material.uniforms.distortionScale.value = 1.85 + absorb * 2.8;
      if (this.water.material.uniforms.waterColor) {
        this.water.material.uniforms.waterColor.value
          .set('#020612')
          .lerp(new THREE.Color('#145a7a'), heavenMix * 0.85);
      }
      if (this.water.material.uniforms.sunColor) {
        this.water.material.uniforms.sunColor.value
          .set('#ffa62b')
          .lerp(new THREE.Color('#fff2cc'), heavenMix * 0.75);
      }
    }

    const tau = loopPhase * Math.PI * 2.0;
    for (const r of this.portalRings) {
      r.rig.position.copy(r.basePos);
      r.rig.rotation.set(0, 0, 0);
      r.rig.scale.set(1, 1, 1);

      const dir = r.index % 2 === 0 ? 1 : -1;
      r.seg1.rotation.z = tau * dir + r.index * 0.8;
      r.seg2.rotation.z = tau * dir + Math.PI + r.index * 0.8;
      r.innerMat.color.copy(r.baseCol).multiplyScalar(1.35 + audio.bass * 1.15);

      applyBlackHoleAbsorption(r.rig, r.home, loopPhase, PORTAL_BH_POS);
    }

    this.portalLight.intensity = 1600 + audio.bass * 1100 + absorb * 1600;
  }
}
