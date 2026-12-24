import * as THREE from 'three';
import { createSeededRandom, clamp, smoothstep } from '../utils/noise.js';
import { applyBlackHoleAbsorption } from './blackHolePhysics.js';
import { PORTAL_BH_POS } from './CosmicOceanWorld.js';

// High-Craft 3D Physical Floating Discord & Disjoint Universe — Synchronized Story-Action Edition!
// Every single commercial message is ACTED OUT LIVE IN 3D right in front of the camera:
//   - Act 1 (0.02-0.19): "#general (quiet...)" pops into live 3D avatars jumping out with speech bubbles!
//   - Act 2 (0.21-0.38): Avatars on Hangout Island #1 WALK UP to each other -> green proximity voice rings
//                        interlock -> 3D audio bars & speech bubbles ("yo hop in voice!" / "loud & clear! 🔊")!
//   - Act 3 (0.40-0.57): Avatars on Shove Arena Island #2 wind up with ARTICULATED 3D ARMS, dash & SHOVE
//                        each other flying head-over-heels across the deck ("SHOVE!! 💥", "WHOA!! 💀"),
//                        kick a glowing soccer ball into a neon goal ("GOAL!! ⚽"), and payback-shove!
//   - Act 4 (0.59-0.74): Custom 3D avatars wearing floating Discord Role tags (@Admin, @VIP, @Mod) swap styles
//                        while a glowing live chat beam syncs straight into the 3D #general Discord card!
//   - Act 5 (0.72-0.95): Everything spaghettifies & spirals visibly into the Gargantua Black Hole!

export class DiscordUniverse {
  constructor() {
    this.group = new THREE.Group();
    this.floaters = [];
    this.voiceRings = [];
    this.act1Rig = null;
    this.loungeRig = null;
    this.shoveRig = null;
    this.act4Rig = null;
    this.disjointMonolith = null;

    this._initSharedMaterials();
    this._buildFloatingDiscordGlassCards();
    this._buildFloatingDiscordOrbs();
    this._buildAct1ChannelBreakoutIsland();
    this._buildSpatialHangoutIsland();
    this._buildShoveArenaIsland();
    this._buildAct4AvatarSyncIsland();
    this._buildFracturedDisjointMonolith();
  }

