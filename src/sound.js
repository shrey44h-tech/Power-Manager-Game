(() => {
  "use strict";

  class SoundFX {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }

    ensureCtx() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, dur, type = "sine", vol = 0.07, delay = 0) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    }

    build() {
      this.tone(330, 0.09, "triangle", 0.08, 0);
      this.tone(495, 0.14, "triangle", 0.08, 0.06);
    }

    connect() {
      this.tone(520, 0.07, "sine", 0.07, 0);
      this.tone(780, 0.1, "sine", 0.06, 0.05);
    }

    disconnect() {
      this.tone(340, 0.08, "sine", 0.06, 0);
      this.tone(220, 0.1, "sine", 0.05, 0.05);
    }

    upgrade() {
      this.tone(440, 0.09, "triangle", 0.08, 0);
      this.tone(554, 0.09, "triangle", 0.08, 0.07);
      this.tone(659, 0.15, "triangle", 0.08, 0.14);
    }

    throttle() {
      this.tone(480, 0.06, "sine", 0.06, 0);
    }

    shield() {
      this.tone(600, 0.1, "sine", 0.07, 0);
      this.tone(900, 0.16, "triangle", 0.07, 0.07);
    }

    collision() {
      this.tone(190, 0.12, "sawtooth", 0.06, 0);
      this.tone(130, 0.14, "square", 0.04, 0.06);
    }

    phaseUp() {
      this.tone(587, 0.09, "triangle", 0.08, 0);
      this.tone(880, 0.14, "triangle", 0.08, 0.08);
    }

    error() {
      this.tone(175, 0.14, "sawtooth", 0.05, 0);
    }

    win() {
      [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.2, "triangle", 0.08, i * 0.09));
    }

    lose() {
      [330, 277, 220, 165].forEach((f, i) => this.tone(f, 0.22, "sawtooth", 0.05, i * 0.11));
    }
  }

  window.PowerManager = window.PowerManager || {};
  window.PowerManager.sfx = new SoundFX();
})();
