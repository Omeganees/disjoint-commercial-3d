import * as THREE from 'three';
import { COMMON_NOISE_GLSL } from '../shaders/noiseGLSL.js';
import { createSeededRandom, clamp, smoothstep } from '../utils/noise.js';
import { applyBlackHoleAbsorption } from './blackHolePhysics.js';
import { PORTAL_BH_POS, WORLDS_EDGE_Z } from './CosmicOceanWorld.js';

// Celestial Stained-Glass Cathedral Dome & Heaven Environment (Acts 1-4 -> opens cleanly into pure Void at z = -455!):
// 1. Vaulted Colorful Stained-Glass Art Canopy Dome (custom GLSL Rose-Window Mandalas, Gothic tracery,
//    Voronoi jewel glass facets, dichroic iridescent refractions & gilded cathedral ribs!)
// 2. Volumetric Sunlit Heaven Clouds flanking the ocean & floating islands (warm pearl, rose-gold, silver linings)
// 3. Ethereal Volumetric Golden God-Ray Light Shafts slanting down through the stained-glass roof
// 4. Gilded White-Marble Corinthian Pillars, Celestial Archways, Spinning 24K Gold Halos & Gliding White Doves
// 5. Floating Golden Heaven Petals & Sun-Motes
// Everything smoothly peels away / dissolves into the Black Hole in Act 5 so the finale reveals pure infinite void!

export class HeavenlySanctuary {
  constructor() {
    this.group = new THREE.Group();
    this.heavenObjects = [];
    this.doves = [];
    this.halos = [];
    this.godRays = [];

    this.uniforms = {
      uTime: { value: 0 },
      uLoopPhase: { value: 0 },
      uAudioBass: { value: 0 },
      uAudioHigh: { value: 0 },
      uHeavenFade: { value: 1.0 },
    };

    this._initMaterials();
    this._buildStainedGlassCathedralDome();
    this._buildHeavenlyCloudSea();
    this._buildGoldenGodRays();
    this._buildCelestialPillarsAndHalos();
    this._buildGlidingHeavenDoves();
    this._buildHeavenlyLightMotes();
  }

