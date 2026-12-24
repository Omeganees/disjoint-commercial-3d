import * as THREE from 'three';
import { fbm2D, ridgedFbm2D, createSeededRandom } from '../utils/noise.js';
import { applyPolyHavenPBR } from '../utils/polyhavenLoader.js';
import { applyBlackHoleAbsorption } from './blackHolePhysics.js';
import { PORTAL_BH_POS } from './CosmicOceanWorld.js';

// Replaces ALL repetitive grey side cylinders with 8 Hyper-Realistic Sculpted Floating
// Activity Terrain Islands (4 distinct Disjoint biomes/activities flanking the mirror ocean!),
// textured with real photographed CC0 1K Poly Haven PBR Diffuse + Normal + Roughness maps:
//   Zone 1 (Act 1): Emerald Moss & Cozy Lounge Pavilions ('aerial_grass_rock')
//   Zone 2 (Act 2): Alpine Snow & Spatial Voice Amphitheaters ('snow_02' + 'coast_sand_rocks_02')
//   Zone 3 (Act 3): Volcanic Basalt & Glowing Magma Shove-Vents ('rock_06')
//   Zone 4 (Act 4): Cyber Crystal Metaverse & Custom Tilemap Terraces ('rock_06' + refractive glass crystals)
// Every single island & activity structure breaks free, spaghettifies, and gets visibly absorbed
// into the Gargantua Black Hole during Act 5 (0.72 -> 0.96), resetting seamlessly at t = 0!

export class ActivityTerrains {
  constructor() {
    this.group = new THREE.Group();
    this.islands = [];
    this.lavaMats = [];
    this.pulseMats = [];

    this._initMaterials();
    this._buildZone1ForestLounge();
    this._buildZone2AlpineVoice();
    this._buildZone3VolcanicShove();
    this._buildZone4CrystalArcade();
  }

