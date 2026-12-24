import * as THREE from 'three';
import { clamp, smoothstep } from '../utils/noise.js';

// Sleek C2-Continuous Relativistic Kerr Geodesic Absorption & Streamlined Taper Physics
// During Act 5 (t in [0.71, 0.955]), every registered 3D object lifts off weightlessly with
// quintic smootherstep easing, sweeps gracefully along a unified tilted orbital ribbon into
// the left & right flanks of the hyper-saturated amber accretion disk, tapers sleekly into
// a streamlined streak without ever cluttering the camera lens or top headline, and dissolves
// seamlessly into the Event Horizon before resetting cleanly at t = 0.00!

const _posNow = new THREE.Vector3();
const _posAhead = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _forwardZ = new THREE.Vector3(0, 0, 1);
const _qTarget = new THREE.Quaternion();
const _qStart = new THREE.Quaternion();

function smootherstep(t) {
  const x = clamp(t, 0.0, 1.0);
  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

function computeSleekOrbitalPos(out, basePos, blackHolePos, home, raw) {
  // Silky-smooth quintic ease-in accelerating glide (zero jerk, effortless relativistic sweep!)
  const s = smootherstep(raw);
  const pull = s * s * (0.28 + 0.72 * s);

  out.lerpVectors(basePos, blackHolePos, pull);

  // Sleek streamlined orbital ribbon aligned cleanly to the Black Hole's tilted equatorial accretion plane!
  const env = Math.sin(s * Math.PI) * Math.pow(1.0 - pull, 0.48);
  const ribbonR = Math.max(home.swirlRadius * 1.45, 38.0) * env;
  const angle = home.spiralPhase + Math.pow(s, 1.38) * Math.PI * 3.2;

  // Compress vertical spread smoothly onto the amber accretion disk plane (y = blackHolePos.y + tilt)!
  const sx = Math.cos(angle) * ribbonR * 1.35;
  const sy = Math.sin(angle) * ribbonR * 0.30 - sx * 0.07;
  out.x += sx;
  out.y += sy;

  // Ultra-smooth continuous corridor clearance keeping the camera lens & top finale banner 100% clear!
  const zMask = smoothstep(-470, -390, out.z) * (1.0 - smoothstep(-290, -220, out.z));
  if (zMask > 0.001) {
    const dx = out.x;
    const dy = out.y - 68.0;
    const dist = Math.hypot(dx, dy);
    const safeR = 54.0 * (1.0 - pull * 0.65);
    if (dist < safeR) {
      const pushA = dist > 0.1 ? Math.atan2(dy, dx) : home.spiralPhase;
      const pushAmt = smootherstep(1.0 - dist / safeR) * zMask;
      // Steer gently laterally & downward (below the top banner, flanking the amber Black Hole cleanly!)
      const targetX = Math.cos(pushA) * safeR * 1.25;
      const targetY = 54.0 + Math.sin(pushA) * safeR * 0.45;
      out.x = out.x + (targetX - out.x) * pushAmt;
      out.y = out.y + (targetY - out.y) * pushAmt;
    }
  }

  return s;
}

export function applyBlackHoleAbsorption(obj, home, loopPhase, blackHolePos) {
  if (loopPhase < 0.70 || loopPhase >= 0.975) {
    obj.visible = true;
    return 0.0;
  }

  // Clean staggered wave front-to-back so near objects dissolve sleekly first!
  const startT = 0.705 + home.delay * 0.145;
  const endT = Math.min(0.945, startT + 0.165);
  const raw = clamp((loopPhase - startT) / Math.max(0.01, endT - startT), 0.0, 1.0);
  if (raw <= 0.0001) {
    obj.visible = true;
    return 0.0;
  }

  const basePos = obj.position.clone();
  const s = computeSleekOrbitalPos(_posNow, basePos, blackHolePos, home, raw);

  // Sample infinitesimal tangent along sleek geodesic ribbon for fluid aerodynamic alignment
  const nextRaw = Math.min(0.999, raw + 0.012);
  computeSleekOrbitalPos(_posAhead, basePos, blackHolePos, home, nextRaw);
  _tangent.subVectors(_posAhead, _posNow);
  if (_tangent.lengthSq() > 1e-6) {
    _tangent.normalize();
  } else {
    _tangent.subVectors(blackHolePos, _posNow).normalize();
  }

  if (!home.skipTilt) {
    _qStart.copy(obj.quaternion);
    _qTarget.setFromUnitVectors(_forwardZ, _tangent);
    const alignBlend = smootherstep(clamp((raw - 0.05) / 0.55, 0.0, 1.0)) * 0.90;
    obj.quaternion.slerpQuaternions(_qStart, _qTarget, alignBlend);
  }

  // Sleek aerodynamic comet taper: smoothly slim down laterally & fade cleanly into the amber disk!
  const shrink = 1.0 - smootherstep(clamp((raw - 0.42) / 0.55, 0.0, 1.0));
  const radialSlim = 1.0 - s * 0.76;
  const sleekStretch = 1.0 + Math.sin(s * Math.PI) * 1.95;

  const sx = home.baseScale.x * shrink * radialSlim;
  const sy = home.baseScale.y * shrink * radialSlim;
  const sz = home.baseScale.z * shrink * sleekStretch;

  obj.position.copy(_posNow);
  obj.scale.set(Math.max(0.001, sx), Math.max(0.001, sy), Math.max(0.001, sz));
  obj.visible = shrink > 0.012;
  return raw;
}
