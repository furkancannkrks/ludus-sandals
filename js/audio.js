// Synthesized sound effects built with the Web Audio API (no external audio assets required)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      this.ctx = new AudioCtx();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type = 'triangle', volume = 0.12, slideTo = null) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  hit() {
    this.playTone(170, 0.14, 'sawtooth', 0.16, 60);
    this.playTone(420, 0.08, 'square', 0.07, 180);
  }

  heavyHit() {
    this.playTone(120, 0.24, 'sawtooth', 0.22, 42);
    this.playTone(260, 0.14, 'square', 0.12, 70);
  }

  block() {
    this.playTone(640, 0.12, 'triangle', 0.14, 920);
  }

  miss() {
    this.playTone(300, 0.12, 'sine', 0.08, 160);
  }

  taunt() {
    this.playTone(260, 0.12, 'square', 0.10, 420);
    setTimeout(() => this.playTone(380, 0.16, 'square', 0.10, 520), 90);
  }

  coin() {
    this.playTone(880, 0.08, 'sine', 0.11, 1320);
    setTimeout(() => this.playTone(1320, 0.12, 'sine', 0.10, 1760), 65);
  }

  victory() {
    const notes = [392, 494, 587, 784];
    notes.forEach((note, i) => {
      setTimeout(() => this.playTone(note, 0.18, 'triangle', 0.14), i * 110);
    });
  }

  defeat() {
    const notes = [330, 294, 247, 196];
    notes.forEach((note, i) => {
      setTimeout(() => this.playTone(note, 0.2, 'sawtooth', 0.11), i * 130);
    });
  }

  click() {
    this.playTone(520, 0.05, 'sine', 0.06, 620);
  }
}

export const sound = new SoundEngine();
