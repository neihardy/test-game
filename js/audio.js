'use strict';

/* Small Web Audio synth. No audio files are needed. */
const Sound = {
  ac: null,
  master: null,
  enabled: true,

  init() {
    if (this.ac) {
      if (this.ac.state === 'suspended') this.ac.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ac = new AC();
      this.master = this.ac.createGain();
      this.master.gain.value = this.enabled ? 0.55 : 0;
      this.master.connect(this.ac.destination);
    } catch (err) {
      this.ac = null;
      this.master = null;
    }
  },

  setEnabled(on) {
    this.enabled = !!on;
    if (this.master && this.ac) {
      this.master.gain.setTargetAtTime(on ? 0.55 : 0, this.ac.currentTime, 0.02);
    }
  },

  tone(freq, dur, opts = {}) {
    if (!this.ac || !this.enabled) return;
    const { type = 'sine', vol = 0.12, slide = 0, delay = 0, attack = 0.005 } = opts;
    try {
      const t0 = this.ac.currentTime + delay;
      const osc = this.ac.createOscillator();
      const gain = this.ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch (err) { /* audio is optional */ }
  },

  noise(dur, opts = {}) {
    if (!this.ac || !this.enabled) return;
    const { vol = 0.12, delay = 0, type = 'lowpass', freq = 1200, q = 0.8 } = opts;
    try {
      const t0 = this.ac.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ac.sampleRate * dur));
      const buf = this.ac.createBuffer(1, len, this.ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ac.createBufferSource();
      src.buffer = buf;
      const filter = this.ac.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(freq, t0);
      filter.Q.value = q;
      const gain = this.ac.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    } catch (err) { /* audio is optional */ }
  },

  ui() { this.tone(520, 0.06, { type: 'triangle', vol: 0.05 }); },
  swing(heavy) {
    this.noise(heavy ? 0.11 : 0.07, { vol: 0.06, freq: heavy ? 1500 : 2400, type: 'bandpass', q: 0.9 });
    if (heavy) this.tone(180, 0.1, { type: 'triangle', vol: 0.05, slide: 90 });
  },
  hit(heavy, crit) {
    this.noise(heavy ? 0.13 : 0.08, { vol: heavy ? 0.2 : 0.13, freq: heavy ? 500 : 800, type: 'lowpass' });
    this.tone(heavy ? 110 : 150, 0.13, { type: 'triangle', vol: 0.16, slide: heavy ? 45 : 70 });
    if (crit) this.tone(880, 0.12, { type: 'square', vol: 0.045, slide: 1320 });
  },
  hurt() {
    this.tone(220, 0.22, { type: 'sawtooth', vol: 0.12, slide: 80 });
    this.noise(0.12, { vol: 0.12, freq: 600 });
  },
  dash() {
    this.noise(0.18, { vol: 0.11, freq: 1800, type: 'bandpass', q: 0.7 });
    this.tone(560, 0.12, { type: 'sine', vol: 0.05, slide: 900 });
  },
  slam(kind) {
    this.tone(kind === 'invite' ? 120 : 85, 0.3, { type: 'sine', vol: 0.2, slide: 40 });
    this.noise(0.22, { vol: 0.16, freq: 300, type: 'lowpass' });
  },
  warnLane(soft) {
    this.tone(soft ? 520 : 620, 0.09, { type: 'square', vol: 0.045 });
    this.tone(soft ? 650 : 760, 0.1, { type: 'square', vol: 0.04, delay: 0.11 });
  },
  warnCast() {
    this.tone(700, 0.08, { type: 'triangle', vol: 0.06 });
    this.tone(900, 0.1, { type: 'triangle', vol: 0.055, delay: 0.1 });
  },
  warnSlam() { this.tone(90, 0.35, { type: 'sawtooth', vol: 0.11, slide: 50 }); },
  chargeGo() {
    this.tone(120, 0.45, { type: 'sawtooth', vol: 0.1, slide: 300 });
    this.noise(0.35, { vol: 0.09, freq: 900 });
  },
  crash() {
    this.noise(0.35, { vol: 0.22, freq: 260, type: 'lowpass' });
    this.tone(70, 0.35, { type: 'square', vol: 0.14, slide: 35 });
  },
  toss() { this.tone(260, 0.09, { type: 'square', vol: 0.05, slide: 140 }); },
  boxBreak() {
    this.noise(0.09, { vol: 0.12, freq: 1200, type: 'bandpass', q: 1 });
    this.tone(330, 0.06, { type: 'triangle', vol: 0.06, slide: 220 });
  },
  coffee() {
    this.tone(660, 0.09, { type: 'sine', vol: 0.09 });
    this.tone(880, 0.12, { type: 'sine', vol: 0.09, delay: 0.08 });
  },
  overtime() {
    [220, 330, 440, 660].forEach((f, i) => this.tone(f, 0.22, { type: 'sawtooth', vol: 0.07, delay: i * 0.045, slide: f * 1.4 }));
    this.noise(0.35, { vol: 0.1, freq: 1400 });
  },
  overtimeHit() {
    this.tone(70, 0.5, { type: 'sine', vol: 0.25, slide: 32 });
    this.noise(0.38, { vol: 0.2, freq: 500 });
    [392, 523, 659].forEach((f, i) => this.tone(f, 0.25, { type: 'triangle', vol: 0.09, delay: i * 0.06 }));
  },
  managerDown() {
    [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.24, { type: 'triangle', vol: 0.11, delay: i * 0.08 }));
    this.noise(0.4, { vol: 0.1, freq: 500 });
  },
  roundStart(i) {
    [0, 0.1, 0.2].forEach((d, k) => this.tone(330 * Math.pow(1.12, k + (i || 0) * 0.2), 0.14, { type: 'square', vol: 0.05, delay: d }));
  },
  vanish() { this.tone(700, 0.18, { type: 'sine', vol: 0.07, slide: 150 }); },
  teleport() { this.tone(180, 0.16, { type: 'sine', vol: 0.09, slide: 720 }); },
  roar() {
    this.tone(65, 0.7, { type: 'sawtooth', vol: 0.17, slide: 42 });
    this.noise(0.5, { vol: 0.12, freq: 400 });
  },
  victory() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.32, { type: 'triangle', vol: 0.13, delay: i * 0.11 })); },
  gameover() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.34, { type: 'triangle', vol: 0.11, delay: i * 0.14, slide: f * 0.8 })); }
};
