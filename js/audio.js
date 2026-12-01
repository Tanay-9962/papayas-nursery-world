// Procedural soundscape (Web Audio, nothing to download): road hum that fades through the gate, breeze,
// bulbuls, hose hiss, pool water, aquarium bubbles, soil scooping, crickets at night and surface footsteps.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Soundscape {
  constructor() { this.enabled = false; this.ctx = null; this.started = false; }
  start() {
    if (this.started) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC(); this.started = true; this.enabled = true;
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.8; this.master.connect(c.destination);
    // shared noise
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    const loop = (filterType, freq, q = 0.7) => {
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true; src.playbackRate.value = 0.8 + Math.random() * 0.4;
      const f = c.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(this.master); src.start();
      return g;
    };
    this.road = loop('lowpass', 320, 0.6);
    this.breeze = loop('bandpass', 700, 0.4);
    this.hose = loop('highpass', 3800, 0.7);
    this.water = loop('bandpass', 900, 1.2);
    this.cricketsG = c.createGain(); this.cricketsG.gain.value = 0; this.cricketsG.connect(this.master);
    const osc = c.createOscillator(); osc.frequency.value = 4400; const am = c.createGain(); am.gain.value = 0;
    const lfo = c.createOscillator(); lfo.frequency.value = 28; const lfoG = c.createGain(); lfoG.gain.value = 0.5;
    lfo.connect(lfoG); lfoG.connect(am.gain); osc.connect(am); am.connect(this.cricketsG); osc.start(); lfo.start();
    this.nextChirp = 0; this.nextBubble = 0; this.nextScoop = 0;
  }
  toggle() {
    if (!this.started) { this.start(); return; }
    this.enabled = !this.enabled;
    this.master.gain.setTargetAtTime(this.enabled ? 0.8 : 0, this.ctx.currentTime, 0.2);
    if (this.enabled && this.ctx.state === 'suspended') this.ctx.resume();
  }
  blip(freq0, freq1, dur, vol, type = 'sine') {
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq0, t); o.frequency.exponentialRampToValueAtTime(freq1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  burst(type, freq, dur, vol, q = 1) {
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = 1 + Math.random() * 0.3;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  step(surface, sprint) {
    if (!this.enabled || !this.ctx) return;
    const v = sprint ? 0.32 : 0.22;
    if (surface === 'pavers') this.burst('bandpass', 2200, 0.07, v * 1.1, 1.5);
    else if (surface === 'deck') { this.burst('lowpass', 500, 0.09, v * 1.2); this.blip(190, 140, 0.08, v * 0.5); }
    else if (surface === 'road') this.burst('bandpass', 1500, 0.06, v, 1);
    else if (surface === 'cover') this.burst('lowpass', 900, 0.08, v * 0.7);
    else this.burst('lowpass', 700, 0.1, v * 0.9);                 // red earth: soft crunch
  }
  /** Each frame: mix ambiences by where the listener is. */
  update(dt, pos, night) {
    if (!this.started || !this.enabled) return;
    const c = this.ctx, t = c.currentTime, set = (g, v) => g.gain.setTargetAtTime(v, t, 0.25);
    const inside = pos.z < 35;
    const dRoad = Math.abs(pos.z - 49);
    set(this.road, clamp(1 - dRoad / 45, 0, 1) * (inside ? 0.12 : 0.45));
    set(this.breeze, 0.05 + 0.03 * Math.sin(t * 0.3));
    set(this.hose, clamp(1 - Math.hypot(pos.x - 21.3, pos.z - 19) / 10, 0, 1) * 0.06 * (night > 0.5 ? 0 : 1));
    set(this.water, clamp(1 - Math.hypot(pos.x + 56, pos.z + 14) / 14, 0, 1) * 0.12);
    set(this.cricketsG, night * 0.025);
    // bulbuls in the beds by day
    if (night < 0.5 && t > this.nextChirp) {
      this.nextChirp = t + 1.2 + Math.random() * 4;
      const f = 1800 + Math.random() * 1600, n = 2 + (Math.random() * 3 | 0);
      for (let i = 0; i < n; i++) setTimeout(() => this.blip(f * (1 + i * 0.12), f * 1.3, 0.09, 0.05), i * 110);
    }
    // aquarium bubbles
    if (Math.hypot(pos.x - 63, pos.z - 16.5) < 9 && t > this.nextBubble) { this.nextBubble = t + 0.15 + Math.random() * 0.4; this.blip(320 + Math.random() * 400, 900, 0.05, 0.05); }
    // soil scoop in the yard
    if (Math.hypot(pos.x - 56, pos.z + 27.8) < 12 && t > this.nextScoop) { this.nextScoop = t + 1.3; this.burst('lowpass', 900, 0.25, 0.18); }
  }
}
