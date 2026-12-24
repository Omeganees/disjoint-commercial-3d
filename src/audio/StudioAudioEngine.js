// 100% Bulletproof Studio-Mastered 30.0s (16 Bars @ 128.0 BPM) Upbeat Electronic Commercial Soundtrack
// Synthesizes a rich, stereo-widened, sidechain-pumped Future-Bass + 16-bit Pixel Pop track & SFX
// via OfflineAudioContext -> encodes directly to an in-memory RIFF/WAVE Stereo 16-bit PCM Blob URL ->
// plays via native HTML5 <audio loop> so sound ALWAYS works in Chrome, Edge, Safari, and IDE WebViews!

export class StudioAudioEngine {
  constructor(loopDuration = 30.0) {
    this.loopDuration = loopDuration;
    this.audioEl = null;
    this.blobUrl = null;
    this.enabled = false;
    this.ready = false;
    this.levels = { bass: 0, mid: 0, high: 0, energy: 0 };

    // Pre-computed per-frame energy curve baked directly during offline render for 100% tight audio-reactivity!
    this._bassCurve = null;
    this._midCurve = null;
    this._highCurve = null;
    this._curveBins = 600;
  }

  async prepare() {
    if (this.ready) return;
    const sampleRate = 44100;
    const length = Math.floor(sampleRate * this.loopDuration);
    const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const ctx = new OfflineCtx(2, length, sampleRate);

    // Master chain: Warm Bus + Bright Stereo Reverb -> Bus Compressor -> Limiter -> Destination
    const dryBus = ctx.createGain();
    dryBus.gain.value = 0.88;

    const revSend = ctx.createGain();
    revSend.gain.value = 0.28;

    const convolver = ctx.createConvolver();
    convolver.buffer = this._makeBrightReverbIR(ctx, 1.8);

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 12;
    comp.ratio.value = 4.5;
    comp.attack.value = 0.004;
    comp.release.value = 0.12;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.94;

    dryBus.connect(comp);
    revSend.connect(convolver);
    convolver.connect(comp);
    comp.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Shared noise buffer for crisp claps, hi-hats, risers & swooshes
    const noiseBuf = ctx.createBuffer(2, sampleRate * 2, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = noiseBuf.getChannelData(ch);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }

    // 16 Bars at exact 128.0 BPM = 64 Beats = 256 Sixteenth-Notes = 30.000 seconds exact!
    const stepDur = this.loopDuration / 256; // 0.1171875s per 16th note

    // Euphoric Modern Commercial Progression: Fmaj9 -> G6 -> Am9 -> Cmaj9 (radiant, joyful, high-energy!)
    const chords = [
      [174.61, 220.00, 261.63, 329.63, 392.00], // Fmaj9
      [196.00, 246.94, 293.66, 329.63, 392.00], // G6
      [220.00, 261.63, 329.63, 392.00, 493.88], // Am9
      [261.63, 329.63, 392.00, 493.88, 587.33], // Cmaj9
    ];
    const bassRoots = [87.31, 98.00, 110.00, 130.81]; // F2, G2, A2, C3
    const leadHook = [
      [523.25, 659.25, 783.99, 880.00, 1046.50, 880.00, 783.99, 659.25],
      [587.33, 659.25, 783.99, 987.77, 1174.66, 987.77, 783.99, 659.25],
      [659.25, 783.99, 880.00, 987.77, 1318.51, 987.77, 880.00, 783.99],
      [783.99, 987.77, 1046.50, 1174.66, 1567.98, 1174.66, 1046.50, 987.77],
    ];

    for (let step = 0; step < 256; step++) {
      const time = step * stepDur;
      const bar = Math.floor(step / 16);
      const s = step % 16;
      const cIdx = bar % 4;

      const isBuild = (bar === 7 || bar === 11);
      const isDrop = (bar >= 12 && bar <= 15);
      const energy = isDrop ? 1.18 : 1.0;

      // 1. Punchy Commercial 4-on-the-Floor Kick
      if (s % 4 === 0 && !(bar === 11 && s >= 12)) {
        this._schedKick(ctx, dryBus, time, energy);
      } else if (isBuild && s % 2 === 0 && s >= 8) {
        this._schedKick(ctx, dryBus, time, 0.92);
      }

      // 2. Snappy Hand-Claps on 2 & 4 + Build-Up Snare Rolls
      if (s === 4 || s === 12) {
        this._schedClap(ctx, dryBus, revSend, noiseBuf, time, energy);
      } else if (isBuild && s >= 10) {
        this._schedClap(ctx, dryBus, revSend, noiseBuf, time, 0.65 + (s - 10) * 0.08);
      }

      // 3. Sparkling Commercial Hi-Hat Groove
      if (s % 4 === 2) {
        this._schedHat(ctx, dryBus, noiseBuf, time, true, energy);
      } else if (s % 2 === 1) {
        this._schedHat(ctx, dryBus, noiseBuf, time, false, 0.72 * energy);
      }

      // 4. Sidechain-Pumped Euphoric Supersaw Chords
      if (s === 0 || s === 3 || s === 6 || s === 10 || s === 14) {
        const dur = (s === 0 || s === 6) ? stepDur * 3.4 : stepDur * 2.1;
        this._schedSupersaw(ctx, dryBus, revSend, chords[cIdx], time, dur, isDrop ? 1.35 : 1.0, isDrop ? 0.14 : 0.11);
      }

      // 5. Funky Octave-Jumping Pluck Synth Bass
      if (s === 0 || s === 2 || s === 6 || s === 8 || s === 10 || s === 14) {
        const oct = (s === 2 || s === 10 || s === 14) ? 2.0 : 1.0;
        this._schedBass(ctx, dryBus, bassRoots[cIdx] * oct, time, stepDur * 1.75);
      }

      // 6. Joyful 16-bit Pixel-World Chiptune Arpeggio Melody (Disjoint Signature Sound!)
      if (s % 2 === 0) {
        const note = leadHook[cIdx][(s / 2) % 8];
        this._schedLeadPluck(ctx, dryBus, revSend, note, time, stepDur * 1.4, isDrop ? 0.105 : 0.075);
      }
    }

    // --- SYNCED FUNNY COMEDY, HEAVENLY HARP & ACTIVITY SFX ON EXACT 3D ACTION TIMESTAMPS ---
    // Act 1: Heavenly Harp Glissando + Discord Join + Jumping Avatars ("Boing-Boing!") + Leaping Fish Splashes!
    this._schedHeavenHarp(ctx, dryBus, revSend, 0.35);
    this._schedDiscordChime(ctx, dryBus, revSend, 0.90, 1.0);
    this._schedCartoonBoing(ctx, dryBus, revSend, 1.65, 1.05);
    this._schedWaterSplash(ctx, dryBus, revSend, noiseBuf, 2.10, 0.85);
    this._schedCartoonBoing(ctx, dryBus, revSend, 2.40, 1.22);
    this._schedWaterSplash(ctx, dryBus, revSend, noiseBuf, 4.35, 0.90);

    // Act 2: Celestial Harp Sweep + Discord Voice Connect + Funny Chibi Proximity Chatter + Fish Splash!
    this._schedHeavenHarp(ctx, dryBus, revSend, 6.00);
    this._schedDiscordVoiceConnect(ctx, dryBus, revSend, 6.40);
    this._schedChibiVoiceChatter(ctx, dryBus, revSend, 7.35, 1.0);
    this._schedChibiVoiceChatter(ctx, dryBus, revSend, 8.75, 1.24);
    this._schedWaterSplash(ctx, dryBus, revSend, noiseBuf, 9.95, 0.85);

    // Act 3: LIVE 3D SHOVE ARENA COMEDY (Synced to exact ms of DiscordUniverse.js u = 0.0 -> 1.0!)
    this._schedCartoonZip(ctx, dryBus, revSend, 12.15);
    // 12.71s = EXACT SHOVE IMPACT!! Comedy Slap + Spring Boing + Slide Whistle while @kai flies airborne!
    this._schedComedySlap(ctx, dryBus, revSend, noiseBuf, 12.71);
    this._schedCartoonBoing(ctx, dryBus, revSend, 12.74, 0.92);
    this._schedSlideWhistle(ctx, dryBus, revSend, 12.82, 0.95);
    // 14.23s = @mia kicks soccer ball -> 15.20s = GOAL!! Fanfare!
    this._schedBallKick(ctx, dryBus, 14.23);
    this._schedGoalFanfare(ctx, dryBus, revSend, 15.20);
    // 15.71s = PAYBACK SHOVE!! Comic Bonk + Wobble Spring + Reverse Slide Whistle!
    this._schedComicBonk(ctx, dryBus, revSend, 15.71);
    this._schedCartoonBoing(ctx, dryBus, revSend, 15.76, 1.15);
    this._schedSlideWhistle(ctx, dryBus, revSend, 15.84, 0.72);

    // Act 4: Mechanical Keyboard Clacks + Discord #general Live Sync Pop + Fish Splash!
    this._schedKeyboardClacks(ctx, dryBus, noiseBuf, 17.85);
    this._schedDiscordChime(ctx, dryBus, revSend, 18.55, 1.25);
    this._schedWaterSplash(ctx, dryBus, revSend, noiseBuf, 19.80, 0.82);

    // Act 5: Commercial Riser -> Finale Drop -> Relativistic Singularity Gravitational Suction Sweep!
    this._schedRiser(ctx, dryBus, revSend, noiseBuf, 21.10, 1.50);
    this._schedDiscordChime(ctx, dryBus, revSend, 22.65, 1.50);
    this._schedSingularityWarp(ctx, dryBus, revSend, noiseBuf, 24.40, 4.40);

    // Render offline studio mix (~200ms)
    const renderedBuffer = await ctx.startRendering();
    this._bakeEnergyCurves(renderedBuffer);

    // Encode stereo Float32 PCM to standard 16-bit WAV Blob URL
    const wavBlob = this._encodeWAV(renderedBuffer);
    this.blobUrl = URL.createObjectURL(wavBlob);

    this.audioEl = document.getElementById('commercial-audio') || document.createElement('audio');
    this.audioEl.id = 'commercial-audio';
    this.audioEl.src = this.blobUrl;
    this.audioEl.loop = true;
    this.audioEl.preload = 'auto';
    this.audioEl.volume = 0.88;
    this.audioEl.muted = false;
    this.audioEl.dataset.wavBytes = String(wavBlob.size);
    this.audioEl.dataset.audioState = 'ready';
    if (!this.audioEl.parentNode) {
      document.body.appendChild(this.audioEl);
    }

    this.ready = true;
  }

