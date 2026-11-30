// Ember Clash — every sound is synthesized with WebAudio: no audio files, no
// network. Short oscillator/noise recipes give each hit its own voice, and a
// quiet two-note drone hums under the title screen. All volumes stay low so
// the game never shouts.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noiseBuf = null;
    this.drone = null;
  }

  // Browsers only let audio start after a user gesture; call from any key or
  // pointer handler. Safe to call repeatedly — it builds the graph once.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    // One second of white noise, reused by every percussive sound.
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    let seed = 0x1234567;
    for (let i = 0; i < len; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = (seed / 4294967296) * 2 - 1;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  // A short pitched blip: frequency slides from `from` to `to`.
  tone({ from = 440, to = null, dur = 0.1, type = 'sine', vol = 0.2, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // Filtered noise burst: the body of every thud, whoosh and slam.
  noise({ dur = 0.12, vol = 0.25, freq = 1200, q = 1, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  punch() {
    this.noise({ dur: 0.09, vol: 0.3, freq: 900, q: 0.8 });
    this.tone({ from: 180, to: 70, dur: 0.08, type: 'triangle', vol: 0.25 });
  }

  kick() {
    this.noise({ dur: 0.14, vol: 0.35, freq: 500, q: 0.7 });
    this.tone({ from: 140, to: 45, dur: 0.13, type: 'triangle', vol: 0.3 });
  }

  block() {
    this.tone({ from: 900, to: 700, dur: 0.05, type: 'square', vol: 0.08 });
    this.noise({ dur: 0.05, vol: 0.12, freq: 2400, q: 2 });
  }

  whiff() {
    this.noise({ dur: 0.08, vol: 0.08, freq: 1800, q: 1.5 });
  }

  // Zephyr's GALE RUSH: a rising wind sweep.
  galeRush() {
    this.noise({ dur: 0.35, vol: 0.22, freq: 600, q: 1 });
    this.noise({ dur: 0.3, vol: 0.18, freq: 2200, q: 1.2, when: 0.08 });
    this.tone({ from: 300, to: 1200, dur: 0.3, type: 'sine', vol: 0.1, when: 0.05 });
  }

  // Ember's QUAKE SLAM: a deep boom with a low rumble after it.
  quakeSlam() {
    this.tone({ from: 90, to: 30, dur: 0.4, type: 'sine', vol: 0.45 });
    this.noise({ dur: 0.3, vol: 0.3, freq: 220, q: 0.6 });
    this.noise({ dur: 0.5, vol: 0.12, freq: 120, q: 0.8, when: 0.1 });
  }

  jump() {
    this.tone({ from: 280, to: 520, dur: 0.09, type: 'sine', vol: 0.08 });
  }

  land() {
    this.noise({ dur: 0.06, vol: 0.12, freq: 300, q: 1 });
  }

  bell() {
    this.tone({ from: 880, dur: 0.5, type: 'sine', vol: 0.18 });
    this.tone({ from: 1318, dur: 0.4, type: 'sine', vol: 0.1, when: 0.02 });
  }

  ko() {
    this.tone({ from: 220, to: 40, dur: 0.5, type: 'sawtooth', vol: 0.2 });
    this.noise({ dur: 0.4, vol: 0.3, freq: 300, q: 0.6 });
  }

  click() {
    this.tone({ from: 700, to: 900, dur: 0.05, type: 'sine', vol: 0.1 });
  }

  // A soft two-note drone under the title screen; started once, stopped on
  // match start.
  startDrone() {
    if (!this.ctx || this.muted || this.drone) return;
    const g = this.ctx.createGain();
    g.gain.value = 0.035;
    g.connect(this.master);
    const o1 = this.ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = 110;
    const o2 = this.ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = 164.8;
    o1.connect(g);
    o2.connect(g);
    o1.start();
    o2.start();
    this.drone = { g, o1, o2 };
  }

  stopDrone() {
    if (!this.drone) return;
    try {
      this.drone.g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.4);
      const d = this.drone;
      setTimeout(() => {
        try {
          d.o1.stop();
          d.o2.stop();
        } catch (e) {
          /* already stopped */
        }
      }, 500);
    } catch (e) {
      /* audio gone */
    }
    this.drone = null;
  }
}
