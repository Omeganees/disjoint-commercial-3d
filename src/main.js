import * as THREE from 'three';
import { CosmicOceanWorld } from './world/CosmicOceanWorld.js';
import { HeavenlySanctuary } from './world/HeavenlySanctuary.js';
import { ActivityTerrains } from './world/ActivityTerrains.js';
import { DiscordUniverse } from './world/DiscordUniverse.js';
import { LeapingFishes } from './world/LeapingFishes.js';
import { CommercialCamera } from './camera/CommercialCamera.js';
import { CinemaPipeline } from './postprocessing/CinemaPipeline.js';
import { StudioAudioEngine } from './audio/StudioAudioEngine.js';
import { CommercialOverlay } from './ui/CommercialOverlay.js';

const LOOP_DURATION = 30.0; // Exact 16 Bars @ 128.0 BPM = 30.000s seamless commercial loop!

class DisjointCommercialApp {
  constructor() {
    this.container = document.getElementById('canvas-container');
    this.isPlaying = true;
    this.loopTime = 0.0;
    this.totalElapsed = 0.0;
    this.qualityModes = ['ULTRA', 'HIGH', 'PERF'];
    this.qualityIdx = 0;

    this._lastFrameMs = performance.now();
    this._fpsAccum = 0;
    this._fpsFrames = 0;
    this._hudHideTimer = null;
    this._mediaRecorder = null;
    this._recording = false;

    this._initRenderer();
    this._initScene();
    this._initUI();
    this._bindEvents();

    // Pre-synthesize the studio 44.1kHz stereo WAV upbeat soundtrack immediately in background (~200ms)
    // so clicking PLAY starts crisp studio sound instantaneously with ZERO AudioContext suspension!
    this.audio.prepare().then(() => {
      // Attempt autoplay immediately if browser permits; otherwise starts synchronously on first click!
      this.audio.play(this.loopTime).then((ok) => {
        if (ok) this._syncAudioButton();
      });
    }).catch((err) => console.warn('Audio render warning:', err));

    window.__DISJOINT_APP__ = {
      setLoopPhase: (p) => {
        this.loopTime = (((p % 1) + 1) % 1) * LOOP_DURATION;
        this.audio.seek(this.loopTime);
      },
      setPlaying: (v) => {
        this.isPlaying = !!v;
      },
      getAudioStatus: () => ({
        ready: this.audio.ready,
        enabled: this.audio.enabled,
        paused: this.audio.audioEl ? this.audio.audioEl.paused : true,
        currentTime: this.audio.audioEl ? this.audio.audioEl.currentTime : 0,
        volume: this.audio.audioEl ? this.audio.audioEl.volume : 0,
        muted: this.audio.audioEl ? this.audio.audioEl.muted : true,
        hasBlobSrc: Boolean(this.audio.blobUrl),
      }),
    };

    this._animate();
  }

  _initRenderer() {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      this._showError('WebGL2 is required for this 3D commercial experience.');
      throw new Error('WebGL2 unavailable');
    }

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      context: gl,
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(canvas);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#000000');

