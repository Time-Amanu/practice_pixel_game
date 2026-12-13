// Procedural Web Audio API chiptune SFX for The Lantern Keeper

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone({ freq = 440, endFreq = null, type = "square", duration = 0.08, gain = 0.06, delay = 0 }) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const vol = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    vol.gain.setValueAtTime(0.0001, now);
    vol.gain.linearRampToValueAtTime(gain, now + 0.01);
    vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(vol);
    vol.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  step() {
    this.playTone({ freq: 140, endFreq: 95, type: "triangle", duration: 0.045, gain: 0.03 });
  }

  blip(pitch = 520) {
    this.playTone({ freq: pitch, endFreq: pitch * 1.06, type: "square", duration: 0.035, gain: 0.028 });
  }

  switchClick() {
    this.playTone({ freq: 260, endFreq: 520, type: "triangle", duration: 0.1, gain: 0.06 });
  }

  firefly() {
    this.playTone({ freq: 659, type: "sine", duration: 0.08, gain: 0.06, delay: 0 });
    this.playTone({ freq: 880, type: "sine", duration: 0.12, gain: 0.06, delay: 0.06 });
    this.playTone({ freq: 1175, type: "sine", duration: 0.16, gain: 0.05, delay: 0.12 });
  }

  lanternLight() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => {
      this.playTone({ freq: n, type: "triangle", duration: 0.18, gain: 0.065, delay: i * 0.07 });
    });
  }

  victory() {
    const melody = [
      { f: 523.25, d: 0.14, t: 0.0 },
      { f: 659.25, d: 0.14, t: 0.12 },
      { f: 783.99, d: 0.14, t: 0.24 },
      { f: 1046.5, d: 0.35, t: 0.36 },
      { f: 880.0, d: 0.14, t: 0.66 },
      { f: 1046.5, d: 0.45, t: 0.8 },
    ];
    melody.forEach((m) => {
      this.playTone({ freq: m.f, type: "triangle", duration: m.d, gain: 0.07, delay: m.t });
    });
  }
}

export const sound = new SoundEngine();
