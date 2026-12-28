// Procedural Web Audio API synthesizer with pitch-escalating streak chimes,
// level-up fanfare, wheel ticks, booster activation, and all 9 original cues.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.soundEnabled = true;
    this.musicEnabled = true;
    this._noiseBuffer = null;
    this._musicTimer = null;
    this._musicStep = 0;
    this._musicPaused = false;
  }

  _ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (!this._noiseBuffer && this.ctx) {
      const len = Math.floor(this.ctx.sampleRate * 0.5);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this._noiseBuffer = buf;
    }
    return this.ctx;
  }

  unlock() {
    this._ensureContext();
    if (this.soundEnabled && this.musicEnabled) this.startMusic();
  }

  setEnabled(soundEnabled, musicEnabled = soundEnabled) {
    this.soundEnabled = Boolean(soundEnabled);
    this.musicEnabled = Boolean(musicEnabled);
    if (!this.soundEnabled || !this.musicEnabled) this.stopMusic();
    else this.startMusic();
  }

  play(cue, extra = {}) {
    if (!this.soundEnabled) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (cue) {
      case 'normal-gunshot': this._gunshot(ctx, now, 190, 0.16, 1800, 0.28); break;
      case 'small-gun': this._gunshot(ctx, now, 310, 0.11, 2900, 0.22); break;
      case 'short-gun-main': this._gunshot(ctx, now, 115, 0.24, 1250, 0.36); break;
      case 'bottle-smash4': this._glassShatter(ctx, now, extra.streak || 1); break;
      case 'can-hit': this._canClang(ctx, now); break;
      case 'load-gun-new': this._reloadClick(ctx, now); break;
      case 'touch-new': this._uiTap(ctx, now); break;
      case 'vib1': this._errorBuzz(ctx, now); break;
      case 'vib-lock': this._lockRattle(ctx, now); break;
      case 'coin': this._coinChime(ctx, now, extra.streak || 1); break;
      case 'stage-clear': this._fanfare(ctx, now, [523.25, 659.25, 783.99, 1046.5], 0.055); break;
      case 'level-up': this._fanfare(ctx, now, [523.25, 659.25, 783.99, 987.77, 1318.5], 0.07); break;
      case 'boost': this._boostChime(ctx, now); break;
      case 'wheel-tick': this._uiTap(ctx, now, 880); break;
      case 'timer-tick': this._uiTap(ctx, now, 1040); break;
      default: break;
    }
  }

  _gunshot(ctx, now, bodyFreq, dur, filterFreq, gainAmt) {
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(bodyFreq, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + dur * 0.7);
    oscGain.gain.setValueAtTime(gainAmt, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(oscGain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    if (this._noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this._noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(filterFreq, now);
      bp.frequency.exponentialRampToValueAtTime(360, now + dur);
      bp.Q.value = 0.8;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(gainAmt * 1.15, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 1.15);
      noise.connect(bp).connect(nGain).connect(ctx.destination);
      noise.start(now);
      noise.stop(now + dur * 1.2 + 0.02);
    }
  }

  _glassShatter(ctx, now, streak = 1) {
    if (this._noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this._noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2200, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      noise.connect(hp).connect(gain).connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.21);
    }
    const pitchBoost = Math.min(1.45, 1 + (streak - 1) * 0.055);
    [3400, 4600, 5850, 4120].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + idx * 0.016;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * pitchBoost, t);
      osc.frequency.exponentialRampToValueAtTime(f * pitchBoost * 0.78, t + 0.09);
      g.gain.setValueAtTime(0.052, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  _canClang(ctx, now) {
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.12);
    osc2.frequency.setValueAtTime(980, now);
    osc2.frequency.exponentialRampToValueAtTime(420, now + 0.11);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    osc2.connect(g);
    g.connect(ctx.destination);
    osc.start(now); osc2.start(now);
    osc.stop(now + 0.16); osc2.stop(now + 0.16);
  }

  _reloadClick(ctx, now) {
    [0, 0.075, 0.145].forEach((off, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(i === 2 ? 1280 : 880 + i * 160, now + off);
      osc.frequency.exponentialRampToValueAtTime(340, now + off + 0.045);
      g.gain.setValueAtTime(0.11, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.055);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.06);
    });
  }

  _uiTap(ctx, now, freq = 660) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.32, now + 0.045);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  _errorBuzz(ctx, now) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.linearRampToValueAtTime(112, now + 0.28);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 600;
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(lp).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  _lockRattle(ctx, now) {
    [0, 0.06].forEach((off) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(210, now + off);
      osc.frequency.exponentialRampToValueAtTime(120, now + off + 0.04);
      g.gain.setValueAtTime(0.09, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.05);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.06);
    });
  }

  _coinChime(ctx, now, streak = 1) {
    const boost = Math.min(1.38, 1 + (streak - 1) * 0.045);
    [988 * boost, 1318.5 * boost].forEach((n, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n, now + i * 0.06);
      g.gain.setValueAtTime(0.11, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.16);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.18);
    });
  }

  _boostChime(ctx, now) {
    [440, 587.33, 880].forEach((n, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(n, t);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  _fanfare(ctx, now, notes, step) {
    notes.forEach((n, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * step;
      osc.frequency.setValueAtTime(n, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  startMusic() {
    if (this._musicTimer || typeof window === 'undefined') return;
    if (!this.soundEnabled || !this.musicEnabled) return;
    const bassLine = [196, 0, 246.94, 0, 293.66, 0, 246.94, 0, 164.81, 0, 220, 0, 261.63, 0, 220, 0];
    const leadLine = [392, 0, 493.88, 587.33, 0, 493.88, 392, 0, 329.63, 0, 392, 440, 523.25, 0, 440, 0];
    this._musicTimer = window.setInterval(() => {
      if (this._musicPaused || !this.soundEnabled || !this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this._musicStep % bassLine.length;
      if (bassLine[idx] > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(bassLine[idx], now);
        g.gain.setValueAtTime(0.022, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(g).connect(this.ctx.destination);
        osc.start(now); osc.stop(now + 0.18);
      }
      if (leadLine[idx] > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(leadLine[idx], now);
        g.gain.setValueAtTime(0.016, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(g).connect(this.ctx.destination);
        osc.start(now); osc.stop(now + 0.14);
      }
      this._musicStep += 1;
    }, 220);
  }

  setMusicPaused(paused) {
    this._musicPaused = Boolean(paused);
  }

  stopMusic() {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }
}