  _initMaterials() {
    this.marbleMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#fbf7f0'),
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.5,
    });

    this.goldMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffd670'),
      metalness: 0.98,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      emissive: new THREE.Color('#7a4b00'),
      emissiveIntensity: 0.22,
      envMapIntensity: 2.4,
    });

    this.pearlWingMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color('#ffe8b5'),
      emissiveIntensity: 0.55,
      roughness: 0.15,
      metalness: 0.10,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
    });
  }

  _buildStainedGlassCathedralDome() {
    // Colossal vaulted stained-glass dome arching cleanly from z = +185 to z = -450 (stops RIGHT BEFORE the Abyss!)
    const domeRadius = 112.0;
    const domeLen = 635.0;
    const domeCenterZ = 185.0 - domeLen * 0.5; // -132.5 -> spans [+185, -450]

    // Open-ended half-arch vault covering the upper sky (-PI*0.04 to PI*1.04) over the mirror ocean!
    const geo = new THREE.CylinderGeometry(
      domeRadius,
      domeRadius,
      domeLen,
      96,
      48,
      true,
      -Math.PI * 0.56,
      Math.PI * 1.12
    );
    // Cylinder axis is Y -> rotate X by -PI/2 so axis runs cleanly along Z, with the stained-glass arch vaulting OVER +Y!
    geo.rotateX(-Math.PI * 0.5);

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vNormalW;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uAudioBass;
        uniform float uAudioHigh;
        uniform float uHeavenFade;

        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vNormalW;

        ${COMMON_NOISE_GLSL}

        // Crisp Voronoi stained-glass jewel mosaic returning (edgeDist, cellIdHash)
        vec2 stainedGlassVoronoi(vec2 p) {
          vec2 n = floor(p);
          vec2 f = fract(p);
          float md1 = 8.0;
          float md2 = 8.0;
          float id = 0.0;
          for (int j = -1; j <= 1; j++) {
            for (int i = -1; i <= 1; i++) {
              vec2 g = vec2(float(i), float(j));
              vec2 o = hash22(n + g);
              vec2 r = g + (0.18 + 0.64 * o) - f;
              float d = dot(r, r);
              if (d < md1) {
                md2 = md1;
                md1 = d;
                id = hash21(n + g + 13.7);
              } else if (d < md2) {
                md2 = d;
              }
            }
          }
          float edge = sqrt(md2) - sqrt(md1);
          return vec2(edge, id);
        }

        // Rich jewel-toned Cathedral Stained Glass palette (Sapphire, Rose-Gold, Turquoise, Amethyst, Sunlit Amber, Pearl)
        vec3 jewelColor(float h) {
          vec3 c0 = vec3(0.24, 0.56, 1.00); // Celestial Sapphire
          vec3 c1 = vec3(1.00, 0.42, 0.68); // Rose-Quartz Pink
          vec3 c2 = vec3(1.00, 0.78, 0.24); // Sunlit Cathedral Gold
          vec3 c3 = vec3(0.14, 0.92, 0.84); // Paradise Aqua
          vec3 c4 = vec3(0.68, 0.36, 1.00); // Royal Amethyst
          vec3 c5 = vec3(1.00, 0.62, 0.34); // Peach Sunrise
          float t = fract(h) * 6.0;
          if (t < 1.0) return mix(c0, c1, fract(t));
          if (t < 2.0) return mix(c1, c2, fract(t));
          if (t < 3.0) return mix(c2, c3, fract(t));
          if (t < 4.0) return mix(c3, c4, fract(t));
          if (t < 5.0) return mix(c4, c5, fract(t));
          return mix(c5, c0, fract(t));
        }

        void main() {
          // Map UV into repeating cathedral bays along Z (9 bays) and arch angle across X
          vec2 bayUV = vec2(vUv.x * 6.0, vUv.y * 9.0);
          vec2 cell = fract(bayUV) - 0.5;
          vec2 cellId = floor(bayUV);

          // 1. Intricate Gothic Rose-Window Mandala + Pointed Arch Tracery inside every bay!
          float r = length(cell);
          float ang = atan(cell.y, cell.x);
          float petals = abs(sin(ang * 6.0));
          float roseRing1 = abs(r - 0.34 - petals * 0.045);
          float roseRing2 = abs(r - 0.18 + petals * 0.025);
          float spokes = abs(sin(ang * 6.0)) * r;

          // Gothic pointed arch border framing each bay
          float archLead = min(abs(abs(cell.x) - 0.48), abs(abs(cell.y) - 0.48));
          float gothicCurve = abs(cell.y + 0.18 - sqrt(max(0.0, 0.28 - cell.x * cell.x)));

          // 2. Fine Voronoi Stained-Glass Jewel Mosaic inside the panels!
          vec2 vor = stainedGlassVoronoi(bayUV * 4.2);
          float leadLine = 1.0 - smoothstep(0.025, 0.075, vor.x);
          float mandalaLead = 1.0 - smoothstep(0.010, 0.026, min(min(roseRing1, roseRing2), min(spokes * 0.55, gothicCurve)));
          float frameLead = 1.0 - smoothstep(0.015, 0.040, archLead);
          float allLead = clamp(max(max(leadLine * 0.72, mandalaLead), frameLead), 0.0, 1.0);

          // 3. Vibrant Jewel Glass Coloration + Animated Iridescent Dichroic Sun-Shimmer!
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - abs(dot(viewDir, vNormalW)), 2.2);
          float shimmer = 0.5 + 0.5 * sin(vUv.y * 18.0 - uTime * 0.75 + vUv.x * 10.0 + vor.y * 6.28);

          float paletteSeed = fract(vor.y * 0.85 + cellId.y * 0.13 + r * 0.45 + shimmer * 0.08);
          vec3 glassCol = pow(jewelColor(paletteSeed), vec3(1.22)) * 1.18;

          // Brighter golden-white sunlit center medallions inside each Rose Window!
          float medallionGlow = exp(-r * 6.5) * 0.85;
          glassCol = mix(glassCol, vec3(1.0, 0.90, 0.56), medallionGlow);

          // Dichroic prism rainbow glint sweeping over the crystal facets
          vec3 prismGlint = jewelColor(fresnel * 1.4 + uTime * 0.08 + vUv.y * 2.0) * (0.38 + fresnel * 0.88);
          vec3 litGlass = (glassCol * (1.02 + shimmer * 0.40 + uAudioHigh * 0.25) + prismGlint * 0.38);

          // Gilded 24K antique-gold & bronze leading lines separating every stained-glass jewel!
          vec3 goldLeadCol = vec3(0.92, 0.70, 0.24) * (0.62 + fresnel * 0.78);
          vec3 finalCol = mix(litGlass, goldLeadCol, allLead);

          // Soft smooth fade at ocean horizon edges and dramatic portal opening at World's Edge (z = -450)!
          float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          float endFade = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
          float alpha = clamp((0.54 + allLead * 0.40 + fresnel * 0.22 + medallionGlow * 0.18) * sideFade * endFade * uHeavenFade, 0.0, 0.94);

          if (alpha < 0.005) discard;
          gl_FragColor = vec4(finalCol, alpha);
        }
      `,
    });

    this.domeMesh = new THREE.Mesh(geo, mat);
    this.domeMesh.position.set(0, -10, domeCenterZ);
    this.domeMesh.renderOrder = 1;
    this.domeMesh.frustumCulled = false;
    this.group.add(this.domeMesh);

    // 9 Gleaming 24K Gold Cathedral Vault Rib Arches framing the stained-glass canopy (ending cleanly at z = -445!)
    const ribGeo = new THREE.TorusGeometry(domeRadius - 1.2, 1.35, 14, 72, Math.PI * 1.04);
    for (let i = 0; i < 9; i++) {
      const z = 140 - i * 73.0;
      const rib = new THREE.Mesh(ribGeo, this.goldMat);
      rib.position.set(0, -10, z);
      rib.rotation.z = -Math.PI * 0.02;
      this.group.add(rib);

      this.heavenObjects.push({
        mesh: rib,
        basePos: new THREE.Vector3(0, -10, z),
        baseRot: new THREE.Euler(0, 0, -Math.PI * 0.02),
        home: {
          baseScale: new THREE.Vector3(1, 1, 1),
          delay: Math.min(0.12, Math.max(0.0, (z + 460) / 3600)),
          swirlRadius: 42,
          spiralPhase: i * 0.85,
          skipTilt: false,
        },
      });
    }
  }

  _buildHeavenlyCloudSea() {
    // 26 Billowy Sunlit Heaven Cumulus Clouds cradling the floating islands & cathedral edges
    // Custom soft volumetric pearlescent shader with sunlit rose-gold & silver linings!
    const rand = createSeededRandom(773399);
    const cloudMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uHeavenFade;
        varying vec2 vUv;
        ${COMMON_NOISE_GLSL}

        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          // Soft horizontal cumulus silhouette
          vec2 ep = vec2(p.x * 0.92, p.y * 1.35 + 0.08);
          float baseShape = 1.0 - length(ep);
          float n1 = fbm2D_4(vUv * 4.2 + vec2(uTime * 0.025, 0.0));
          float n2 = fbm2D_3(vUv * 8.5 - vec2(uTime * 0.03, n1 * 0.5));
          float puff = smoothstep(0.04, 0.56, baseShape + (n1 - 0.45) * 0.65 + (n2 - 0.5) * 0.25);

          // Dreamy Heaven lighting: sunlit pearly cream top -> soft rose-gold & sky-lavender underside!
          float topSun = smoothstep(-0.35, 0.65, p.y + n1 * 0.35);
          vec3 shadowCol = vec3(0.66, 0.68, 0.92);
          vec3 midCol    = vec3(1.00, 0.84, 0.78);
          vec3 crestCol  = vec3(1.00, 0.98, 0.92);
          vec3 col = mix(shadowCol, midCol, smoothstep(0.0, 0.55, topSun));
          col = mix(col, crestCol, smoothstep(0.45, 1.0, topSun));

          float alpha = puff * 0.76 * uHeavenFade;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * 1.08, alpha);
        }
      `,
    });

    const planeGeo = new THREE.PlaneGeometry(1, 1);

    for (let i = 0; i < 26; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (36 + rand() * 58);
      const y = 14 + rand() * 56;
      const z = 85 - i * 19.5;
      const w = 44 + rand() * 36;
      const h = 22 + rand() * 18;

      const cloud = new THREE.Mesh(planeGeo, cloudMat);
      cloud.position.set(x, y, z);
      cloud.scale.set(w, h, 1);
      cloud.rotation.y = side * -0.22;
      cloud.renderOrder = 2;
      this.group.add(cloud);

      this.heavenObjects.push({
        mesh: cloud,
        basePos: new THREE.Vector3(x, y, z),
        baseRot: new THREE.Euler(0, side * -0.22, 0),
        floatPhase: rand() * Math.PI * 2,
        floatAmp: 1.4,
        home: {
          baseScale: new THREE.Vector3(w, h, 1),
          delay: Math.max(0.02, (z + 440) / 1100),
          swirlRadius: 34,
          spiralPhase: i * 1.05,
          skipTilt: true,
        },
      });
    }
  }

  _buildGoldenGodRays() {
    // 10 Ethereal Volumetric Sunbeam Shafts slanting down from the stained-glass canopy onto the mirror ocean!
    const rayGeo = new THREE.CylinderGeometry(3.5, 16.0, 125.0, 20, 1, true);
    const rayColors = ['#ffd97d', '#ff9ec7', '#7ef9ff', '#ffe299', '#c4a8ff'];

    for (let i = 0; i < 10; i++) {
      const colHex = rayColors[i % rayColors.length];
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          ...this.uniforms,
          uRayColor: { value: new THREE.Color(colHex) },
          uPhase: { value: i * 1.17 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vNormalW;
          varying vec3 vWorldPos;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vNormalW = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uHeavenFade;
          uniform vec3 uRayColor;
          uniform float uPhase;
          varying vec2 vUv;
          varying vec3 vNormalW;
          varying vec3 vWorldPos;
          void main() {
            vec3 vd = normalize(cameraPosition - vWorldPos);
            float edgeSoft = pow(abs(dot(vd, vNormalW)), 1.65);
            float vFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
            float pulse = 0.72 + 0.28 * sin(uTime * 1.1 + uPhase);
            float a = edgeSoft * vFade * pulse * 0.14 * uHeavenFade;
            if (a < 0.002) discard;
            gl_FragColor = vec4(uRayColor * 1.35, a);
          }
        `,
      });

      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (22 + (i % 3) * 14);
      const z = 55 - i * 44;
      const ray = new THREE.Mesh(rayGeo, mat);
      ray.position.set(x, 48, z);
      ray.rotation.z = side * 0.28;
      ray.rotation.x = 0.10;
      ray.renderOrder = 3;
      this.group.add(ray);
      this.godRays.push(ray);
    }
  }

  _buildCelestialPillarsAndHalos() {
    // 10 Gilded White-Marble Corinthian Columns + Luminous Floating 24K Gold Halo Rings!
    const shaftGeo = new THREE.CylinderGeometry(1.65, 2.0, 32.0, 18);
    const capGeo = new THREE.CylinderGeometry(3.1, 1.85, 2.2, 18);
    const baseGeo = new THREE.CylinderGeometry(2.4, 3.2, 2.4, 18);
    const haloGeo = new THREE.TorusGeometry(4.2, 0.28, 12, 48);
    const haloGlowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffe082').multiplyScalar(1.8),
    });

    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (32 + (i % 3) * 8);
      const y = 6 + (i % 3) * 4;
      const z = 48 - i * 44;

      const pillar = new THREE.Group();
      pillar.position.set(x, y, z);

      const shaft = new THREE.Mesh(shaftGeo, this.marbleMat);
      shaft.position.y = 16;
      const cap = new THREE.Mesh(capGeo, this.goldMat);
      cap.position.y = 32.5;
      const base = new THREE.Mesh(baseGeo, this.goldMat);
      base.position.y = 1.2;

      const halo = new THREE.Mesh(haloGeo, haloGlowMat);
      halo.position.y = 38.5;
      halo.rotation.x = Math.PI * 0.44;
      pillar.add(shaft, cap, base, halo);
      this.group.add(pillar);

      this.halos.push({ mesh: halo, phase: i * 0.9 });
      this.heavenObjects.push({
        mesh: pillar,
        basePos: new THREE.Vector3(x, y, z),
        baseRot: new THREE.Euler(0, 0, 0),
        floatPhase: i * 1.1,
        floatAmp: 0.75,
        home: {
          baseScale: new THREE.Vector3(1, 1, 1),
          delay: Math.max(0.02, (z + 440) / 1100),
          swirlRadius: 30,
          spiralPhase: i * 0.75,
          skipTilt: false,
        },
      });
    }
  }

  _buildGlidingHeavenDoves() {
    // 14 Luminous White-Gold Celestial Doves soaring gracefully high beneath the stained-glass canopy!
    const rand = createSeededRandom(559922);
    const bodyGeo = new THREE.ConeGeometry(0.45, 2.2, 8);
    bodyGeo.rotateX(Math.PI * 0.5);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(1.2, 0.7, 2.6, 0.15);
    wingShape.quadraticCurveTo(1.4, -0.45, 0, -0.35);
    wingShape.closePath();
    const wingGeo = new THREE.ShapeGeometry(wingShape);
    wingGeo.rotateX(-Math.PI * 0.5);

    for (let i = 0; i < 14; i++) {
      const dove = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, this.pearlWingMat);
      const wingL = new THREE.Mesh(wingGeo, this.pearlWingMat);
      const wingR = new THREE.Mesh(wingGeo, this.pearlWingMat);
      wingR.scale.x = -1;
      dove.add(body, wingL, wingR);

      const sc = 0.85 + rand() * 0.55;
      dove.scale.setScalar(sc);
      this.group.add(dove);

      const centerZ = 35 - i * 32;
      this.doves.push({
        rig: dove,
        wingL,
        wingR,
        centerX: (i % 2 === 0 ? -1 : 1) * (10 + rand() * 24),
        centerY: 36 + rand() * 30,
        centerZ,
        orbitR: 12 + rand() * 14,
        phase: rand() * Math.PI * 2,
        flapSpeed: 8.5 + rand() * 3.5,
        home: {
          baseScale: new THREE.Vector3(sc, sc, sc),
          delay: Math.max(0.01, (centerZ + 440) / 1100),
          swirlRadius: 26,
          spiralPhase: i * 1.15,
          skipTilt: false,
        },
      });
    }
  }

  _buildHeavenlyLightMotes() {
    // 1,800 Drifting Golden Heaven Petals & Sunlit Diamond Motes floating softly through the cathedral air!
    const count = 1800;
    const rand = createSeededRandom(118844);
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 4);

    for (let i = 0; i < count; i++) {
      positions[i * 3]     = (rand() - 0.5) * 180;
      positions[i * 3 + 1] = 4 + rand() * 92;
      positions[i * 3 + 2] = 100 - rand() * 540;
      seeds[i * 4]     = rand() * Math.PI * 2;
      seeds[i * 4 + 1] = 1.5 + rand() * 4.0;
      seeds[i * 4 + 2] = rand();
      seeds[i * 4 + 3] = 1.8 + rand() * 3.4;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec4 aSeed;
        uniform float uLoopPhase;
        uniform float uHeavenFade;
        varying float vTint;
        varying float vAlpha;
        void main() {
          float tau = uLoopPhase * 6.2831853;
          vec3 p = position;
          p.y += sin(tau * 2.0 + aSeed.x) * aSeed.y;
          p.x += cos(tau + aSeed.x * 1.3) * aSeed.y * 0.7;
          vTint = aSeed.z;
          vAlpha = (0.45 + 0.55 * sin(tau * 4.0 + aSeed.x * 3.0)) * uHeavenFade;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp((aSeed.w * 170.0) / max(10.0, -mv.z), 1.5, 11.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vTint;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = pow(1.0 - d * 2.0, 2.2);
          vec3 cGold = vec3(1.0, 0.88, 0.45);
          vec3 cRose = vec3(1.0, 0.72, 0.88);
          vec3 cAqua = vec3(0.65, 0.96, 1.0);
          vec3 col = vTint < 0.5 ? mix(cGold, cRose, vTint * 2.0) : mix(cRose, cAqua, (vTint - 0.5) * 2.0);
          gl_FragColor = vec4(col * 1.45, g * vAlpha * 0.72);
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
    this.uniforms.uAudioHigh.value = audio.high;

    // Heaven stays 100% radiant through Acts 1-4 (0.00 -> 0.70), then gracefully parts & dissolves
    // as the camera exits the Stained-Glass Cathedral into pure infinite Space & the Amber Black Hole!
    const heavenFade = 1.0 - smoothstep(0.69, 0.81, loopPhase) * (1.0 - smoothstep(0.955, 0.985, loopPhase));
    this.uniforms.uHeavenFade.value = heavenFade;
    this.domeMesh.visible = heavenFade > 0.01;

    const tau = loopPhase * Math.PI * 2.0;

    for (const h of this.halos) {
      h.mesh.rotation.z = elapsed * 0.9 + h.phase;
    }

    for (const obj of this.heavenObjects) {
      const bob = obj.floatAmp ? Math.sin(tau * 2.0 + obj.floatPhase) * obj.floatAmp : 0;
      obj.mesh.position.set(obj.basePos.x, obj.basePos.y + bob, obj.basePos.z);
      obj.mesh.rotation.copy(obj.baseRot);
      obj.mesh.scale.copy(obj.home.baseScale);
      applyBlackHoleAbsorption(obj.mesh, obj.home, loopPhase, PORTAL_BH_POS);
    }

    for (const d of this.doves) {
      const ang = tau * 2.0 + d.phase;
      const x = d.centerX + Math.cos(ang) * d.orbitR;
      const y = d.centerY + Math.sin(ang * 2.0) * 3.2;
      const z = d.centerZ + Math.sin(ang) * d.orbitR * 0.65;
      d.rig.position.set(x, y, z);
      d.rig.rotation.set(0, Math.atan2(-Math.sin(ang), Math.cos(ang) * 0.65), Math.sin(ang) * 0.28);
      d.rig.scale.copy(d.home.baseScale);

      const flap = Math.sin(elapsed * d.flapSpeed + d.phase) * 0.68;
      d.wingL.rotation.z = flap;
      d.wingR.rotation.z = -flap;

      applyBlackHoleAbsorption(d.rig, d.home, loopPhase, PORTAL_BH_POS);
    }
  }
}
