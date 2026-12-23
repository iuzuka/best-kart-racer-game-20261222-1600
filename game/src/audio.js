// WebAudio sound, all synthesized: a puttering kart engine that tracks your speed,
// countdown beeps, pickup chimes, drift-boost whoosh, rocket and banana stings,
// and a little fanfare at the finish. No audio files, no network.

export class KartAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
  }

  /** Create the context on the first user gesture (browser autoplay rules). */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    // Engine: a sawtooth through a lowpass, pitch follows speed.
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 700;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(this.engineFilter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  /** Per-frame engine note: speedPct 0..1.3, boosting adds a brighter edge. */
  engine(speedPct, boosting, racing) {
    if (!this.ctx || !this.engineOsc) return;
    const t = this.ctx.currentTime;
    const freq = 55 + speedPct * 165 + (boosting ? 40 : 0);
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.05);
    this.engineFilter.frequency.setTargetAtTime(500 + speedPct * 1600, t, 0.08);
    this.engineGain.gain.setTargetAtTime(racing ? 0.045 + speedPct * 0.05 : 0.02, t, 0.1);
  }

  tone(freq, dur, type = 'square', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol = 0.2, freqFrom = 400, freqTo = 2400) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freqFrom, t0);
    filter.frequency.exponentialRampToValueAtTime(freqTo, t0 + dur);
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  /** Play the sound for a simulation event (see race.js events). */
  playEvent(event) {
    if (!this.ctx || this.muted) return;
    switch (event.type) {
      case 'beep': this.tone(440, 0.16, 'square', 0.18); break;
      case 'go': this.tone(880, 0.45, 'square', 0.2); break;
      case 'pickup':
        this.tone(784, 0.09, 'square', 0.14);
        this.tone(1047, 0.09, 'square', 0.14, null, 0.08);
        this.tone(1319, 0.14, 'square', 0.14, null, 0.16);
        break;
      case 'boost': case 'driftBoost': this.noise(0.55, 0.22, 500, 3200); break;
      case 'rocket': this.noise(0.7, 0.18, 900, 4200); this.tone(300, 0.6, 'sawtooth', 0.06, 1400); break;
      case 'banana': this.tone(600, 0.18, 'sine', 0.16, 300); break;
      case 'rocketHit': case 'bananaHit':
        this.tone(900, 0.5, 'square', 0.14, 180);
        this.noise(0.3, 0.14, 1600, 300);
        break;
      case 'lap': this.tone(988, 0.12, 'square', 0.15); this.tone(1319, 0.2, 'square', 0.15, null, 0.11); break;
      case 'finish':
        [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'square', 0.16, null, i * 0.15));
        break;
      default: break;
    }
  }
}
