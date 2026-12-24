import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createSeededRandom, clamp, smoothstep } from '../utils/noise.js';
import { applyBlackHoleAbsorption } from './blackHolePhysics.js';
import { PORTAL_BH_POS } from './CosmicOceanWorld.js';

// Photorealistic Leaping 3D Fish System powered by real Khronos glTF-Sample-Assets GitHub GLB:
// https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@main/Models/BarramundiFish/glTF-Binary/BarramundiFish.glb
// - 18 gleaming wet-specular Barramundi fish leaping in graceful parabolic arcs across the mirror ocean
// - Synchronized 3D expanding water splash rings + sparkling spray droplet bursts at breach & splashdown!
// - Every leaping fish gets dramatically ripped mid-air out of the ocean and spiraled straight into the
//   MisterPrada/singularity Black Hole during Act 5!

const BARRAMUNDI_GLB_URL =
  'https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@main/Models/BarramundiFish/glTF-Binary/BarramundiFish.glb';

export class LeapingFishes {
  constructor() {
    this.group = new THREE.Group();
    this.fishes = [];
    this.splashes = [];
    this._loaded = false;

    this._buildSpecsAndSplashes();
    this._loadGitHubFishGLB();
  }

  _buildSpecsAndSplashes() {
    const rand = createSeededRandom(884211);

    // 18 carefully choreographed hero leap lanes framing Acts 1, 2, 3, and 4 on both sides of the camera flight!
    // Guaranteed multiple fish visibly airborne in EVERY act (including Act 1 intro, Act 2 hangout, Act 3 shove, Act 4 sync)!
    const heroLanes = [
      // Act 1 foreground heroes (z = +48 -> -20)
      { x: -12, z:  44, dirX:  0.45, dirZ: -0.89, span: 20, peakH: 13.5, scale: 11.5, cycles: 5, phase: 0.14 },
      { x:  13, z:  34, dirX: -0.40, dirZ: -0.91, span: 22, peakH: 15.0, scale: 12.2, cycles: 5, phase: 0.56 },
      { x: -18, z:  16, dirX:  0.55, dirZ: -0.83, span: 24, peakH: 14.5, scale: 11.8, cycles: 6, phase: 0.82 },
      { x:  17, z:  -4, dirX: -0.50, dirZ: -0.86, span: 22, peakH: 16.0, scale: 12.6, cycles: 5, phase: 0.32 },
      // Act 2 Spatial Voice mirror corridor (z = -45 -> -125)
      { x: -15, z: -52, dirX:  0.48, dirZ: -0.88, span: 24, peakH: 15.5, scale: 12.0, cycles: 6, phase: 0.08 },
      { x:  16, z: -74, dirX: -0.44, dirZ: -0.90, span: 25, peakH: 17.0, scale: 13.0, cycles: 5, phase: 0.45 },
      { x: -20, z: -96, dirX:  0.52, dirZ: -0.85, span: 23, peakH: 15.0, scale: 12.4, cycles: 6, phase: 0.72 },
      { x:  19, z: -122, dirX: -0.42, dirZ: -0.91, span: 26, peakH: 16.5, scale: 12.8, cycles: 5, phase: 0.22 },
      // Act 3 Shove Arena splashes (z = -155 -> -250)
      { x: -16, z: -158, dirX:  0.50, dirZ: -0.86, span: 25, peakH: 17.5, scale: 13.2, cycles: 6, phase: 0.18 },
      { x:  15, z: -184, dirX: -0.46, dirZ: -0.89, span: 24, peakH: 18.0, scale: 13.5, cycles: 5, phase: 0.62 },
      { x: -19, z: -214, dirX:  0.56, dirZ: -0.83, span: 24, peakH: 16.5, scale: 12.8, cycles: 6, phase: 0.40 },
      { x:  18, z: -238, dirX: -0.52, dirZ: -0.85, span: 25, peakH: 19.0, scale: 13.8, cycles: 5, phase: 0.85 },
      // Act 4 -> Act 5 Singularity horizon heroes (dramatically ripped mid-leap into the Black Hole!)
      { x: -17, z: -268, dirX:  0.48, dirZ: -0.88, span: 26, peakH: 19.5, scale: 14.0, cycles: 5, phase: 0.12 },
      { x:  16, z: -292, dirX: -0.45, dirZ: -0.89, span: 26, peakH: 20.5, scale: 14.2, cycles: 6, phase: 0.50 },
      { x: -24, z: -318, dirX:  0.60, dirZ: -0.80, span: 28, peakH: 21.0, scale: 14.5, cycles: 5, phase: 0.30 },
      { x:  23, z: -340, dirX: -0.55, dirZ: -0.83, span: 28, peakH: 22.0, scale: 14.8, cycles: 6, phase: 0.74 },
      { x: -14, z: -365, dirX:  0.35, dirZ: -0.94, span: 26, peakH: 22.5, scale: 15.0, cycles: 5, phase: 0.05 },
      { x:  14, z: -385, dirX: -0.35, dirZ: -0.94, span: 26, peakH: 23.0, scale: 15.2, cycles: 5, phase: 0.48 },
    ];

    const ringGeo = new THREE.RingGeometry(0.9, 1.55, 36);
    ringGeo.rotateX(-Math.PI * 0.5);
    const dropletGeo = new THREE.SphereGeometry(0.26, 8, 6);

    heroLanes.forEach((lane, idx) => {
      const rig = new THREE.Group();
      this.group.add(rig);

      // Build breach & splashdown expanding water rings + sparkling spray droplet bursts!
      const makeSplash = () => {
        const sg = new THREE.Group();
        const rMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color('#c8f0ff'),
          transparent: true,
          opacity: 0.0,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring1 = new THREE.Mesh(ringGeo, rMat);
        const ring2 = new THREE.Mesh(ringGeo, rMat);
        ring2.scale.setScalar(0.55);
        sg.add(ring1, ring2);

        const dMat = new THREE.MeshPhysicalMaterial({
          color: '#e6f7ff',
          emissive: '#7dd3fc',
          emissiveIntensity: 0.55,
          roughness: 0.04,
          metalness: 0.15,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.0,
        });
        const drops = [];
        for (let k = 0; k < 10; k++) {
          const dMesh = new THREE.Mesh(dropletGeo, dMat);
          const ang = (k / 10) * Math.PI * 2 + rand() * 0.4;
          const spd = 2.4 + rand() * 3.8;
          const up = 4.5 + rand() * 5.2;
          sg.add(dMesh);
          drops.push({ mesh: dMesh, vx: Math.cos(ang) * spd, vy: up, vz: Math.sin(ang) * spd });
        }
        sg.position.y = 0.16;
        this.group.add(sg);
        return { group: sg, ring1, ring2, rMat, dMat, drops };
      };

      const breachSplash = makeSplash();
      const entrySplash = makeSplash();

      const startX = lane.x - lane.dirX * lane.span * 0.5;
      const startZ = lane.z - lane.dirZ * lane.span * 0.5;
      const endX = lane.x + lane.dirX * lane.span * 0.5;
      const endZ = lane.z + lane.dirZ * lane.span * 0.5;
      breachSplash.group.position.set(startX, 0.18, startZ);
      entrySplash.group.position.set(endX, 0.18, endZ);

      const yaw = Math.atan2(lane.dirX, lane.dirZ);

      this.fishes.push({
        rig,
        modelWrap: null,
        lane,
        startX,
        startZ,
        endX,
        endZ,
        yaw,
        breachSplash,
        entrySplash,
        index: idx,
        home: {
          baseScale: new THREE.Vector3(lane.scale, lane.scale, lane.scale),
          delay: Math.max(0.01, Math.min(0.45, (lane.z + 400) / 1000)),
          swirlRadius: 24 + (idx % 4) * 5,
          spiralPhase: idx * 0.95,
          tumbleX: 0.55,
          tumbleY: 0.85,
          tumbleZ: 0.65,
        },
      });
    });
  }

