// Sky Lantern Squadron — all sound is synthesised with WebAudio. No audio
// files, no network: a tiny oscillator + gain envelope per effect, plus a
// soft night-wind drone that hums under the title screen.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.droneNodes = null;
  }

  // Browsers only allow audio after a user gesture; call from the first
  // key / click and every later call is a cheap no-op.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.3;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.3;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  shoot() { this.tone(840, 0.06, 'square', 0.05, 420); }
  hit() { this.tone(200, 0.09, 'triangle', 0.13, 95); }
  kill() {
    this.tone(480, 0.11, 'sawtooth', 0.1, 130);
    this.tone(720, 0.09, 'sine', 0.09, 240);
  }
  hurt() {
    this.tone(150, 0.26, 'sawtooth', 0.2, 55);
    this.tone(95, 0.28, 'square', 0.11, 42);
  }
  pickup() { this.tone(920, 0.11, 'sine', 0.13, 1380); }
  bomb() {
    this.tone(90, 0.5, 'sine', 0.26, 30);
    this.tone(600, 0.35, 'triangle', 0.1, 60);
  }
  wave() {
    this.tone(392, 0.15, 'triangle', 0.13, 392);
    setTimeout(() => this.tone(587, 0.18, 'triangle', 0.13, 587), 110);
  }
  victory() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.32, 'triangle', 0.15), i * 130));
  }
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.38, 'triangle', 0.14), i * 170));
  }

  startDrone() {
    if (!this.ctx || this.droneNodes || this.muted) return;
    const mk = (freq) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.value = 0.03;
      osc.connect(gain);
      gain.connect(this.master);
      osc.start();
      return { osc, gain };
    };
    this.droneNodes = [mk(98), mk(147)];
  }

  stopDrone() {
    if (!this.droneNodes) return;
    for (const n of this.droneNodes) {
      try { n.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1); n.osc.stop(this.ctx.currentTime + 0.5); } catch { /* already stopped */ }
    }
    this.droneNodes = null;
  }
}
