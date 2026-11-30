// Sound effects, synthesized live with WebAudio: no audio files at all, every
// effect is built from oscillators and filtered noise at run time. The audio
// context is created lazily on the first user gesture (a key press or click),
// so autoplay policies never block it.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  /** Create (or resume) the audio context. Call this from a user gesture. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  /** A short burst of filtered noise. */
  noise({ duration, frequency, type = 'bandpass', gain = 0.5, sweepTo = null, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const src = this.ctx.createBufferSource();
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(frequency, t0);
    if (sweepTo !== null) filter.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), t0 + duration);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  /** A tone that slides from one frequency to another. */
  tone({ frequency, to = null, duration, type = 'sine', gain = 0.4, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t0);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + duration);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  /** Light punch: a snap of noise plus a low thump. */
  punch() {
    this.noise({ duration: 0.07, frequency: 1800, gain: 0.55 });
    this.tone({ frequency: 170, to: 70, duration: 0.09, type: 'sine', gain: 0.5 });
  }

  /** Heavy kick: a deeper thud with a longer tail. */
  kick() {
    this.noise({ duration: 0.12, frequency: 900, gain: 0.7 });
    this.tone({ frequency: 120, to: 45, duration: 0.16, type: 'sine', gain: 0.65 });
  }

  /** Block: a short metallic clink. */
  block() {
    this.tone({ frequency: 1250, to: 900, duration: 0.06, type: 'square', gain: 0.16 });
    this.noise({ duration: 0.05, frequency: 3200, type: 'highpass', gain: 0.2 });
  }

  /** Jump: air rushing upward. */
  jump() {
    this.noise({ duration: 0.16, frequency: 500, sweepTo: 2400, gain: 0.18 });
  }

  /** Special: a rising charge, then a boom. */
  special() {
    this.tone({ frequency: 220, to: 880, duration: 0.28, type: 'sawtooth', gain: 0.14 });
    this.noise({ duration: 0.3, frequency: 300, sweepTo: 90, gain: 0.7, when: 0.26 });
    this.tone({ frequency: 90, to: 32, duration: 0.4, type: 'sine', gain: 0.8, when: 0.26 });
  }

  /** Round-start bell: two clear strikes. */
  bell() {
    this.tone({ frequency: 880, duration: 0.5, type: 'sine', gain: 0.35 });
    this.tone({ frequency: 1318, duration: 0.5, type: 'sine', gain: 0.18 });
  }

  /** KO: a big low boom with a noise crash. */
  ko() {
    this.noise({ duration: 0.5, frequency: 500, sweepTo: 60, gain: 0.8 });
    this.tone({ frequency: 70, to: 28, duration: 0.55, type: 'sine', gain: 0.9 });
  }

  /** Menu click. */
  click() {
    this.tone({ frequency: 660, to: 990, duration: 0.07, type: 'triangle', gain: 0.3 });
  }
}