  _initMaterials() {
    // 1. Real Poly Haven 'aerial_grass_rock' (Photographed Lush Emerald Moss & Coastal Rock)
    this.forestMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#6b8a58'),
      roughness: 0.88,
      metalness: 0.04,
    });
    applyPolyHavenPBR(this.forestMat, 'aerial_grass_rock', 3, 3);

    // 2. Real Poly Haven 'snow_02' (Photographed Powdery Alpine Snow Drifts)
    this.snowMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#dce8f5'),
      roughness: 0.58,
      metalness: 0.05,
    });
    applyPolyHavenPBR(this.snowMat, 'snow_02', 3, 3);

    // 3. Real Poly Haven 'coast_sand_rocks_02' (Photographed Canyon Cliff Rock Undersides)
    this.cliffMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#6c645c'),
      roughness: 0.86,
      metalness: 0.08,
    });
    applyPolyHavenPBR(this.cliffMat, 'coast_sand_rocks_02', 3, 2);

    // 4. Real Poly Haven 'rock_06' (Photographed Striated Dark Volcanic Basalt)
    this.volcanicMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#3b3336'),
      roughness: 0.78,
      metalness: 0.16,
    });
    applyPolyHavenPBR(this.volcanicMat, 'rock_06', 3, 3);

    // 5. Cyber Obsidian Terrace Material
    this.cyberRockMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#191f33'),
      roughness: 0.28,
      metalness: 0.62,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    });
    applyPolyHavenPBR(this.cyberRockMat, 'rock_06', 2, 2);

    // Architectural Accent PBR Materials (Wood Lounge, Glass Dome, Refractive Crystal)
    this.woodMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#8c5a36'),
      roughness: 0.62,
      metalness: 0.05,
    });

    this.frostedGlassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#b8f2e6'),
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.78,
      thickness: 1.5,
      ior: 1.48,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.62,
    });

    this.crystalCyanMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#00f5d4'),
      emissive: new THREE.Color('#009e8a'),
      emissiveIntensity: 0.85,
      roughness: 0.08,
      metalness: 0.12,
      transmission: 0.65,
      ior: 1.55,
      clearcoat: 1.0,
    });

    this.crystalBlurpleMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#5865F2'),
      emissive: new THREE.Color('#3943c2'),
      emissiveIntensity: 0.9,
      roughness: 0.08,
      metalness: 0.15,
      transmission: 0.62,
      ior: 1.55,
      clearcoat: 1.0,
    });
  }

  // Sculpted Realistic Floating Island Mesh:
  // Top dome = sculpted organic fBm/ridged terrain plateau; Underside = jagged floating rock spire root!
  _createSculptedIslandMesh(radiusX, radiusZ, topH, bottomDepth, seedOffset, topMat, style = 'moss') {
    const group = new THREE.Group();

    // 1. Top sculpted terrain surface (high-res polar disc with realistic peaks/ridges!)
    const topGeo = new THREE.CylinderGeometry(1.0, 1.0, 2.5, 48, 12, false);
    const pos = topGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const r = Math.sqrt(x * x + z * z);
      const ang = Math.atan2(z, x);

      // Irregular organic rocky shoreline contour (NEVER a clean circle/cylinder!)
      const edgeWarp = 0.76 + 0.34 * fbm2D(Math.cos(ang) * 1.8 + seedOffset, Math.sin(ang) * 1.8 - seedOffset, 3);
      x *= radiusX * edgeWarp;
      z *= radiusZ * edgeWarp;

      if (y > 0) {
        const edgeMask = Math.max(0, 1.0 - r * r * 0.85);
        let relief;
        if (style === 'alpine') {
          relief = ridgedFbm2D(x * 0.045 + seedOffset, z * 0.045 - seedOffset, 4) * topH;
        } else if (style === 'volcanic') {
          relief = ridgedFbm2D(x * 0.05 + seedOffset, z * 0.05 + seedOffset, 4) * topH;
        } else if (style === 'cyber') {
          const raw = fbm2D(x * 0.04 + seedOffset, z * 0.04, 3);
          relief = Math.floor(raw * 4.0) / 4.0 * topH; // Stepped metaverse terraces
        } else {
          relief = fbm2D(x * 0.04 + seedOffset, z * 0.04 - seedOffset, 4) * topH;
        }
        y = 1.0 + relief * edgeMask;
      } else {
        // Taper jagged rock underside downward into a dramatic floating cliff root!
        const rockNoise = fbm2D(x * 0.055 - seedOffset, z * 0.055 + seedOffset, 3);
        const coneT = Math.max(0, 1.0 - r * 0.82);
        y = -2.0 - coneT * bottomDepth * (0.55 + 0.85 * rockNoise);
        x *= 0.88 - coneT * 0.32;
        z *= 0.88 - coneT * 0.32;
      }
      pos.setXYZ(i, x, y, z);
    }
    topGeo.computeVertexNormals();
    const terrainMesh = new THREE.Mesh(topGeo, topMat);
    group.add(terrainMesh);

    return group;
  }

  _registerIsland(mesh, pos, delay, swirlRadius, phase) {
    mesh.position.copy(pos);
    this.group.add(mesh);
    this.islands.push({
      mesh,
      basePos: pos.clone(),
      home: {
        baseScale: mesh.scale.clone(),
        delay,
        swirlRadius,
        spiralPhase: phase,
        tumbleX: (phase % 2 > 1 ? 1 : -1) * 1.4,
        tumbleY: 2.2,
        tumbleZ: 1.1,
      },
      bobPhase: phase,
    });
  }

  // ZONE 1 (Act 1): Emerald Forest Hangout & Warm Wooden Lounge Pavilions (framed prominently in Act 1!)
  _buildZone1ForestLounge() {
    const specs = [
      { pos: new THREE.Vector3(-34, 6.0, 32), rx: 22, rz: 26, topH: 13, bot: 16, seed: 1.2, delay: 0.48 },
      { pos: new THREE.Vector3(36, 7.0, 2), rx: 24, rz: 28, topH: 14, bot: 18, seed: 4.7, delay: 0.40 },
    ];

    const rand = createSeededRandom(7101);
    const foliageMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2d5a27'),
      roughness: 0.82,
      metalness: 0.02,
    });
    const lanternMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffbe55').multiplyScalar(1.9),
    });

    specs.forEach((sp, idx) => {
      const isl = this._createSculptedIslandMesh(sp.rx, sp.rz, sp.topH, sp.bot, sp.seed, this.forestMat, 'moss');

      // Cozy Wooden Disjoint Lounge Deck + Warm Glowing Pergola Pavilion perched on the mossy island!
      const deck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.9, 8.5), this.woodMat);
      deck.position.set(idx === 0 ? 5 : -5, sp.topH * 0.52 + 1.8, 0);
      isl.add(deck);

      // Warm glowing lounge string-lantern beacons
      for (let k = -1; k <= 1; k++) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.2, 8), this.woodMat);
        post.position.set(deck.position.x + k * 4.2, deck.position.y + 2.2, 3.2);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), lanternMat);
        bulb.position.set(post.position.x, post.position.y + 2.3, post.position.z);
        isl.add(post, bulb);
      }

      // Organic sculpted trees clustered around the cozy lounge deck
      for (let t = 0; t < 14; t++) {
        const a = rand() * Math.PI * 2;
        const r = 6 + rand() * (sp.rx * 0.55);
        const tx = Math.cos(a) * r;
        const tz = Math.sin(a) * r;
        const h = 3.5 + rand() * 5.0;
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2 + rand() * 1.8, 1), foliageMat);
        crown.position.set(tx, sp.topH * 0.48 + h * 0.65, tz);
        crown.scale.set(1.1, 0.85, 1.1);
        isl.add(crown);
      }

      this._registerIsland(isl, sp.pos, sp.delay, 26, idx * 2.4 + 0.5);
    });
  }

  // ZONE 2 (Act 2): Alpine Snow & Spatial Voice Amphitheater Terrains
  _buildZone2AlpineVoice() {
    const specs = [
      { pos: new THREE.Vector3(-48, 9.0, -88), rx: 28, rz: 32, topH: 22, bot: 20, seed: 8.3, delay: 0.30 },
      { pos: new THREE.Vector3(48, 10.0, -132), rx: 26, rz: 30, topH: 20, bot: 18, seed: 12.1, delay: 0.24 },
    ];

    const voiceRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#23A55A').multiplyScalar(1.85),
    });
    this.pulseMats.push({ mat: voiceRingMat, base: new THREE.Color('#23A55A') });

    specs.forEach((sp, idx) => {
      const isl = this._createSculptedIslandMesh(sp.rx, sp.rz, sp.topH, sp.bot, sp.seed, this.snowMat, 'alpine');

      // Frosted-Glass Spatial Voice Observatory Dome + Orbiting Green Acoustic Rings!
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(7.2, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.55),
        this.frostedGlassMat
      );
      dome.position.set(idx === 0 ? 6 : -6, sp.topH * 0.52, 0);
      isl.add(dome);

      for (let r = 0; r < 2; r++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(8.2 + r * 2.2, 0.22, 10, 48), voiceRingMat);
        ring.rotation.x = Math.PI * 0.5;
        ring.position.set(dome.position.x, dome.position.y + 1.8 + r * 2.4, 0);
        isl.add(ring);
      }

      this._registerIsland(isl, sp.pos, sp.delay, 32, idx * 2.8 + 1.2);
    });
  }

  // ZONE 3 (Act 3): Volcanic Basalt Cliffs & Glowing Magma Vents (flanking the Shove Physics Arena!)
  _buildZone3VolcanicShove() {
    const specs = [
      { pos: new THREE.Vector3(-50, 11.0, -200), rx: 28, rz: 32, topH: 24, bot: 22, seed: 16.4, delay: 0.18 },
      { pos: new THREE.Vector3(50, 12.0, -248), rx: 28, rz: 32, topH: 25, bot: 22, seed: 21.8, delay: 0.14 },
    ];

    const lavaPoolMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ff5a0a').multiplyScalar(1.9),
    });
    this.pulseMats.push({ mat: lavaPoolMat, base: new THREE.Color('#ff5a0a') });

    specs.forEach((sp, idx) => {
      const isl = this._createSculptedIslandMesh(sp.rx, sp.rz, sp.topH, sp.bot, sp.seed, this.volcanicMat, 'volcanic');

      // Glowing Molten Caldera Pool + Magma Fissure Ribbons pouring down the volcanic cliffside!
      const caldera = new THREE.Mesh(new THREE.CircleGeometry(7.8, 24), lavaPoolMat);
      caldera.rotation.x = -Math.PI * 0.5;
      caldera.position.set(idx === 0 ? 5 : -5, sp.topH * 0.56 + 1.5, 0);
      isl.add(caldera);

      // Glowing golden-orange magma waterfall ribbon spilling into space!
      const lavaFall = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 16.0), lavaPoolMat);
      lavaFall.position.set(idx === 0 ? 14 : -14, 3.0, 2.0);
      lavaFall.rotation.y = idx === 0 ? Math.PI * 0.45 : -Math.PI * 0.45;
      isl.add(lavaFall);

      this._registerIsland(isl, sp.pos, sp.delay, 36, idx * 2.1 + 2.5);
    });
  }

  // ZONE 4 (Act 4): Cyber Crystal Metaverse & Custom Tilemap Arcade Terrains
  _buildZone4CrystalArcade() {
    const specs = [
      { pos: new THREE.Vector3(-52, 16.0, -315), rx: 26, rz: 30, topH: 18, bot: 20, seed: 28.5, delay: 0.08 },
      { pos: new THREE.Vector3(52, 18.0, -365), rx: 26, rz: 30, topH: 18, bot: 20, seed: 34.2, delay: 0.04 },
    ];

    const rand = createSeededRandom(99441);

    specs.forEach((sp, idx) => {
      const isl = this._createSculptedIslandMesh(sp.rx, sp.rz, sp.topH, sp.bot, sp.seed, this.cyberRockMat, 'cyber');

      // Clusters of Refractive Physical Glass Crystal Spires (Cyan & Discord Blurple!)
      for (let c = 0; c < 14; c++) {
        const a = rand() * Math.PI * 2;
        const r = 3 + rand() * 14;
        const h = 7 + rand() * 14;
        const rad = 0.8 + rand() * 1.4;
        const cGeo = new THREE.CylinderGeometry(0.12, rad, h, 6, 1);
        cGeo.translate(0, h * 0.5, 0);
        const cMesh = new THREE.Mesh(cGeo, c % 2 === 0 ? this.crystalCyanMat : this.crystalBlurpleMat);
        cMesh.position.set(Math.cos(a) * r, sp.topH * 0.42, Math.sin(a) * r);
        cMesh.rotation.set((rand() - 0.5) * 0.5, rand() * Math.PI, (rand() - 0.5) * 0.5);
        isl.add(cMesh);
      }

      this._registerIsland(isl, sp.pos, sp.delay, 38, idx * 2.5 + 3.8);
    });
  }

  update(loopPhase, elapsed, audio) {
    const tau = loopPhase * Math.PI * 2.0;

    // Pulse emissive voice rings & volcanic lava to our 128 BPM soundtrack
    for (const pm of this.pulseMats) {
      pm.mat.color.copy(pm.base).multiplyScalar(1.55 + audio.bass * 0.95);
    }

    // Float gently in Acts 1–4, then BREAK LOOSE, SPAGHETTIFY, AND SPIRAL INTO THE BLACK HOLE in Act 5!
    for (const item of this.islands) {
      item.mesh.position.set(
        item.basePos.x,
        item.basePos.y + Math.sin(tau * 2.0 + item.bobPhase) * 1.15,
        item.basePos.z
      );
      item.mesh.rotation.set(0, Math.sin(tau + item.bobPhase) * 0.06, 0);
      item.mesh.scale.copy(item.home.baseScale);

      applyBlackHoleAbsorption(item.mesh, item.home, loopPhase, PORTAL_BH_POS);
    }
  }
}