  _initSharedMaterials() {
    this.titaniumMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#c8d6ee'),
      metalness: 0.98,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.3,
    });

    this.chromeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f0f6ff'),
      metalness: 1.0,
      roughness: 0.025,
      clearcoat: 1.0,
      clearcoatRoughness: 0.015,
      envMapIntensity: 2.5,
    });

    this.blurplePBR = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#5865F2'),
      metalness: 0.30,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      emissive: new THREE.Color('#2c35a8'),
      emissiveIntensity: 0.42,
    });

    this.emeraldPBR = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#23A55A'),
      metalness: 0.22,
      roughness: 0.16,
      clearcoat: 1.0,
      emissive: new THREE.Color('#0f5e30'),
      emissiveIntensity: 0.40,
    });

    this.goldPBR = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#F7A022'),
      metalness: 0.78,
      roughness: 0.14,
      clearcoat: 1.0,
      emissive: new THREE.Color('#9e5200'),
      emissiveIntensity: 0.35,
    });

    this.magentaPBR = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#e040fb'),
      metalness: 0.25,
      roughness: 0.15,
      clearcoat: 1.0,
      emissive: new THREE.Color('#7b1fa2'),
      emissiveIntensity: 0.42,
    });

    this.glassShellMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#a5c8ff'),
      metalness: 0.05,
      roughness: 0.06,
      transmission: 0.72,
      thickness: 1.6,
      ior: 1.48,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.45,
    });
  }

  // Creates a razor-sharp 3D floating Discord Speech Bubble / Comic Impact Pop / Role Tag Sprite!
  _createSpeechBubble(text, bgHex = '#ffffff', fgHex = '#111214', borderHex = '#5865F2', width = 6.2, height = 1.9) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const ctx = c.getContext('2d');

    ctx.clearRect(0, 0, 512, 160);
    ctx.fillStyle = bgHex;
    ctx.beginPath();
    ctx.roundRect(14, 14, 484, 108, 34);
    ctx.fill();
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 7;
    ctx.stroke();

    // Pointer tail at bottom center
    ctx.fillStyle = bgHex;
    ctx.beginPath();
    ctx.moveTo(234, 120);
    ctx.lineTo(256, 150);
    ctx.lineTo(278, 120);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = fgHex;
    ctx.font = '900 40px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 68);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(width, height, 1);
    sp.renderOrder = 20;
    return sp;
  }

  // Articulated 3D Glossy Pixar/Vinyl-Toy Chibi Disjoint Avatar (with moving arms, hands, feet, visor & headphones!)
  _create3DChibiAvatar(bodyMat, visorColorHex, nameTag = null, roleTag = null) {
    const avatar = new THREE.Group();

    // Rounded glossy torso + head
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.15, 1.35, 12, 20), bodyMat);
    body.position.y = 2.15;
    avatar.add(body);

    // Glowing futuristic pixel visor
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.54, 0.65),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(visorColorHex).multiplyScalar(1.65) })
    );
    visor.position.set(0, 2.75, 0.85);
    avatar.add(visor);

    // Chrome gamer headphones
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.14, 10, 28, Math.PI), this.chromeMat);
    band.position.y = 2.82;
    avatar.add(band);

    const cupGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.28, 16);
    cupGeo.rotateZ(Math.PI * 0.5);
    const cupL = new THREE.Mesh(cupGeo, this.titaniumMat);
    cupL.position.set(-1.32, 2.72, 0);
    const cupR = new THREE.Mesh(cupGeo, this.titaniumMat);
    cupR.position.set(1.32, 2.72, 0);
    avatar.add(cupL, cupR);

    // Articulated Left & Right Arms (pivoted at shoulder so avatars visibly REACH OUT AND SHOVE!)
    const armGeo = new THREE.CapsuleGeometry(0.32, 0.95, 8, 12);
    armGeo.translate(0, -0.55, 0);

    const armL = new THREE.Group();
    armL.position.set(-1.35, 2.1, 0);
    armL.add(new THREE.Mesh(armGeo, bodyMat));
    const handL = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), this.chromeMat);
    handL.position.set(0, -1.15, 0);
    armL.add(handL);

    const armR = new THREE.Group();
    armR.position.set(1.35, 2.1, 0);
    armR.add(new THREE.Mesh(armGeo, bodyMat));
    const handR = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), this.chromeMat);
    handR.position.set(0, -1.15, 0);
    armR.add(handR);

    avatar.add(armL, armR);

    // Articulated Feet for snappy walk cycle
    const footGeo = new THREE.SphereGeometry(0.44, 12, 10);
    footGeo.scale(0.95, 0.65, 1.35);
    const footL = new THREE.Mesh(footGeo, this.titaniumMat);
    footL.position.set(-0.52, 0.35, 0);
    const footR = new THREE.Mesh(footGeo, this.titaniumMat);
    footR.position.set(0.52, 0.35, 0);
    avatar.add(footL, footR);

    if (roleTag) {
      const badge = this._createSpeechBubble(roleTag.text, roleTag.bg, '#ffffff', roleTag.border, 4.4, 1.35);
      badge.position.set(0, 5.1, 0);
      avatar.add(badge);
    }

    avatar.userData = { armL, armR, footL, footR, body, nameTag };
    return avatar;
  }

  _makeDiscordCardTexture(config) {
    const W = 768;
    const H = 448;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Rich sapphire-obsidian glossy crystal base (zero flat matte!)
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#1e2748');
    bg.addColorStop(0.45, '#121830');
    bg.addColorStop(1, '#0b1024');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Sweeping specular liquid-glass diagonal reflection band across upper-left!
    const sheen = ctx.createLinearGradient(0, 0, W * 0.85, H * 0.72);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    sheen.addColorStop(0.32, 'rgba(180, 215, 255, 0.09)');
    sheen.addColorStop(0.52, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W * 0.72, 0);
    ctx.lineTo(W * 0.28, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Crisp luminous chrome rim highlight around screen interior
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, H - 4);

    const accent = config.accent || '#5865F2';
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, W, 10);

    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let x = 48; x < W; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, H); ctx.stroke();
    }

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(36, 36, 220, 44, 22);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(config.badge, 146, 58);

    ctx.fillStyle = '#23A55A';
    ctx.beginPath();
    ctx.arc(W - 140, 58, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 20px "Consolas", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('LIVE', W - 122, 58);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 54px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(config.title, 36, 152);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 28px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(config.sub, 36, 212);

    const rows = config.rows || [];
    rows.forEach((row, idx) => {
      const ry = 274 + idx * 72;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(36, ry, W - 72, 56, 12);
      ctx.fill();

      ctx.fillStyle = row.col;
      ctx.beginPath();
      ctx.arc(68, ry + 28, 17, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(row.user, 100, ry + 28);
      const uw = ctx.measureText(row.user).width;

      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 22px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(row.msg, 114 + uw, ry + 28);
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  _buildFloatingDiscordGlassCards() {
    const cardSpecs = [
      {
        pos: [-24, 17, 40], rotY: 0.42, scale: 1.0,
        badge: 'DISCORD SERVER', accent: '#5865F2',
        title: '# general', sub: '1,420 Members • Turning into a World',
        rows: [
          { col: '#5865F2', user: 'alex', msg: 'just launched Disjoint in voice!!' },
          { col: '#23A55A', user: 'kai', msg: 'WAIT we can walk around our server?!' },
        ],
      },
      {
        pos: [24, 18, 12], rotY: -0.44, scale: 1.02,
        badge: 'VOICE ACTIVITY', accent: '#23A55A',
        title: '🔊 Hangout Lounge', sub: '1-Click Launch • Zero Downloads',
        rows: [
          { col: '#23A55A', user: 'Voice Connected', msg: '• 12ms Spatial Audio' },
          { col: '#F7A022', user: 'Disjoint Bot', msg: 'Spawned 14 avatars in #lounge' },
        ],
      },
      {
        pos: [-27, 20, -86], rotY: 0.40, scale: 1.08,
        badge: 'SPATIAL VOICE', accent: '#00D4C8',
        title: 'Walk Up & Talk', sub: 'Proximity makes communities feel alive',
        rows: [
          { col: '#00D4C8', user: 'alex', msg: 'yo hop in voice!' },
          { col: '#23A55A', user: 'kai', msg: 'loud & clear right next to you 🔊' },
        ],
      },
      {
        pos: [27, 21, -218], rotY: -0.42, scale: 1.10,
        badge: 'LIVE PHYSICS', accent: '#F7A022',
        title: 'SHOVE Mechanic', sub: 'Bump & send friends flying across the room',
        rows: [
          { col: '#F7A022', user: 'kai', msg: 'WHO JUST SHOVED ME OFF THE MAP 💀' },
          { col: '#5865F2', user: 'alex', msg: '10/10 best Discord activity' },
        ],
      },
      {
        pos: [-24, 24, -318], rotY: 0.36, scale: 1.10,
        badge: 'DISCORD-NATIVE', accent: '#9D4EDD',
        title: 'Live #general Sync', sub: 'Press T in-game • Uses your Discord Roles',
        rows: [
          { col: '#9D4EDD', user: '@VIP', msg: 'gg everyone!! (synced live)' },
          { col: '#23A55A', user: 'Top.gg', msg: '★★★★★ 5.0 / 5.0 Rating • Free' },
        ],
      },
      {
        pos: [26, 26, -328], rotY: -0.36, scale: 1.12,
        badge: 'TOP.GG / FREE', accent: '#5865F2',
        title: 'Add Disjoint Now', sub: 'top.gg/bot/1451100464522461215',
        rows: [
          { col: '#5865F2', user: 'Install', msg: 'Add to Server or Install as User App' },
          { col: '#23A55A', user: 'Cost', msg: '100% Free • Instant Voice Launch' },
        ],
      },
    ];

    const frameGeo = new THREE.BoxGeometry(16.6, 9.8, 0.55);
    const screenGeo = new THREE.PlaneGeometry(15.8, 9.15);
    const rimGeo = new THREE.BoxGeometry(16.9, 10.1, 0.25);

    cardSpecs.forEach((spec, idx) => {
      const card = new THREE.Group();
      card.position.set(...spec.pos);
      card.rotation.y = spec.rotY;
      card.scale.setScalar(spec.scale);

      card.add(new THREE.Mesh(frameGeo, this.titaniumMat));

      const rim = new THREE.Mesh(
        rimGeo,
        new THREE.MeshBasicMaterial({ color: new THREE.Color(spec.accent).multiplyScalar(1.35) })
      );
      rim.position.z = -0.18;
      card.add(rim);

      const tex = this._makeDiscordCardTexture(spec);
      const scrMat = new THREE.MeshPhysicalMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.72,
        roughness: 0.025,
        metalness: 0.26,
        clearcoat: 1.0,
        clearcoatRoughness: 0.015,
        envMapIntensity: 2.2,
      });
      const frontScreen = new THREE.Mesh(screenGeo, scrMat);
      frontScreen.position.z = 0.29;
      card.add(frontScreen);

      this.group.add(card);
      this.floaters.push({
        mesh: card,
        basePos: new THREE.Vector3(...spec.pos),
        baseY: spec.pos[1],
        baseRotY: spec.rotY,
        phase: idx * 1.15,
        amp: 0.75,
        home: {
          baseScale: new THREE.Vector3(spec.scale, spec.scale, spec.scale),
          delay: Math.max(0.02, 0.40 - idx * 0.065),
          swirlRadius: 24,
          spiralPhase: idx * 1.4,
          tumbleX: 0.4,
          tumbleY: 0.8,
          tumbleZ: 0.4,
        },
      });
    });
  }

  _makeOrbIconTexture(symbol, bgHex) {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 120);
    g.addColorStop(0, bgHex);
    g.addColorStop(1, 'rgba(10, 12, 24, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(128, 128, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 108px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, 128, 134);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildFloatingDiscordOrbs() {
    const rand = createSeededRandom(55123);
    const icons = [
      { sym: '#', col: '#5865F2' },
      { sym: '🔊', col: '#23A55A' },
      { sym: '⚡', col: '#F7A022' },
      { sym: '★', col: '#FFE066' },
      { sym: '🎮', col: '#00F5D4' },
    ];
    const iconTextures = icons.map((ic) => this._makeOrbIconTexture(ic.sym, ic.col));
    const sphereGeo = new THREE.SphereGeometry(2.4, 24, 20);
    const ringGeo = new THREE.TorusGeometry(3.4, 0.14, 10, 48);
    const spriteGeo = new THREE.PlaneGeometry(3.1, 3.1);

    for (let i = 0; i < 24; i++) {
      const icIdx = i % icons.length;
      const orb = new THREE.Group();
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (16 + rand() * 34);
      const y = 8 + rand() * 34;
      const z = 55 - i * 19.5;
      orb.position.set(x, y, z);

      orb.add(new THREE.Mesh(sphereGeo, this.glassShellMat));

      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: new THREE.Color(icons[icIdx].col).multiplyScalar(1.4) })
      );
      ring.rotation.x = Math.PI * 0.42;
      ring.rotation.y = rand() * Math.PI;
      orb.add(ring);

      orb.add(new THREE.Mesh(
        spriteGeo,
        new THREE.MeshBasicMaterial({ map: iconTextures[icIdx], transparent: true, depthWrite: false, side: THREE.DoubleSide })
      ));

      const sc = 0.72 + rand() * 0.55;
      orb.scale.setScalar(sc);
      this.group.add(orb);
      this.floaters.push({
        mesh: orb,
        ring,
        basePos: new THREE.Vector3(x, y, z),
        baseY: y,
        baseRotY: 0,
        phase: rand() * Math.PI * 2,
        amp: 1.5,
        spin: (rand() > 0.5 ? 1 : -1) * (0.4 + rand() * 0.6),
        home: {
          baseScale: new THREE.Vector3(sc, sc, sc),
          delay: Math.max(0.01, (z + 420) / 1100),
          swirlRadius: 28,
          spiralPhase: i * 0.9,
          tumbleX: 3.2,
          tumbleY: 4.0,
          tumbleZ: 2.5,
        },
      });
    }
  }

  _makeTiledIslandTexture(accentHex) {
    // Gilded Celestial Pearl-Marble & Iridescent Heaven Tile Deck (matches the Stained-Glass Cathedral!)
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');

    const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#eef3ff');
    grad.addColorStop(1, '#cddaf8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Delicate 24K gold inlay gridlines
    ctx.strokeStyle = 'rgba(218, 165, 32, 0.34)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= size; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
    }
    // Inner golden cathedral rosette ring + vibrant Discord activity rim
    ctx.strokeStyle = '#e6b422';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(256, 256, 175, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(256, 256, 238, 0, Math.PI * 2);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ACT 1 BREAKOUT ISLAND (z = +16): Avatars literally jump out of a #general channel portal celebrating!
  _buildAct1ChannelBreakoutIsland() {
    const island = new THREE.Group();
    island.position.set(0, 8.5, 16);

    const deck = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 9.0, 1.8, 40), this.titaniumMat);
    island.add(deck);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(11.1, 40).rotateX(-Math.PI * 0.5),
      new THREE.MeshPhysicalMaterial({ map: this._makeTiledIslandTexture('#5865F2'), roughness: 0.18, clearcoat: 0.9 })
    );
    floor.position.y = 0.92;
    island.add(floor);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(11.6, 0.24, 10, 56).rotateX(Math.PI * 0.5),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#5865F2').multiplyScalar(1.7) })
    );
    rim.position.y = 0.72;
    island.add(rim);

    const a1 = this._create3DChibiAvatar(this.blurplePBR, '#00F5D4');
    a1.position.set(-3.2, 0.95, 0.5);
    const a2 = this._create3DChibiAvatar(this.emeraldPBR, '#FFE066');
    a2.position.set(3.2, 0.95, -0.5);

    const b1 = this._createSpeechBubble("WE'RE IN 3D?!", '#5865F2', '#ffffff', '#ffffff', 5.6, 1.7);
    b1.position.set(-3.2, 6.2, 0.5);
    const b2 = this._createSpeechBubble('LET’S GOOO!!', '#23A55A', '#ffffff', '#ffffff', 5.2, 1.7);
    b2.position.set(3.2, 6.2, -0.5);

    island.add(a1, a2, b1, b2);
    this.act1Rig = { a1, a2, b1, b2 };

    this.group.add(island);
    this.floaters.push({
      mesh: island,
      basePos: new THREE.Vector3(0, 8.5, 16),
      baseY: 8.5,
      baseRotY: 0,
      phase: 0.2,
      amp: 0.55,
      home: {
        baseScale: new THREE.Vector3(1, 1, 1),
        delay: 0.36,
        swirlRadius: 24,
        spiralPhase: 0.8,
        tumbleX: 1.5,
        tumbleY: 2.8,
        tumbleZ: 1.2,
      },
    });
  }

  // ACT 2: SPATIAL HANGOUT ISLAND #1 (z = -105)
  // Choreographed live action: @alex & @kai WALK UP to each other -> green Discord Proximity Voice rings
  // light up & interlock -> floating 3D voice bars & chat bubbles ("yo hop in voice!" / "loud & clear! 🔊")!
  _buildSpatialHangoutIsland() {
    const island = new THREE.Group();
    island.position.set(0, 10.5, -105);

    island.add(new THREE.Mesh(new THREE.CylinderGeometry(14.8, 11.4, 2.2, 48), this.titaniumMat));

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(14.4, 48).rotateX(-Math.PI * 0.5),
      new THREE.MeshPhysicalMaterial({ map: this._makeTiledIslandTexture('#23A55A'), roughness: 0.16, clearcoat: 0.95 })
    );
    floor.position.y = 1.12;
    island.add(floor);

    const neonRim = new THREE.Mesh(
      new THREE.TorusGeometry(14.9, 0.28, 12, 64).rotateX(Math.PI * 0.5),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#23A55A').multiplyScalar(1.75) })
    );
    neonRim.position.y = 0.85;
    island.add(neonRim);

    // Cozy 3D Lounge Couch
    const couch = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.8, 2.4), this.blurplePBR);
    couch.position.set(0, 2.0, -7.8);
    island.add(couch);

    const alex = this._create3DChibiAvatar(this.blurplePBR, '#00F5D4');
    const kai = this._create3DChibiAvatar(this.emeraldPBR, '#FFE066');
    const mia = this._create3DChibiAvatar(this.goldPBR, '#FFFFFF');

    const bubbleAlex = this._createSpeechBubble('yo hop in voice!', '#ffffff', '#111214', '#23A55A', 6.4, 1.85);
    const bubbleKai = this._createSpeechBubble('loud & clear! 🔊', '#23A55A', '#ffffff', '#ffffff', 6.4, 1.85);
    const bubbleMia = this._createSpeechBubble('omw to vibe!', '#5865F2', '#ffffff', '#ffffff', 5.6, 1.7);

    // Expanding Green Proximity Voice Rings beneath talking avatars
    const makeRing = () => {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#23A55A').multiplyScalar(1.9),
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.15, 40).rotateX(-Math.PI * 0.5), mat);
      mesh.position.y = 1.24;
      island.add(mesh);
      return { mesh, mat };
    };
    const rAlex = makeRing();
    const rKai = makeRing();
    const rMia = makeRing();

    island.add(alex, kai, mia, bubbleAlex, bubbleKai, bubbleMia);
    this.loungeRig = { alex, kai, mia, bubbleAlex, bubbleKai, bubbleMia, rAlex, rKai, rMia };

    this.group.add(island);
    this.floaters.push({
      mesh: island,
      basePos: new THREE.Vector3(0, 10.5, -105),
      baseY: 10.5,
      baseRotY: 0,
      phase: 0.6,
      amp: 0.6,
      home: {
        baseScale: new THREE.Vector3(1, 1, 1),
        delay: 0.28,
        swirlRadius: 22,
        spiralPhase: 1.2,
        tumbleX: 1.2,
        tumbleY: 2.8,
        tumbleZ: 1.4,
      },
    });
  }

  // ACT 3: LIVE SHOVE PHYSICS & MINI-GAME ARENA ISLAND #2 (z = -245)
  // Choreographed STRICTLY to Act 3 ("Shove friends. Play games." t = 0.405 -> 0.565):
  //   1) @alex winds up, reaches BOTH 3D arms forward, dashes into @kai -> MASSIVE "SHOVE!! 💥" impact!
  //   2) @kai flies tumbling head-over-heels across the platform yelling "WHOA!! 💀"!
  //   3) @mia kicks glowing soccer ball into the neon goal ("GOAL!! ⚽") & playfully shoves @alex back ("PAYBACK!! ⚡")!
  _buildShoveArenaIsland() {
    const island = new THREE.Group();
    island.position.set(0, 13.5, -245);

    island.add(new THREE.Mesh(new THREE.CylinderGeometry(16.0, 12.2, 2.2, 48), this.titaniumMat));

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(15.6, 48).rotateX(-Math.PI * 0.5),
      new THREE.MeshPhysicalMaterial({ map: this._makeTiledIslandTexture('#F7A022'), roughness: 0.16, clearcoat: 0.95 })
    );
    floor.position.y = 1.12;
    island.add(floor);

    const neonRim = new THREE.Mesh(
      new THREE.TorusGeometry(16.1, 0.30, 12, 64).rotateX(Math.PI * 0.5),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#F7A022').multiplyScalar(1.85) })
    );
    neonRim.position.y = 0.85;
    island.add(neonRim);

    // Glowing Mini-Game Neon Soccer Goal Arch on back-right edge!
    const goalMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#00F5D4').multiplyScalar(1.8) });
    const goalPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.2, 10), goalMat);
    goalPostL.position.set(8.5, 3.2, -7.0);
    const goalPostR = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.2, 10), goalMat);
    goalPostR.position.set(12.2, 3.2, -4.0);
    const goalBar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.8, 10), goalMat);
    goalBar.position.set(10.35, 5.2, -5.5);
    goalBar.rotation.set(0.62, 0.65, Math.PI * 0.5);
    island.add(goalPostL, goalPostR, goalBar);

    const shover = this._create3DChibiAvatar(this.blurplePBR, '#00F5D4');
    const target = this._create3DChibiAvatar(this.emeraldPBR, '#FFE066');
    const kicker = this._create3DChibiAvatar(this.goldPBR, '#FFFFFF');

    // Comic 3D Action Pop Bubbles synced right to the shoves & soccer goal!
    const popShove = this._createSpeechBubble('SHOVE!! 💥', '#F7A022', '#111214', '#ffffff', 6.4, 2.0);
    const popWhoa = this._createSpeechBubble('WHOA!! 💀', '#ef4444', '#ffffff', '#ffe066', 5.4, 1.8);
    const popGoal = this._createSpeechBubble('GOAL!! ⚽', '#00F5D4', '#111214', '#ffffff', 5.4, 1.8);
    const popPayback = this._createSpeechBubble('PAYBACK!! ⚡', '#5865F2', '#ffffff', '#ffe066', 6.2, 1.9);

    const ball = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15, 1),
      new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        emissive: '#00f5d4',
        emissiveIntensity: 0.65,
        roughness: 0.1,
        metalness: 0.35,
        clearcoat: 1.0,
      })
    );

    const shockMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#FFE066').multiplyScalar(2.4),
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
    });
    const shock = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.9, 36).rotateX(-Math.PI * 0.5), shockMat);
    shock.position.y = 1.38;

    // 14 golden comic impact spark cubes bursting radially on impact!
    const sparkGroup = new THREE.Group();
    const sparks = [];
    const sparkGeo = new THREE.OctahedronGeometry(0.42, 0);
    const sparkMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFE066').multiplyScalar(2.2) });
    for (let i = 0; i < 14; i++) {
      const sp = new THREE.Mesh(sparkGeo, sparkMat);
      sparkGroup.add(sp);
      sparks.push({
        mesh: sp,
        dir: new THREE.Vector3(Math.cos((i / 14) * Math.PI * 2), 0.35 + (i % 3) * 0.3, Math.sin((i / 14) * Math.PI * 2)).normalize(),
      });
    }

    island.add(shover, target, kicker, ball, shock, sparkGroup, popShove, popWhoa, popGoal, popPayback);
    this.shoveRig = { shover, target, kicker, ball, shock, shockMat, sparkGroup, sparks, popShove, popWhoa, popGoal, popPayback };

    this.group.add(island);
    this.floaters.push({
      mesh: island,
      basePos: new THREE.Vector3(0, 13.5, -245),
      baseY: 13.5,
      baseRotY: 0,
      phase: 2.2,
      amp: 0.55,
      home: {
        baseScale: new THREE.Vector3(1, 1, 1),
        delay: 0.16,
        swirlRadius: 26,
        spiralPhase: 3.6,
        tumbleX: 1.5,
        tumbleY: 3.2,
        tumbleZ: 1.6,
      },
    });
  }

  // ACT 4: CUSTOM AVATARS, DISCORD ROLES & LIVE #GENERAL SYNC PLATFORM (z = -325)
  _buildAct4AvatarSyncIsland() {
    const island = new THREE.Group();
    island.position.set(0, 21.0, -325);

    island.add(new THREE.Mesh(new THREE.CylinderGeometry(12.5, 9.6, 1.8, 44), this.titaniumMat));

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(12.1, 44).rotateX(-Math.PI * 0.5),
      new THREE.MeshPhysicalMaterial({ map: this._makeTiledIslandTexture('#00F5D4'), roughness: 0.16, clearcoat: 0.95 })
    );
    floor.position.y = 0.92;
    island.add(floor);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(12.6, 0.26, 12, 56).rotateX(Math.PI * 0.5),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#00F5D4').multiplyScalar(1.8) })
    );
    rim.position.y = 0.72;
    island.add(rim);

    // 3 Customizable 3D Avatars wearing glowing Discord Role Badges!
    const av1 = this._create3DChibiAvatar(this.blurplePBR, '#00F5D4', null, { text: '@Admin', bg: '#5865F2', border: '#ffffff' });
    av1.position.set(-5.8, 0.95, 1.0);
    const av2 = this._create3DChibiAvatar(this.magentaPBR, '#FFE066', null, { text: '@VIP', bg: '#9D4EDD', border: '#00F5D4' });
    av2.position.set(0, 0.95, -2.0);
    const av3 = this._create3DChibiAvatar(this.emeraldPBR, '#FFFFFF', null, { text: '@Mod', bg: '#23A55A', border: '#ffffff' });
    av3.position.set(5.8, 0.95, 1.0);

    // Live "#general Sync" Chat Bubble shooting straight toward the left #general card!
    const syncBubble = this._createSpeechBubble('💬 #general: gg!!', '#1E1F22', '#00F5D4', '#00F5D4', 6.4, 1.8);
    syncBubble.position.set(0, 7.6, -2.0);

    // Glowing cyan energy stream connecting center typing avatar straight to the floating #general card (-24, 24, -318)!
    const beamCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 4.5, -2.0),
      new THREE.Vector3(-12, 9.5, 2.0),
      new THREE.Vector3(-22, 3.0, 7.0)
    );
    const syncBeamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#00F5D4').multiplyScalar(2.0),
      transparent: true,
      opacity: 0.75,
    });
    const syncBeam = new THREE.Mesh(new THREE.TubeGeometry(beamCurve, 24, 0.16, 8, false), syncBeamMat);

    island.add(av1, av2, av3, syncBubble, syncBeam);
    this.act4Rig = { av1, av2, av3, syncBubble, syncBeamMat };

    this.group.add(island);
    this.floaters.push({
      mesh: island,
      basePos: new THREE.Vector3(0, 21.0, -325),
      baseY: 21.0,
      baseRotY: 0,
      phase: 3.1,
      amp: 0.6,
      home: {
        baseScale: new THREE.Vector3(1, 1, 1),
        delay: 0.08,
        swirlRadius: 24,
        spiralPhase: 2.2,
        tumbleX: 1.4,
        tumbleY: 3.0,
        tumbleZ: 1.5,
      },
    });
  }

  _buildFracturedDisjointMonolith() {
    const mono = new THREE.Group();
    mono.position.set(0, 38, -385);

    const leftShape = new THREE.Shape();
    leftShape.moveTo(-16, -14);
    leftShape.lineTo(-1, -14);
    leftShape.lineTo(-3.5, -4);
    leftShape.lineTo(1.5, 4);
    leftShape.lineTo(-2.0, 14);
    leftShape.lineTo(-16, 14);
    leftShape.closePath();

    const extrudeOpts = { depth: 3.8, bevelEnabled: true, bevelThickness: 0.7, bevelSize: 0.6, bevelSegments: 4 };
    const leftGeo = new THREE.ExtrudeGeometry(leftShape, extrudeOpts);
    leftGeo.translate(0, 0, -1.9);
    const leftMesh = new THREE.Mesh(leftGeo, this.blurplePBR);
    leftMesh.position.x = -3.8;

    const eyeGeo = new THREE.BoxGeometry(3.6, 4.2, 4.8);
    const leftEye = new THREE.Mesh(eyeGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(1.8) }));
    leftEye.position.set(-9.5, 1.5, 0);
    leftMesh.add(leftEye);

    const rightShape = new THREE.Shape();
    rightShape.moveTo(1.2, -14);
    rightShape.lineTo(16, -14);
    rightShape.lineTo(16, 14);
    rightShape.lineTo(0.2, 14);
    rightShape.lineTo(3.8, 4);
    rightShape.lineTo(-1.2, -4);
    rightShape.closePath();

    const rightGeo = new THREE.ExtrudeGeometry(rightShape, extrudeOpts);
    rightGeo.translate(0, 0, -1.9);
    const rightMesh = new THREE.Mesh(rightGeo, this.chromeMat);
    rightMesh.position.x = 3.8;

    const rightEye = new THREE.Mesh(eyeGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color('#00F5D4').multiplyScalar(1.8) }));
    rightEye.position.set(9.5, 1.5, 0);
    rightMesh.add(rightEye);

    mono.add(leftMesh, rightMesh);
    this.disjointMonolith = {
      mono,
      leftMesh,
      rightMesh,
      leftHome: {
        baseScale: new THREE.Vector3(1, 1, 1),
        delay: 0.04,
        swirlRadius: 20,
        spiralPhase: 0.4,
        tumbleX: 1.4,
        tumbleY: 2.6,
        tumbleZ: 1.8,
      },
      rightHome: {
        baseScale: new THREE.Vector3(1, 1, 1),
        delay: 0.06,
        swirlRadius: 20,
        spiralPhase: 3.5,
        tumbleX: -1.4,
        tumbleY: -2.6,
        tumbleZ: -1.8,
      },
    };
    this.group.add(mono);
  }

  _animateWalk(av, phase, speed = 1.0) {
    const { armL, armR, footL, footR } = av.userData;
    const sw = Math.sin(phase) * 0.72 * speed;
    armL.rotation.x = sw;
    armR.rotation.x = -sw;
    armL.rotation.z = 0.12;
    armR.rotation.z = -0.12;
    footL.position.z = -sw * 0.45;
    footR.position.z = sw * 0.45;
  }

  _animateCelebrate(av, phase) {
    const { armL, armR } = av.userData;
    armL.rotation.x = -2.4 + Math.sin(phase) * 0.35;
    armR.rotation.x = -2.4 - Math.sin(phase) * 0.35;
    armL.rotation.z = 0.35;
    armR.rotation.z = -0.35;
  }

  update(loopPhase, elapsed, audio) {
    const tau = loopPhase * Math.PI * 2.0;

    // 1. Floaters + Full Act 5 Black Hole Absorption
    for (const f of this.floaters) {
      f.mesh.position.set(
        f.basePos.x,
        f.baseY + Math.sin(tau * 2.0 + f.phase) * f.amp,
        f.basePos.z
      );
      f.mesh.rotation.set(0, f.spin ? tau * f.spin + f.phase : f.baseRotY, 0);
      f.mesh.scale.copy(f.home.baseScale);
      if (f.ring) f.ring.rotation.z = tau * 2.0 + f.phase;
      applyBlackHoleAbsorption(f.mesh, f.home, loopPhase, PORTAL_BH_POS);
    }

    // --- ACT 1 LIVE ACTION: Avatars jumping & celebrating out of #general! ---
    if (this.act1Rig) {
      const { a1, a2, b1, b2 } = this.act1Rig;
      a1.position.y = 0.95 + Math.abs(Math.sin(tau * 10.0)) * 1.1;
      a2.position.y = 0.95 + Math.abs(Math.sin(tau * 10.0 + 1.5)) * 1.1;
      a1.rotation.y = 0.25 + Math.sin(tau * 3.0) * 0.25;
      a2.rotation.y = -0.25 - Math.sin(tau * 3.0) * 0.25;
      this._animateCelebrate(a1, tau * 14.0);
      this._animateCelebrate(a2, tau * 14.0 + 1.2);
      b1.position.y = a1.position.y + 5.7;
      b2.position.y = a2.position.y + 5.7;
    }

    // --- ACT 2 LIVE ACTION ("Walk up. Talk. Vibe out.") SYNCED TO t in [0.20, 0.39] ---
    if (this.loungeRig) {
      const { alex, kai, mia, bubbleAlex, bubbleKai, bubbleMia, rAlex, rKai, rMia } = this.loungeRig;
      // Normalize Act 2 window so walking up happens right as the user reads "Walk up. Talk. Vibe out."!
      const act2U = clamp((loopPhase - 0.19) / 0.18, 0.0, 1.0);
      const approach = smoothstep(0.0, 0.38, act2U); // 0 -> 1 as they walk right up to each other!

      // @alex walks from left (-8.5) -> center-left (-2.4)
      alex.position.set(-8.5 + approach * 6.1, 1.15 + Math.abs(Math.sin(tau * 14.0)) * (1.0 - approach * 0.7) * 0.45, 2.2);
      alex.rotation.y = Math.PI * 0.48;
      // @kai walks from right (+8.5) -> center-right (+2.4)
      kai.position.set(8.5 - approach * 6.1, 1.15 + Math.abs(Math.sin(tau * 14.0 + 1.1)) * (1.0 - approach * 0.7) * 0.45, 2.2);
      kai.rotation.y = -Math.PI * 0.48;
      // @mia walks forward from sofa (z = -5.5 -> -1.4) to join the hangout circle!
      const miaApp = smoothstep(0.22, 0.65, act2U);
      mia.position.set(0, 1.15 + Math.abs(Math.sin(tau * 14.0 + 2.0)) * (1.0 - miaApp * 0.7) * 0.45, -5.2 + miaApp * 3.8);
      mia.rotation.y = 0;

      if (approach < 0.95) {
        this._animateWalk(alex, tau * 18.0, 1.0);
        this._animateWalk(kai, tau * 18.0 + 1.5, 1.0);
      } else {
        // Vibing & waving while chatting in proximity voice!
        alex.position.y = 1.15 + audio.bass * 0.65;
        kai.position.y = 1.15 + audio.bass * 0.65;
        this._animateCelebrate(alex, tau * 12.0);
        this._animateCelebrate(kai, tau * 12.0 + 1.5);
      }
      this._animateWalk(mia, tau * 18.0 + 0.7, miaApp < 0.95 ? 1.0 : 0.2);

      // Proximity Voice Rings light up brightly once avatars walk into proximity range!
      const talking = smoothstep(0.25, 0.45, act2U);
      const pulseRing = (rObj, av, ph) => {
        rObj.mesh.position.set(av.position.x, 1.26, av.position.z);
        const cyc = (loopPhase * 9.0 + ph) % 1.0;
        const sc = 0.75 + cyc * 2.5;
        rObj.mesh.scale.set(sc, sc, 1);
        rObj.mat.opacity = (1.0 - cyc) * (0.25 + talking * 0.75);
      };
      pulseRing(rAlex, alex, 0.0);
      pulseRing(rKai, kai, 0.33);
      pulseRing(rMia, mia, 0.66);

      // Synchronized Speech Bubbles cleanly staggered in X & Y so zero labels ever overlap!
      bubbleAlex.position.set(alex.position.x - 1.4, alex.position.y + 6.4, alex.position.z);
      bubbleAlex.material.opacity = smoothstep(0.28, 0.40, act2U);
      bubbleKai.position.set(kai.position.x + 1.4, kai.position.y + 5.0, kai.position.z);
      bubbleKai.material.opacity = smoothstep(0.46, 0.58, act2U);
      bubbleMia.position.set(mia.position.x, mia.position.y + 5.6, mia.position.z);
      bubbleMia.material.opacity = smoothstep(0.62, 0.74, act2U);
    }

    // --- ACT 3 LIVE ACTION ("Shove friends. Play games.") SYNCED STRICTLY TO t in [0.39, 0.58] ---
    if (this.shoveRig) {
      const { shover, target, kicker, ball, shock, shockMat, sparkGroup, sparks, popShove, popWhoa, popGoal, popPayback } = this.shoveRig;

      // Exact beat-locked local timeline u in [0, 1] across Act 3 (0.395 -> 0.575)!
      // Also cycles gracefully outside Act 3 so Act 3 arena always looks alive from afar!
      const inAct3 = loopPhase >= 0.395 && loopPhase <= 0.575;
      const u = inAct3 ? (loopPhase - 0.395) / 0.18 : (loopPhase * 5.5) % 1.0;

      // Phase A (u: 0.00 -> 0.16): @alex winds up -> dashes right into @kai with BOTH ARMS EXTENDED TO SHOVE!
      // Phase B (u: 0.16 -> 0.56): IMPACT ("SHOVE!! 💥")! @kai launches flying & spinning across the deck ("WHOA!! 💀")!
      // Phase C (u: 0.56 -> 0.74): @mia kicks soccer ball into the neon goal ("GOAL!! ⚽")!
      // Phase D (u: 0.74 -> 1.00): @kai sprints back & PLAYFULLY SHOVES @alex back ("PAYBACK!! ⚡")!
      if (u < 0.16) {
        const dash = smoothstep(0.0, 1.0, u / 0.16);
        shover.position.set(-8.5 + dash * 7.2, 1.15, 1.5);
        shover.rotation.set(0, Math.PI * 0.5, -0.28 * dash); // Leaning forward aggressively to shove!
        // Reach BOTH articulated 3D arms straight forward in an unmistakable SHOVE pose!
        shover.userData.armL.rotation.set(-Math.PI * 0.48, 0, 0.15);
        shover.userData.armR.rotation.set(-Math.PI * 0.48, 0, -0.15);

        target.position.set(0.6, 1.15, 1.5);
        target.rotation.set(0, -Math.PI * 0.5, 0);
        this._animateWalk(target, tau * 8.0, 0.2);

        popShove.material.opacity = 0;
        popWhoa.material.opacity = 0;
        popPayback.material.opacity = 0;
        shockMat.opacity = 0;
        sparkGroup.visible = false;
      } else if (u < 0.56) {
        const f = (u - 0.16) / 0.40; // 0 -> 1 flight of shoved friend!
        // Shover follows through with arms outstretched!
        shover.position.set(-1.3 + Math.sin(f * Math.PI) * 1.4, 1.15, 1.5);
        shover.rotation.set(0, Math.PI * 0.5, -0.35 * (1.0 - f));
        shover.userData.armL.rotation.set(-Math.PI * 0.52, 0, 0.25);
        shover.userData.armR.rotation.set(-Math.PI * 0.52, 0, -0.25);

        // Shoved friend (@kai) gets BLASTED airborne, tumbling head-over-heels across the entire platform!
        const flyArc = Math.sin(Math.min(1, f * 1.25) * Math.PI);
        const flyDist = Math.pow(Math.min(1, f * 1.15), 0.62) * 11.8;
        target.position.set(0.6 + flyDist, 1.15 + flyArc * 5.2, 1.5 + Math.sin(f * 3.0) * 1.2);
        target.rotation.set(f * Math.PI * 2.0, -Math.PI * 0.5 + f * Math.PI * 3.5, -f * Math.PI * 2.5);
        // Flailing arms in mid-air!
        target.userData.armL.rotation.set(-2.5, 0, 0.75);
        target.userData.armR.rotation.set(-2.5, 0, -0.75);

        // Impact Shockwave + Radial Gold Spark Burst right at collision point!
        const impactT = Math.min(1.0, f * 2.8);
        shock.position.set(-0.2, 1.45, 1.5);
        shock.scale.set(1.0 + impactT * 6.5, 1.0 + impactT * 6.5, 1);
        shockMat.opacity = (1.0 - impactT) * 0.98;

        sparkGroup.visible = impactT < 0.95;
        sparkGroup.position.set(-0.2, 2.8, 1.5);
        for (const sp of sparks) {
          sp.mesh.position.copy(sp.dir).multiplyScalar(0.6 + impactT * 7.5);
          sp.mesh.scale.setScalar(Math.max(0.01, (1.0 - impactT) * 1.35));
          sp.mesh.rotation.set(impactT * 6, impactT * 8, 0);
        }

        // Bold 3D Comic Pop Bubbles right above the shover & flying victim (pulled forward cleanly in Z)!
        popShove.position.set(0.0, 7.6 + Math.sin(impactT * Math.PI) * 1.2, 3.2);
        popShove.material.opacity = 1.0 - smoothstep(0.65, 0.95, f);
        popWhoa.position.set(target.position.x, target.position.y + 5.1, target.position.z + 1.2);
        popWhoa.material.opacity = smoothstep(0.06, 0.16, f) * (1.0 - smoothstep(0.82, 0.98, f));
        popPayback.material.opacity = 0;
      } else {
        // Phase C & D: Payback Shove! @kai recovers & dashes back to shove @alex flying left ("PAYBACK!! ⚡")!
        const p = (u - 0.56) / 0.44;
        if (p < 0.35) {
          const d = p / 0.35;
          target.position.set(12.0 - d * 11.0, 1.15, 1.5);
          target.rotation.set(0, -Math.PI * 0.5, 0.28 * d);
          target.userData.armL.rotation.set(-Math.PI * 0.48, 0, 0.15);
          target.userData.armR.rotation.set(-Math.PI * 0.48, 0, -0.15);
          shover.position.set(-1.3, 1.15, 1.5);
          shover.rotation.set(0, Math.PI * 0.5, 0);
          shockMat.opacity = 0;
          sparkGroup.visible = false;
          popShove.material.opacity = 0;
          popWhoa.material.opacity = 0;
          popPayback.material.opacity = 0;
        } else {
          const f2 = (p - 0.35) / 0.65;
          target.position.set(1.0 - Math.sin(f2 * Math.PI) * 1.2, 1.15, 1.5);
          target.rotation.set(0, -Math.PI * 0.5, 0.32 * (1.0 - f2));
          target.userData.armL.rotation.set(-Math.PI * 0.52, 0, 0.25);
          target.userData.armR.rotation.set(-Math.PI * 0.52, 0, -0.25);

          // Now @alex gets launched airborne flying left!
          const flyArc2 = Math.sin(Math.min(1, f2 * 1.25) * Math.PI);
          const flyDist2 = Math.pow(Math.min(1, f2 * 1.15), 0.62) * 10.5;
          shover.position.set(-1.3 - flyDist2, 1.15 + flyArc2 * 4.8, 1.5);
          shover.rotation.set(-f2 * Math.PI * 2.0, Math.PI * 0.5 - f2 * Math.PI * 3.0, f2 * Math.PI * 2.2);
          shover.userData.armL.rotation.set(-2.5, 0, 0.75);
          shover.userData.armR.rotation.set(-2.5, 0, -0.75);

          const imp2 = Math.min(1.0, f2 * 2.8);
          shock.position.set(0.0, 1.45, 1.5);
          shock.scale.set(1.0 + imp2 * 6.0, 1.0 + imp2 * 6.0, 1);
          shockMat.opacity = (1.0 - imp2) * 0.95;

          sparkGroup.visible = imp2 < 0.95;
          sparkGroup.position.set(0.0, 2.8, 1.5);
          for (const sp of sparks) {
            sp.mesh.position.copy(sp.dir).multiplyScalar(0.6 + imp2 * 7.0);
            sp.mesh.scale.setScalar(Math.max(0.01, (1.0 - imp2) * 1.3));
          }

          popShove.material.opacity = 0;
          popWhoa.material.opacity = 0;
          popPayback.position.set(-0.5, 7.2 + Math.sin(imp2 * Math.PI) * 1.0, 1.5);
          popPayback.material.opacity = 1.0 - smoothstep(0.75, 0.98, f2);
        }
      }

      // 3rd Avatar (@mia) playing Soccer Mini-Game in back half of Arena!
      const kickT = clamp((u - 0.36) / 0.34, 0.0, 1.0);
      kicker.position.set(-3.5 + kickT * 4.5, 1.15, -5.2);
      kicker.rotation.y = 1.25;
      this._animateWalk(kicker, tau * 16.0, kickT < 0.4 ? 1.0 : 0.25);

      const ballArc = Math.sin(clamp((u - 0.44) / 0.32, 0.0, 1.0) * Math.PI);
      const ballProg = clamp((u - 0.44) / 0.32, 0.0, 1.0);
      ball.position.set(
        -0.5 + ballProg * 10.8,
        2.1 + ballArc * 4.5,
        -5.0 - ballProg * 0.8
      );
      ball.rotation.set(tau * 6.0, tau * 4.0, 0);

      popGoal.position.set(10.0, 7.6, -5.5);
      popGoal.material.opacity = smoothstep(0.62, 0.72, u) * (1.0 - smoothstep(0.90, 0.99, u));
    }

    // --- ACT 4 LIVE ACTION (Custom Avatars, Discord Roles & Live #general Sync) ---
    if (this.act4Rig) {
      const { av1, av2, av3, syncBubble, syncBeamMat } = this.act4Rig;
      av1.rotation.y = tau * 1.5;
      av2.rotation.y = -tau * 1.5;
      av3.rotation.y = tau * 1.5 + 1.0;
      av1.position.y = 0.95 + Math.abs(Math.sin(tau * 8.0)) * 0.45;
      av2.position.y = 0.95 + Math.abs(Math.sin(tau * 8.0 + 1.0)) * 0.45;
      av3.position.y = 0.95 + Math.abs(Math.sin(tau * 8.0 + 2.0)) * 0.45;
      this._animateCelebrate(av1, tau * 10.0);
      this._animateCelebrate(av2, tau * 10.0 + 1.0);
      this._animateCelebrate(av3, tau * 10.0 + 2.0);
      syncBubble.position.y = 8.9 + Math.sin(tau * 6.0) * 0.35;
      syncBeamMat.opacity = 0.55 + audio.bass * 0.45;
    }

    // --- MONUMENTAL FRACTURED DISJOINT MONOLITH + ABSORPTION ---
    if (this.disjointMonolith) {
      const { mono, leftMesh, rightMesh, leftHome, rightHome } = this.disjointMonolith;
      mono.position.set(0, 38 + Math.sin(tau * 2.0) * 1.6, -385);
      const openFactor = 3.8 + audio.bass * 1.4 + Math.max(0, (loopPhase - 0.64) * 26.0);
      leftMesh.position.set(-openFactor, 0, 0);
      leftMesh.rotation.set(0, 0, 0);
      leftMesh.scale.set(1, 1, 1);

      rightMesh.position.set(openFactor, 0, 0);
      rightMesh.rotation.set(0, 0, 0);
      rightMesh.scale.set(1, 1, 1);

      const localBH = PORTAL_BH_POS.clone().sub(mono.position);
      applyBlackHoleAbsorption(leftMesh, leftHome, loopPhase, localBH);
      applyBlackHoleAbsorption(rightMesh, rightHome, loopPhase, localBH);
    }
  }
}