  _loadGitHubFishGLB() {
    const loader = new GLTFLoader();
    loader.setCrossOrigin('anonymous');

    loader.load(
      BARRAMUNDI_GLB_URL,
      (gltf) => {
        const template = gltf.scene;

        // Normalize bounding box & forward orientation of BarramundiFish.glb:
        // Inspecting Khronos BarramundiFish: fish extends along -Z/+Z (head toward +Z or -Z; we align nose to +Z!)
        template.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(template);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        // Make fish nose point cleanly along +Z (travel direction) and normalize length to ~1.0 unit
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const normScale = 1.0 / maxDim;

        for (const f of this.fishes) {
          const clone = template.clone(true);
          clone.traverse((child) => {
            if (child.isMesh && child.material) {
              // Clone material & boost wet glossy clearcoat sheen so scales gleam like polished silver in HDRI!
              const mat = child.material.clone();
              if ('roughness' in mat) mat.roughness = Math.min(mat.roughness, 0.22);
              if ('metalness' in mat) mat.metalness = Math.max(mat.metalness, 0.35);
              if ('envMapIntensity' in mat) mat.envMapIntensity = 2.25;
              mat.needsUpdate = true;
              child.material = mat;
            }
          });

          const wrap = new THREE.Group();
          clone.position.set(-center.x * normScale, -center.y * normScale, -center.z * normScale);
          clone.scale.setScalar(normScale);
          // BarramundiFish.glb in Khronos glTF-Sample-Assets faces along +Z (if X is longest, rotate Y +PI/2)
          if (size.x > size.z) {
            clone.rotation.y = Math.PI * 0.5;
          }
          wrap.add(clone);
          f.rig.add(wrap);
          f.modelWrap = wrap;
        }
        this._loaded = true;
      },
      undefined,
      (err) => {
        console.warn('BarramundiFish.glb load warning:', err);
      }
    );
  }