    this.camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.6,
      3600
    );

    this.world = new CosmicOceanWorld(this.renderer, this.scene);
    this.heaven = new HeavenlySanctuary();
    this.terrains = new ActivityTerrains();
    this.discordUniverse = new DiscordUniverse();
    this.fishes = new LeapingFishes();
    this.camCtrl = new CommercialCamera();
    this.audio = new StudioAudioEngine(LOOP_DURATION);
    this.overlay = new CommercialOverlay(LOOP_DURATION);

    this.scene.add(this.world.group);
    this.scene.add(this.heaven.group);
    this.scene.add(this.terrains.group);
    this.scene.add(this.discordUniverse.group);
    this.scene.add(this.fishes.group);

    this.post = new CinemaPipeline(
      this.renderer,
      this.scene,
      this.camera,
      window.innerWidth,
      window.innerHeight
    );
  }

  _initUI() {
    this.ui = {
      overlay: document.getElementById('launch-overlay'),
      btnLaunch: document.getElementById('btn-launch'),
      btnLaunchSilent: document.getElementById('btn-launch-silent'),
      hud: document.getElementById('hud-controls'),
      phaseLabel: document.getElementById('phase-label'),
      fpsLabel: document.getElementById('fps-label'),
      audioMeterBars: Array.from(document.querySelectorAll('#audio-meter i')),
      scrubber: document.getElementById('timeline-scrubber'),
      timelineFill: document.getElementById('timeline-fill'),
      timeDisplay: document.getElementById('time-display'),
      btnPlay: document.getElementById('btn-play'),
      btnAudio: document.getElementById('btn-audio'),
      btnQuality: document.getElementById('btn-quality'),
      btnRecord: document.getElementById('btn-record'),
      btnFullscreen: document.getElementById('btn-fullscreen'),
    };
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._onResize());

    // Start commercial synchronously with studio WAV upbeat soundtrack!
    this.ui.btnLaunch.addEventListener('click', () => {
      this._dismissOverlay();
      this.loopTime = 0.0;
      this.isPlaying = true;
      this.ui.btnPlay.textContent = '❚❚ PAUSE';

      if (this.audio.ready) {
        this.audio.play(0.0).then((ok) => {
          if (ok) this._syncAudioButton();
        });
      } else {
        this.audio.prepare().then(() => this.audio.play(this.loopTime)).then((ok) => {
          if (ok) this._syncAudioButton();
        });
      }
    });

    this.ui.btnLaunchSilent.addEventListener('click', () => {
      this._dismissOverlay();
      this.loopTime = 0.0;
      this.audio.disable();
      this._syncAudioButton();
    });

    // Auto-show / auto-hide Director HUD on pointer activity
    const showHud = () => {
      if (!this.ui.overlay.classList.contains('dismissed')) return;
      this.ui.hud.classList.remove('hud-hidden');
      clearTimeout(this._hudHideTimer);
      this._hudHideTimer = setTimeout(() => {
        this.ui.hud.classList.add('hud-hidden');
      }, 3600);
    };
    window.addEventListener('mousemove', showHud);
    window.addEventListener('touchstart', showHud);

    this.ui.btnPlay.addEventListener('click', () => this._togglePlay());

    this.ui.btnAudio.addEventListener('click', () => {
      if (this.audio.enabled) {
        this.audio.disable();
        this._syncAudioButton();
      } else {
        const start = () => this.audio.play(this.loopTime).then(() => this._syncAudioButton());
        if (this.audio.ready) start();
        else this.audio.prepare().then(start);
      }
    });

    this.ui.scrubber.addEventListener('input', (e) => {
      const v = parseFloat(e.target.value) / 1000.0;
      this.loopTime = v * LOOP_DURATION;
      this.audio.seek(this.loopTime);
    });

    this.ui.btnQuality.addEventListener('click', () => {
      this.qualityIdx = (this.qualityIdx + 1) % this.qualityModes.length;
      const mode = this.qualityModes[this.qualityIdx];
      this.ui.btnQuality.textContent = `FX: ${mode}`;
      const pr = mode === 'ULTRA' ? Math.min(window.devicePixelRatio || 1, 1.5) : (mode === 'HIGH' ? 1.15 : 0.85);
      this.renderer.setPixelRatio(pr);
      this.post.setQuality(mode);
      this._onResize();
    });

    this.ui.btnRecord.addEventListener('click', () => this._toggleRecord());

    this.ui.btnFullscreen.addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        this._togglePlay();
      } else if (e.key === 'm' || e.key === 'M') {
        this.ui.btnAudio.click();
      } else if (e.key === 'f' || e.key === 'F') {
        this.ui.btnFullscreen.click();
      }
    });
  }

  _dismissOverlay() {
    this.ui.overlay.classList.add('dismissed');
    this.ui.hud.classList.remove('hud-hidden');
    clearTimeout(this._hudHideTimer);
    this._hudHideTimer = setTimeout(() => {
      this.ui.hud.classList.add('hud-hidden');
    }, 3600);
  }

  _togglePlay() {
    this.isPlaying = !this.isPlaying;
    this.ui.btnPlay.textContent = this.isPlaying ? '❚❚ PAUSE' : '▶ PLAY';
    if (!this.isPlaying) this.audio.pause();
    else if (this.audio.enabled) this.audio.play(this.loopTime);
  }

  _syncAudioButton() {
    this.ui.btnAudio.textContent = this.audio.enabled ? '♪ SOUND: ON' : '♪ SOUND: OFF';
    this.ui.btnAudio.classList.toggle('active', this.audio.enabled);
  }

  _toggleRecord() {
    if (this._recording && this._mediaRecorder) {
      this._mediaRecorder.stop();
      return;
    }
    const canvas = this.renderer.domElement;
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
      this._showError('Browser MediaRecorder capture is unavailable.');
      return;
    }
    const stream = canvas.captureStream(60);
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    const chunks = [];
    this._mediaRecorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000 });
    this._mediaRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
    this._mediaRecorder.onstop = () => {
      this._recording = false;
      this.ui.btnRecord.textContent = '● REC';
      this.ui.btnRecord.classList.remove('recording');
      const blob = new Blob(chunks, { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'disjoint-discord-commercial-30s.webm';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    };
    this.loopTime = 0.0;
    this.isPlaying = true;
    this.ui.btnPlay.textContent = '❚❚ PAUSE';
    this._recording = true;
    this.ui.btnRecord.textContent = '■ STOP';
    this.ui.btnRecord.classList.add('recording');
    this._mediaRecorder.start();
    setTimeout(() => {
      if (this._recording && this._mediaRecorder?.state === 'recording') this._mediaRecorder.stop();
    }, LOOP_DURATION * 1000);
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.post.resize(w, h);
  }

  _showError(msg) {
    const el = document.getElementById('error-banner');
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const nowMs = performance.now();
    const dt = Math.min(0.05, Math.max(0.0001, (nowMs - this._lastFrameMs) / 1000));
    this._lastFrameMs = nowMs;

    if (this.isPlaying) {
      this.loopTime = (this.loopTime + dt) % LOOP_DURATION;
    }
    this.totalElapsed += dt;

    const loopPhase = this.loopTime / LOOP_DURATION;

    // 1. Update Studio WAV Audio Engine & Read Tightly-Locked Energy Curve
    const audio = this.audio.update(loopPhase, this.isPlaying);

    // 2. Update Butter-Smooth C-Infinity Cinema Dolly Camera
    const camState = this.camCtrl.update(this.camera, loopPhase, dt);

    // 3. Update Mirror Ocean World, Stained-Glass Heaven Sanctuary, Leaping 3D Fishes, Activity Terrains, Discord Universe, & GSAP Overlay
    this.world.update(loopPhase, this.totalElapsed, audio);
    this.heaven.update(loopPhase, this.totalElapsed, audio);
    this.fishes.update(loopPhase, this.totalElapsed);
    this.terrains.update(loopPhase, this.totalElapsed, audio);
    this.discordUniverse.update(loopPhase, this.totalElapsed, audio);
    this.overlay.update(loopPhase);

    // 4. Render Studio Post-Processing Pipeline (Bloom, God-Rays, Anamorphic, CAS Sharpening, ACES, SMAA)
    this.post.render(loopPhase, this.totalElapsed, audio);

    // 5. Update Director HUD
    this._updateHUD(loopPhase, dt, camState, audio);
  }

  _updateHUD(loopPhase, dt, camState, audio) {
    this.ui.phaseLabel.textContent = camState.actLabel;
    this.ui.scrubber.value = Math.round(loopPhase * 1000);
    this.ui.timelineFill.style.width = `${(loopPhase * 100).toFixed(2)}%`;
    this.ui.timeDisplay.textContent = `${this.loopTime.toFixed(2).padStart(5, '0')}s / ${LOOP_DURATION.toFixed(2)}s`;

    const bars = [audio.bass, (audio.bass + audio.mid) * 0.5, audio.mid, (audio.mid + audio.high) * 0.5, audio.high];
    for (let i = 0; i < this.ui.audioMeterBars.length; i++) {
      this.ui.audioMeterBars[i].style.height = `${Math.max(3, Math.round(bars[i] * 14))}px`;
    }

    this._fpsAccum += dt;
    this._fpsFrames++;
    if (this._fpsAccum >= 0.5) {
      this.ui.fpsLabel.textContent = `${Math.round(this._fpsFrames / this._fpsAccum)} FPS`;
      this._fpsAccum = 0;
      this._fpsFrames = 0;
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new DisjointCommercialApp();
});
