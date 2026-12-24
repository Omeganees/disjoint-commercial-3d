import * as THREE from 'three';
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  BloomEffect,
  SMAAEffect,
  SMAAPreset,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
  Effect,
} from 'postprocessing';
import { smoothstep } from '../utils/noise.js';

// Custom pmndrs/postprocessing Effect for Act 5 Gravitational Lensing Vortex,
// Relativistic Singularity Flash, and Expanding Cosmic Nebula Seamless Loop Reset!
const singularityFragmentShader = /* glsl */ `
uniform float uTime;
uniform float uLensStrength;
uniform float uFlash;
uniform float uNebulaVeil;

float sHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float sNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(sHash(i), sHash(i + vec2(1.0, 0.0)), u.x),
    mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
float sFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * sNoise(p);
    p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.02;
    a *= 0.5;
  }
  return v;
}

void mainUv(inout vec2 uv) {
  if (uLensStrength > 0.001) {
    vec2 c = uv - 0.5;
    float d = length(c);
    float ang = atan(c.y, c.x);
    // Smooth radially-localized relativistic spacetime warp centered cleanly on the Singularity
    float radialMask = exp(-d * 2.4);
    float pull = uLensStrength * radialMask;
    float twist = uLensStrength * (1.15 / (d + 0.26)) * 0.16 * radialMask;
    uv = clamp(vec2(0.5) + vec2(cos(ang + twist), sin(ang + twist)) * max(0.0, d - pull * 0.11), 0.001, 0.999);
  }
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 col = inputColor.rgb;
  vec2 c = uv - 0.5;
  float dist = length(c);

  if (uNebulaVeil > 0.001) {
    float ang = atan(c.y, c.x);
    float swA = ang + 3.4 / (dist + 0.16) - uTime * 3.2;
    float n1 = sFbm(vec2(cos(swA), sin(swA)) * (dist * 3.8 + 0.4));
    vec3 neb = mix(vec3(0.02, 0.03, 0.14), vec3(0.35, 0.42, 0.98), n1)
      + vec3(0.98, 0.64, 0.16) * exp(-dist * 3.4) * 0.82;
    col = mix(col, neb, clamp(uNebulaVeil, 0.0, 1.0));
  }

  if (uFlash > 0.001) {
    col = mix(col, vec3(1.85, 1.65, 1.35), clamp(uFlash, 0.0, 1.0));
  }

  outputColor = vec4(col, inputColor.a);
}
`;

class SingularityEffect extends Effect {
  constructor() {
    super('SingularityEffect', singularityFragmentShader, {
      uniforms: new Map([
        ['uTime', new THREE.Uniform(0)],
        ['uLensStrength', new THREE.Uniform(0)],
        ['uFlash', new THREE.Uniform(0)],
        ['uNebulaVeil', new THREE.Uniform(0)],
      ]),
    });
  }
}

// Quintessential pmndrs/postprocessing Studio Pipeline (zero convolution conflicts!):
// - Pass 1: RenderPass (HalfFloat HDR)
// - Pass 2: EffectPass(SingularityEffect, BloomEffect(mipmapBlur), VignetteEffect, ToneMappingEffect(AGX))
// - Pass 3: EffectPass(SMAAEffect) (separate convolution pass as required by pmndrs/postprocessing!)
export class CinemaPipeline {
  constructor(renderer, scene, camera, width, height) {
    this.renderer = renderer;
    this.camera = camera;

    this.composer = new EffectComposer(renderer, {
      frameBufferType: THREE.HalfFloatType,
      multisampling: 0,
    });
    this.composer.setSize(width, height);

    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);

    this.bloomEffect = new BloomEffect({
      mipmapBlur: true,
      luminanceThreshold: 0.88,
      luminanceSmoothing: 0.24,
      intensity: 0.72,
      radius: 0.65,
    });

    this.vignetteEffect = new VignetteEffect({
      eskil: false,
      offset: 0.22,
      darkness: 0.40,
    });

    this.toneMappingEffect = new ToneMappingEffect({
      mode: ToneMappingMode.AGX,
    });

    this.singularityEffect = new SingularityEffect();

    this.smaaEffect = new SMAAEffect({ preset: SMAAPreset.HIGH });

    // Non-convolution effects merged cleanly into 1 GPU pass
    this.mainPass = new EffectPass(
      camera,
      this.singularityEffect,
      this.bloomEffect,
      this.vignetteEffect,
      this.toneMappingEffect
    );
    this.composer.addPass(this.mainPass);

    // SMAA convolution effect in its own dedicated pass
    this.smaaPass = new EffectPass(camera, this.smaaEffect);
    this.composer.addPass(this.smaaPass);
  }

  setQuality(mode) {
    this.smaaPass.enabled = (mode === 'ULTRA');
    this.bloomEffect.intensity = mode === 'PERF' ? 0.45 : 0.66;
  }

  resize(width, height) {
    this.composer.setSize(width, height);
  }

  render(loopPhase, elapsed, audio) {
    const t = loopPhase;
    const bhBoost = smoothstep(0.70, 0.94, t);

    this.bloomEffect.intensity = 0.62 + bhBoost * 0.52 + audio.bass * 0.22;

    const su = this.singularityEffect.uniforms;
    su.get('uTime').value = elapsed;
    // Engage full-frame gravitational spacetime lensing ONLY during the final Event Horizon plunge (0.865 -> 0.955)
    // so Act 5 finale overlays stay 100% rock-steady with zero background wobble!
    su.get('uLensStrength').value = smoothstep(0.865, 0.950, t) * 1.25 * (1.0 - smoothstep(0.958, 0.982, t));
    su.get('uFlash').value = smoothstep(0.942, 0.958, t) * (1.0 - smoothstep(0.960, 0.976, t));
    su.get('uNebulaVeil').value = t >= 0.958
      ? smoothstep(0.958, 0.976, t)
      : (t < 0.05 ? 1.0 - smoothstep(0.005, 0.05, t) : 0.0);

    this.composer.render();
  }
}
