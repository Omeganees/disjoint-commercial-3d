import * as THREE from 'three';
import { clamp, smoothstep } from '../utils/noise.js';
import { PORTAL_BH_POS } from '../world/CosmicOceanWorld.js';

// Silky-Smooth 600-Sample C-Infinity Cinema Dolly / Technocrane Camera Controller
// Zero sudden snaps, zero hard terrain clamping, critically-damped quaternion slerp!

export class CommercialCamera {
  constructor() {
    this.samples = 600;
    this._bakeSmoothTrack();

    this._pos = new THREE.Vector3();
    this._look = new THREE.Vector3();
    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);
    this._rotMat = new THREE.Matrix4();
    this._targetQuat = new THREE.Quaternion();
    this._rollQuat = new THREE.Quaternion();

    this._curPos = this._bakedPos[0].clone();
    this._curQuat = new THREE.Quaternion();
    this._curFov = 54.0;
    this._curRoll = 0.0;
    this._initialized = false;
    this._lastT = 0;
  }

  _bakeSmoothTrack() {
    // 5-Act Commercial Dolly Path down the Mirror-Ocean Discord Archipelago -> Gargantua Portal
    const posKF = [
      // Act 1 (0.00 - 0.20): Wide hero glide low over mirror ocean & Act 1 Breakout Avatars (z = +16)
      { t: 0.00, p: new THREE.Vector3(0, 18, 92) },
      { t: 0.10, p: new THREE.Vector3(-4, 17, 54) },
      { t: 0.20, p: new THREE.Vector3(6, 18, -16) },

      // Act 2 (0.20 - 0.40): Close-up sweeping orbit past Spatial Hangout Island #1 (z = -105)
      // framing @alex & @kai walking up to each other with green proximity voice rings!
      { t: 0.28, p: new THREE.Vector3(10, 20, -72) },
      { t: 0.36, p: new THREE.Vector3(-8, 21, -86) },

      // Act 3 (0.40 - 0.58): Close-up ringside framing on Shove Physics & Soccer Arena Island #2 (z = -245)
      // so the live 3D Avatar SHOVE!! & tumbling flight fill center-frame!
      { t: 0.44, p: new THREE.Vector3(-6, 23, -208) },
      { t: 0.52, p: new THREE.Vector3(6, 24, -214) },
      { t: 0.58, p: new THREE.Vector3(4, 27, -264) },

      // Act 4 (0.58 - 0.72): Close-up on Custom Role Avatars & Live #general Sync Island (z = -325)
      // framed right in front of the monumental Fractured DISJOINT Monolith (z = -385)!
      { t: 0.65, p: new THREE.Vector3(0, 32, -292) },
      { t: 0.72, p: new THREE.Vector3(0, 56, -300) },

      // Act 5a (0.72 - 0.87): Wide majestic End-of-the-World vantage overlooking the Abyssal Ocean Drop-Off
      // (z = -465) as everything glides sleekly into the hyper-saturated amber Black Hole in pure #000000 void!
      { t: 0.80, p: new THREE.Vector3(0, 64, -305) },
      { t: 0.87, p: new THREE.Vector3(0, 66, -372) },

      // Act 5b (0.87 - 0.968): Silky hypersonic plunge straight across the void into the Event Horizon!
      { t: 0.93, p: new THREE.Vector3(0, 65, -555) },
      { t: 0.968, p: new THREE.Vector3(0, 64, -672) },
    ];

    const lookKF = [
      { t: 0.00, p: new THREE.Vector3(0, 18, -140) },
      { t: 0.12, p: new THREE.Vector3(0, 13, 12) },      // Act 1 Breakout Avatars + Corridor!
      { t: 0.24, p: new THREE.Vector3(0, 14, -105) },    // Act 2 Close-Up: Walk Up & Talk Avatars!
      { t: 0.36, p: new THREE.Vector3(0, 14, -105) },
      { t: 0.43, p: new THREE.Vector3(0, 17, -245) },    // Act 3 Close-Up: LIVE 3D SHOVE!! & Soccer Goal!
      { t: 0.54, p: new THREE.Vector3(1, 17, -245) },
      { t: 0.63, p: new THREE.Vector3(0, 25, -325) },    // Act 4 Close-Up: Custom Role Avatars & #general Sync!
      { t: 0.72, p: new THREE.Vector3(0, 44, -460) },
      { t: 0.82, p: PORTAL_BH_POS.clone() },             // Act 5: Wide Black Hole Absorption Finale!
      { t: 0.968, p: PORTAL_BH_POS.clone() },
    ];

    const evalKF = (kf, t) => {
      const tc = clamp(t, kf[0].t, kf[kf.length - 1].t);
      let i = 0;
      while (i < kf.length - 2 && tc > kf[i + 1].t) i++;
      const u = clamp((tc - kf[i].t) / Math.max(1e-5, kf[i + 1].t - kf[i].t), 0, 1);
      const s = u * u * (3 - 2 * u);
      return new THREE.Vector3().lerpVectors(kf[i].p, kf[i + 1].p, s);
    };

    const N = this.samples;
    const posArr = new Array(N);
    const lookArr = new Array(N);
    const rollArr = new Float32Array(N);
    const fovArr = new Float32Array(N);

    for (let i = 0; i < N; i++) {
      const t = (i / (N - 1)) * 0.968;
      posArr[i] = evalKF(posKF, t);
      lookArr[i] = evalKF(lookKF, t);
      fovArr[i] = 52.0 + smoothstep(0.18, 0.65, t) * 7.0 + smoothstep(0.76, 0.95, t) * 24.0;
    }

    this._smoothVec3(posArr, 24);
    this._smoothVec3(lookArr, 28);

    for (let i = 0; i < N; i++) {
      const t = (i / (N - 1)) * 0.968;
      const p0 = posArr[Math.max(0, i - 8)];
      const p1 = posArr[Math.min(N - 1, i + 8)];
      const lat = (p1.x - p0.x) * 0.5;
      rollArr[i] = clamp(-lat * 0.0085, -0.14, 0.14) + smoothstep(0.84, 0.96, t) * 0.35;
    }
    this._smoothScalar(rollArr, 22);
    this._smoothScalar(fovArr, 18);

    this._bakedPos = posArr;
    this._bakedLook = lookArr;
    this._bakedRoll = rollArr;
    this._bakedFov = fovArr;
  }

  _smoothVec3(arr, passes) {
    const N = arr.length;
    const tmp = arr.map((v) => v.clone());
    for (let p = 0; p < passes; p++) {
      for (let i = 1; i < N - 1; i++) {
        tmp[i].set(
          arr[i - 1].x * 0.25 + arr[i].x * 0.5 + arr[i + 1].x * 0.25,
          arr[i - 1].y * 0.25 + arr[i].y * 0.5 + arr[i + 1].y * 0.25,
          arr[i - 1].z * 0.25 + arr[i].z * 0.5 + arr[i + 1].z * 0.25
        );
      }
      for (let i = 1; i < N - 1; i++) arr[i].copy(tmp[i]);
    }
  }

  _smoothScalar(arr, passes) {
    const N = arr.length;
    const tmp = new Float32Array(N);
    for (let p = 0; p < passes; p++) {
      tmp[0] = arr[0];
      tmp[N - 1] = arr[N - 1];
      for (let i = 1; i < N - 1; i++) {
        tmp[i] = arr[i - 1] * 0.25 + arr[i] * 0.5 + arr[i + 1] * 0.25;
      }
      arr.set(tmp);
    }
  }

  getActLabel(t) {
    if (t < 0.20) return 'ACT 1 // YOUR DISCORD SERVER — REIMAGINED';
    if (t < 0.40) return 'ACT 2 // SPATIAL HANGOUTS IN ANY VOICE CHANNEL';
    if (t < 0.58) return 'ACT 3 // SHOVE FRIENDS & REAL-TIME MINI-GAMES';
    if (t < 0.76) return 'ACT 4 // 100% INSIDE DISCORD • ZERO DOWNLOADS';
    if (t < 0.95) return 'ACT 5 // ADD DISJOINT FREE ON TOP.GG';
    return 'SEAMLESS LOOP RESET';
  }

  update(camera, loopPhase, dt) {
    const t = loopPhase;
    const jumped = Math.abs(t - this._lastT) > 0.035;
    this._lastT = t;

    if (t >= 0.968) {
      const rT = (t - 0.968) / 0.032;
      this._pos.set(0, 18, 108 - rT * 12.0);
      this._look.set(0, 22, -180);
      camera.position.copy(this._pos);
      camera.fov = 52.0;
      camera.updateProjectionMatrix();
      camera.lookAt(this._look);
      this._curPos.copy(this._pos);
      this._curQuat.copy(camera.quaternion);
      this._curFov = 52.0;
      this._curRoll = 0.0;
      return { actLabel: this.getActLabel(t), speed: 1.0, roll: 0 };
    }

    const fIdx = clamp(t / 0.968, 0, 1) * (this.samples - 1);
    const i0 = Math.floor(fIdx);
    const i1 = Math.min(this.samples - 1, i0 + 1);
    const frac = fIdx - i0;

    this._pos.lerpVectors(this._bakedPos[i0], this._bakedPos[i1], frac);
    this._look.lerpVectors(this._bakedLook[i0], this._bakedLook[i1], frac);
    const targetRoll = this._bakedRoll[i0] + (this._bakedRoll[i1] - this._bakedRoll[i0]) * frac;
    const targetFov = this._bakedFov[i0] + (this._bakedFov[i1] - this._bakedFov[i0]) * frac;

    this._forward.subVectors(this._look, this._pos).normalize();
    this._up.set(0, 1, 0);
    this._right.crossVectors(this._forward, this._up).normalize();
    this._up.crossVectors(this._right, this._forward).normalize();
    this._rotMat.makeBasis(this._right, this._up, this._forward.clone().negate());
    this._targetQuat.setFromRotationMatrix(this._rotMat);
    this._rollQuat.setFromAxisAngle(new THREE.Vector3(0, 0, -1), targetRoll);
    this._targetQuat.multiply(this._rollQuat);

    if (!this._initialized || jumped) {
      this._curPos.copy(this._pos);
      this._curQuat.copy(this._targetQuat);
      this._curFov = targetFov;
      this._curRoll = targetRoll;
      this._initialized = true;
    } else {
      const aPos = 1.0 - Math.exp(-Math.max(0.001, dt) * 10.0);
      const aRot = 1.0 - Math.exp(-Math.max(0.001, dt) * 8.0);
      this._curPos.lerp(this._pos, aPos);
      this._curQuat.slerp(this._targetQuat, aRot);
      this._curFov += (targetFov - this._curFov) * aRot;
      this._curRoll += (targetRoll - this._curRoll) * aRot;
    }

    camera.position.copy(this._curPos);
    camera.quaternion.copy(this._curQuat);
    camera.fov = this._curFov;
    camera.updateProjectionMatrix();

    return {
      actLabel: this.getActLabel(t),
      speed: 1.0 + smoothstep(0.72, 0.95, t) * 4.0,
      roll: this._curRoll,
    };
  }
}