  _updateSplash(splash, age) {
    // age in [0, 1] active splash animation; outside [0, 1] hidden
    if (age <= 0.0 || age >= 1.0) {
      splash.group.visible = false;
      return;
    }
    splash.group.visible = true;
    const fade = 1.0 - smoothstep(0.15, 1.0, age);
    splash.rMat.opacity = fade * 0.78;
    const rScale = 0.8 + age * 6.5;
    splash.ring1.scale.set(rScale, rScale, 1);
    splash.ring2.scale.set(rScale * 0.58, rScale * 0.58, 1);

    splash.dMat.opacity = fade * 0.92;
    const t = age * 1.15;
    for (const d of splash.drops) {
      const y = Math.max(0.02, d.vy * t - 5.8 * t * t);
      d.mesh.position.set(d.vx * t, y, d.vz * t);
      d.mesh.scale.setScalar(Math.max(0.05, fade * 1.15));
    }
  }

  update(loopPhase, elapsed) {
    if (!this._loaded) return;

    const absorbWindow = loopPhase >= 0.70 && loopPhase < 0.975;

    for (const f of this.fishes) {
      const { lane, rig, modelWrap, breachSplash, entrySplash } = f;

      // Deterministic periodic leap cycle locked cleanly to loopPhase (perfect 30s loop!)
      const cyc = (loopPhase * lane.cycles + lane.phase) % 1.0;

      // Active airborne leap occupies cyc in [0.0, 0.62]; rest is gliding underwater before next breach
      const airDur = 0.62;
      const inAir = cyc < airDur;
      const u = clamp(cyc / airDur, 0.0, 1.0);

      // Parabolic leap trajectory: smooth breach -> apex -> clean dive back into mirror ocean!
      const px = f.startX + (f.endX - f.startX) * u;
      const pz = f.startZ + (f.endZ - f.startZ) * u;
      const py = inAir ? (-2.2 + Math.sin(u * Math.PI) * lane.peakH) : -6.5;

      // Exact velocity tangent pitch so the fish arcs nose-up out of water and nose-down into water!
      const vy = Math.cos(u * Math.PI) * Math.PI * lane.peakH;
      const pitch = inAir ? -Math.atan2(vy, lane.span * 1.15) : 0.0;

      rig.position.set(px, py, pz);
      rig.rotation.set(pitch, f.yaw, Math.sin(elapsed * 16.0 + f.index) * 0.14);
      rig.scale.copy(f.home.baseScale);

      // Lively tail-fin flex while airborne
      if (modelWrap) {
        modelWrap.rotation.y = Math.sin(elapsed * 22.0 + f.index * 1.7) * 0.18;
      }

      // Trigger breach splash at u = 0.03 and re-entry splash at u = 0.96
      const breachAge = cyc < 0.30 ? (cyc - 0.02) / 0.28 : -1.0;
      const entryAge = cyc >= 0.56 && cyc < 0.90 ? (cyc - 0.56) / 0.34 : -1.0;
      this._updateSplash(breachSplash, absorbWindow ? -1.0 : breachAge);
      this._updateSplash(entrySplash, absorbWindow ? -1.0 : entryAge);

      // In Act 5, force fish above water surface as tidal singularity gravity rips them straight out of the ocean!
      if (absorbWindow) {
        const lift = smoothstep(0.70, 0.78, loopPhase);
        rig.position.y = Math.max(rig.position.y, 4.0 + lift * 14.0);
        rig.visible = true;
        applyBlackHoleAbsorption(rig, f.home, loopPhase, PORTAL_BH_POS);
      } else {
        rig.visible = py > -3.8;
      }
    }
  }
}
