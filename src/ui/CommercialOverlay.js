import gsap from 'gsap';

// HyperFrames-Style Deterministic GSAP Commercial Motion Timeline for DISJOINT!
// Seeking to ANY timestamp `t` (0..30s) deterministically evaluates the exact kinetic ease state
// of every glassmorphic commercial beat with buttery Power4 / Expo cinema choreography!

export class CommercialOverlay {
  constructor(loopDuration = 30.0) {
    this.loopDuration = loopDuration;
    this.tl = gsap.timeline({ paused: true });

    const beats = [
      { id: '#beat-1', inTime: 0.75,  outTime: 5.55 },
      { id: '#beat-2', inTime: 6.30,  outTime: 11.40 },
      { id: '#beat-3', inTime: 12.15, outTime: 16.95 },
      { id: '#beat-4', inTime: 17.70, outTime: 22.05 },
      { id: '#beat-5', inTime: 22.80, outTime: 25.95 },
    ];

    for (const b of beats) {
      const el = document.querySelector(b.id);
      if (!el) continue;

      // Remove CSS transitions so GSAP has 100% deterministic frame-exact control with GPU force3D!
      el.style.transition = 'none';
      gsap.set(el, { opacity: 0, y: 24, scale: 0.97, force3D: true, pointerEvents: 'none' });

      this.tl.to(
        el,
        {
          opacity: 1,
          y: 0,
          scale: 1,
          force3D: true,
          duration: 0.60,
          ease: 'power3.out',
          onStart: () => { el.classList.add('active'); },
        },
        b.inTime
      );

      this.tl.to(
        el,
        {
          opacity: 0,
          y: -14,
          scale: 0.985,
          force3D: true,
          duration: 0.50,
          ease: 'power2.in',
          onComplete: () => { el.classList.remove('active'); },
        },
        b.outTime
      );
    }

    // Pad timeline cleanly to full 30.0s loop duration
    this.tl.set({}, {}, this.loopDuration);
  }

  update(loopPhase) {
    const timeSec = loopPhase * this.loopDuration;
    this.tl.time(timeSec);
  }
}