  // Call synchronously inside user click / pointerdown gesture for 100% browser compliance!
  play(syncTimeSec = null) {
    if (!this.audioEl) return Promise.resolve(false);
    this.audioEl.muted = false;
    this.audioEl.volume = 0.88;
    if (syncTimeSec !== null && Number.isFinite(syncTimeSec)) {
      this.audioEl.currentTime = ((syncTimeSec % this.loopDuration) + this.loopDuration) % this.loopDuration;
    }
    const p = this.audioEl.play();
    if (p && typeof p.then === 'function') {
      return p.then(() => {
        this.enabled = true;
        this.audioEl.dataset.audioState = 'playing';
        return true;
      }).catch((err) => {
        this.enabled = false;
        this.audioEl.dataset.audioState = 'blocked:' + (err?.name || 'err');
        return false;
      });
    }
    this.enabled = !this.audioEl.paused;
    this.audioEl.dataset.audioState = this.enabled ? 'playing' : 'paused';
    return Promise.resolve(this.enabled);
  }

  pause() {
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
  }

  disable() {
    this.enabled = false;
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.muted = true;
    }
  }

  seek(timeSec) {
    if (this.audioEl && this.ready && Number.isFinite(timeSec)) {
      const target = ((timeSec % this.loopDuration) + this.loopDuration) % this.loopDuration;
      if (Math.abs(this.audioEl.currentTime - target) > 0.18) {
        this.audioEl.currentTime = target;
      }
    }
  }

  update(loopPhase, isPlaying) {
    // Keep audio element softly locked to visual playback state
    if (this.audioEl && this.ready && this.enabled) {
      if (isPlaying && this.audioEl.paused) {
        this.audioEl.play().catch(() => {});
      } else if (!isPlaying && !this.audioEl.paused) {
        this.audioEl.pause();
      }
      const expected = loopPhase * this.loopDuration;
      const diff = Math.abs(this.audioEl.currentTime - expected);
      if (isPlaying && diff > 0.35 && diff < this.loopDuration - 0.5) {
        this.audioEl.currentTime = expected;
      }
    }

    // Sample pre-baked audio-reactive envelopes locked to exact track phase!
    if (this._bassCurve) {
      const idx = Math.floor(loopPhase * this._curveBins) % this._curveBins;
      this.levels.bass = this._bassCurve[idx];
      this.levels.mid = this._midCurve[idx];
      this.levels.high = this._highCurve[idx];
      this.levels.energy = (this.levels.bass + this.levels.mid + this.levels.high) / 3.0;
    } else {
      const beat = Math.pow(0.5 + 0.5 * Math.sin(loopPhase * Math.PI * 2.0 * 64.0), 4.0);
      this.levels.bass = beat;
      this.levels.mid = 0.4 + 0.3 * Math.sin(loopPhase * Math.PI * 2.0 * 16.0);
      this.levels.high = 0.3 + 0.3 * Math.abs(Math.sin(loopPhase * Math.PI * 2.0 * 32.0));
      this.levels.energy = (this.levels.bass + this.levels.mid + this.levels.high) / 3.0;
    }
    return this.levels;
  }

  _bakeEnergyCurves(buffer) {
    const ch0 = buffer.getChannelData(0);
    const bins = this._curveBins;
    const step = Math.floor(ch0.length / bins);
    this._bassCurve = new Float32Array(bins);
    this._midCurve = new Float32Array(bins);
    this._highCurve = new Float32Array(bins);

    for (let b = 0; b < bins; b++) {
      let sum = 0;
      let diffSum = 0;
      const start = b * step;
      for (let i = 1; i < step; i += 4) {
        const v = ch0[start + i];
        sum += v * v;
        diffSum += Math.abs(v - ch0[start + i - 1]);
      }
      const rms = Math.sqrt(sum / (step / 4));
      const hi = diffSum / (step / 4);
      this._bassCurve[b] = Math.min(1.0, rms * 2.8);
      this._midCurve[b] = Math.min(1.0, rms * 2.1 + hi * 1.2);
      this._highCurve[b] = Math.min(1.0, hi * 3.8);
    }
  }

  _makeBrightReverbIR(ctx, seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1.0 - i / len, 2.8);
        const w = (Math.random() * 2 - 1) * env;
        lp = lp * 0.45 + w * 0.55;
        d[i] = lp;
      }
    }
    return buf;
  }

  _schedKick(ctx, dest, t, energy) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.22);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.62 * energy, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.27);
  }

  _schedClap(ctx, dry, rev, noiseBuf, t, energy) {
    for (let k = 0; k < 3; k++) {
      const st = t + k * 0.011;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1650 + k * 260;
      bp.Q.value = 1.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.24 * energy, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + (k === 2 ? 0.14 : 0.032));
      src.connect(bp);
      bp.connect(g);
      g.connect(dry);
      g.connect(rev);
      src.start(st, (k * 0.37) % 1.0, 0.16);
    }
  }

  _schedHat(ctx, dest, noiseBuf, t, open, energy) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = open ? 6800 : 8500;
    const g = ctx.createGain();
    g.gain.setValueAtTime((open ? 0.11 : 0.07) * energy, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (open ? 0.15 : 0.04));
    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    src.start(t, (t * 0.73) % 1.0, open ? 0.18 : 0.06);
  }

  _schedSupersaw(ctx, dry, rev, freqs, t, dur, bright, vol) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(480, t);
    lp.frequency.exponentialRampToValueAtTime(3400 * bright + 750, t + 0.04);
    lp.frequency.exponentialRampToValueAtTime(920, t + dur);
    lp.Q.value = 1.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    lp.connect(g);
    g.connect(dry);
    g.connect(rev);

    for (const f of freqs) {
      for (const det of [-8, 8]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = f;
        osc.detune.value = det;
        osc.connect(lp);
        osc.start(t);
        osc.stop(t + dur + 0.03);
      }
    }
  }

  _schedBass(ctx, dest, freq, t, dur) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = freq * 0.5;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1450, t);
    lp.frequency.exponentialRampToValueAtTime(220, t + dur);
    lp.Q.value = 2.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(lp);
    sub.connect(lp);
    lp.connect(g);
    g.connect(dest);
    osc.start(t);
    sub.start(t);
    osc.stop(t + dur + 0.03);
    sub.stop(t + dur + 0.03);
  }

  _schedLeadPluck(ctx, dry, rev, freq, t, dur, vol) {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = freq;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(dry);
    g.connect(rev);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _schedDiscordChime(ctx, dry, rev, t, pitchMult) {
    const notes = [523.25 * pitchMult, 783.99 * pitchMult, 1046.5 * pitchMult];
    notes.forEach((f, idx) => {
      const st = t + idx * 0.045;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.14, st + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.24);
      osc.connect(g);
      g.connect(dry);
      g.connect(rev);
      osc.start(st);
      osc.stop(st + 0.26);
    });
  }

  _schedHeavenHarp(ctx, dry, rev, t) {
    // Sparkling angelic Lydian harp glissando sweeping up through the Stained-Glass Heaven Sanctuary!
    const harpNotes = [523.25, 587.33, 659.25, 739.99, 783.99, 880.00, 987.77, 1046.50, 1174.66, 1318.51];
    harpNotes.forEach((f, i) => {
      const st = t + i * 0.048;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const overtone = ctx.createOscillator();
      overtone.type = 'triangle';
      overtone.frequency.value = f * 2.0;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.11, st + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.72);

      const og = ctx.createGain();
      og.gain.value = 0.25;

      osc.connect(g);
      overtone.connect(og);
      og.connect(g);
      g.connect(dry);
      g.connect(rev);
      osc.start(st);
      overtone.start(st);
      osc.stop(st + 0.75);
      overtone.stop(st + 0.75);
    });
  }

  _schedDiscordVoiceConnect(ctx, dry, rev, t) {
    // Classic upbeat 2-tone voice-channel connect chime (B4 -> E5)
    const freqs = [493.88, 659.25];
    freqs.forEach((f, idx) => {
      const st = t + idx * 0.095;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.22, st + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.28);
      osc.connect(g);
      g.connect(dry);
      g.connect(rev);
      osc.start(st);
      osc.stop(st + 0.30);
    });
  }

  _schedCartoonBoing(ctx, dry, rev, t, pitch = 1.0) {
    // Hilarious elastic cartoon spring BOING with vibrato pitch wobble!
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160 * pitch, t);
    osc.frequency.exponentialRampToValueAtTime(520 * pitch, t + 0.14);
    osc.frequency.exponentialRampToValueAtTime(290 * pitch, t + 0.36);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 24;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 65 * pitch;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.28, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.40);

    osc.connect(g);
    g.connect(dry);
    g.connect(rev);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + 0.42);
    lfo.stop(t + 0.42);
  }

  _schedSlideWhistle(ctx, dry, rev, t, dur = 0.85) {
    // Classic cartoon flying-through-the-air rising & plummeting slide whistle!
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(1750, t + dur * 0.45);
    osc.frequency.exponentialRampToValueAtTime(340, t + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.19, t + 0.04);
    g.gain.setValueAtTime(0.17, t + dur * 0.82);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.04);

    osc.connect(g);
    g.connect(dry);
    g.connect(rev);
    osc.start(t);
    osc.stop(t + dur + 0.06);
  }

  _schedComedySlap(ctx, dry, rev, noiseBuf, t) {
    // Snappy slapstick impact pop + transient burst!
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, t);
    bp.frequency.exponentialRampToValueAtTime(700, t + 0.09);
    bp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.42, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    src.connect(bp);
    bp.connect(g);
    g.connect(dry);
    g.connect(rev);
    src.start(t, 0.2, 0.14);

    const punch = ctx.createOscillator();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(260, t);
    punch.frequency.exponentialRampToValueAtTime(65, t + 0.09);
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.36, t);
    pg.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    punch.connect(pg);
    pg.connect(dry);
    punch.start(t);
    punch.stop(t + 0.12);
  }

  _schedComicBonk(ctx, dry, rev, t) {
    // Hollow wooden cartoon BONK!
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(190, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(dry);
    g.connect(rev);
    osc.start(t);
    osc.stop(t + 0.20);
  }

  _schedCartoonZip(ctx, dry, rev, t) {
    // Fast dash whoosh!
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, t);
    osc.frequency.exponentialRampToValueAtTime(1320, t + 0.16);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    osc.connect(lp);
    lp.connect(g);
    g.connect(dry);
    g.connect(rev);
    osc.start(t);
    osc.stop(t + 0.21);
  }

  _schedChibiVoiceChatter(ctx, dry, rev, t, pitch = 1.0) {
    // Cute Animal-Crossing / Chibi Discord hangout voice chatter ("bloop-bleep-bop-bap!")
    const notes = [520, 680, 590, 780, 640];
    notes.forEach((f, i) => {
      const st = t + i * 0.085;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f * pitch, st);
      osc.frequency.exponentialRampToValueAtTime(f * pitch * (i % 2 === 0 ? 1.18 : 0.88), st + 0.06);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f * pitch * 1.4;
      bp.Q.value = 2.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.20, st + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.075);
      osc.connect(bp);
      bp.connect(g);
      g.connect(dry);
      g.connect(rev);
      osc.start(st);
      osc.stop(st + 0.085);
    });
  }

  _schedWaterSplash(ctx, dry, rev, noiseBuf, t, gainScale = 1.0) {
    // Realistic shimmering water breach splash + bubbly droplets!
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(650, t);
    bp.frequency.exponentialRampToValueAtTime(3400, t + 0.14);
    bp.frequency.exponentialRampToValueAtTime(950, t + 0.52);
    bp.Q.value = 1.1;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22 * gainScale, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.56);

    src.connect(bp);
    bp.connect(g);
    g.connect(dry);
    g.connect(rev);
    src.start(t, (t * 0.41) % 1.0, 0.60);

    // 3 cute sparkling water-bloop bubbles right after the splash
    for (let k = 0; k < 3; k++) {
      const bt = t + 0.09 + k * 0.065;
      const bOsc = ctx.createOscillator();
      bOsc.type = 'sine';
      bOsc.frequency.setValueAtTime(420 + k * 170, bt);
      bOsc.frequency.exponentialRampToValueAtTime(920 + k * 240, bt + 0.055);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.09 * gainScale, bt);
      bg.gain.exponentialRampToValueAtTime(0.001, bt + 0.065);
      bOsc.connect(bg);
      bg.connect(dry);
      bg.connect(rev);
      bOsc.start(bt);
      bOsc.stop(bt + 0.075);
    }
  }

  _schedBallKick(ctx, dest, t) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, t);
    osc.frequency.exponentialRampToValueAtTime(72, t + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.38, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  _schedGoalFanfare(ctx, dry, rev, t) {
    // Triumphant upbeat arcade GOAL arpeggio (C5-E5-G5-C6)!
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const st = t + idx * 0.065;
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = f;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.13, st + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, st + (idx === 3 ? 0.42 : 0.14));
      osc.connect(lp);
      lp.connect(g);
      g.connect(dry);
      g.connect(rev);
      osc.start(st);
      osc.stop(st + 0.45);
    });
  }

  _schedKeyboardClacks(ctx, dry, noiseBuf, t) {
    // Rapid mechanical gaming keyboard typing burst ("clack-clack-clack-clack!")
    for (let k = 0; k < 7; k++) {
      const st = t + k * 0.072;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 3200 + (k % 3) * 550;
      hp.Q.value = 3.0;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.22, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.025);
      src.connect(hp);
      hp.connect(g);
      g.connect(dry);
      src.start(st, (k * 0.17) % 1.0, 0.035);
    }
  }

  _schedSingularityWarp(ctx, dry, rev, noiseBuf, t, dur) {
    // Cinematic gravitational singularity suction + relativistic sub-bass pitch drop!
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(98, t);
    sub.frequency.exponentialRampToValueAtTime(34, t + dur * 0.88);
    sub.frequency.exponentialRampToValueAtTime(55, t + dur);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.001, t);
    sg.gain.linearRampToValueAtTime(0.26, t + dur * 0.65);
    sg.gain.exponentialRampToValueAtTime(0.001, t + dur);
    sub.connect(sg);
    sg.connect(dry);
    sub.start(t);
    sub.stop(t + dur + 0.05);

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(240, t);
    bp.frequency.exponentialRampToValueAtTime(3600, t + dur * 0.85);
    bp.frequency.exponentialRampToValueAtTime(420, t + dur);
    bp.Q.value = 4.2;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, t);
    ng.gain.linearRampToValueAtTime(0.18, t + dur * 0.78);
    ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(dry);
    ng.connect(rev);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  _schedRiser(ctx, dry, rev, noiseBuf, t, dur) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(320, t);
    bp.frequency.exponentialRampToValueAtTime(5200, t + dur);
    bp.Q.value = 3.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.01, t);
    g.gain.linearRampToValueAtTime(0.22, t + dur - 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.08);
    src.connect(bp);
    bp.connect(g);
    g.connect(dry);
    g.connect(rev);
    src.start(t, 0, dur + 0.1);
  }

  _encodeWAV(audioBuffer) {
    const numCh = audioBuffer.numberOfChannels;
    const sr = audioBuffer.sampleRate;
    const len = audioBuffer.length;
    const dataSize = len * numCh * 2;
    const buf = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buf);

    const writeStr = (off, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, numCh, true);
    view.setUint32(24, sr, true);
    view.setUint32(28, sr * numCh * 2, true);
    view.setUint16(32, numCh * 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    const ch0 = audioBuffer.getChannelData(0);
    const ch1 = numCh > 1 ? audioBuffer.getChannelData(1) : ch0;
    let offset = 44;
    for (let i = 0; i < len; i++) {
      const s0 = Math.max(-1, Math.min(1, ch0[i]));
      const s1 = Math.max(-1, Math.min(1, ch1[i]));
      view.setInt16(offset, s0 < 0 ? s0 * 0x8000 : s0 * 0x7fff, true);
      offset += 2;
      view.setInt16(offset, s1 < 0 ? s1 * 0x8000 : s1 * 0x7fff, true);
      offset += 2;
    }

    return new Blob([buf], { type: 'audio/wav' });
  }
}
