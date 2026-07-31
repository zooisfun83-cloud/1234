/** Procedural Web Audio API — SFX + sequenced music */

export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.masterVol = 0.7;
    this.musicVol = 0.5;
    this.sfxVol = 0.8;
    this.musicTimer = null;
    this.musicMode = null;
    this.musicStep = 0;
    this._ready = false;
  }

  init() {
    if (this.ctx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.master.gain.value = this.masterVol;
    this.musicGain.gain.value = this.musicVol;
    this.sfxGain.gain.value = this.sfxVol;
    this.musicGain.connect(this.master);
    this.sfxGain.connect(this.master);
    this.master.connect(this.ctx.destination);
    this._ready = true;
  }

  async resume() {
    this.init();
    if (this.ctx?.state === 'suspended') await this.ctx.resume();
  }

  setMaster(v) {
    this.masterVol = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.masterVol;
  }

  setMusic(v) {
    this.musicVol = Math.max(0, Math.min(1, v));
    if (this.musicGain) this.musicGain.gain.value = this.musicVol;
  }

  setSfx(v) {
    this.sfxVol = Math.max(0, Math.min(1, v));
    if (this.sfxGain) this.sfxGain.gain.value = this.sfxVol;
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.musicMode = null;
    this.musicStep = 0;
  }

  playMusic(mode) {
    this.init();
    if (!this.ctx) return;
    this.stopMusic();
    this.musicMode = mode;
    this.musicStep = 0;
    const bpm = mode === 'boss' ? 148 : mode === 'battle' ? 132 : 96;
    const interval = (60 / bpm) * 250;

    this.musicTimer = setInterval(() => {
      this._musicTick(mode);
      this.musicStep++;
    }, interval);
  }

  _musicTick(mode) {
    const t = this.ctx.currentTime;
    const step = this.musicStep % 16;
    const out = this.musicGain;

    if (mode === 'menu') {
      if (step % 4 === 0) this._tone(220, 0.15, 'triangle', 0.06, t, 0.3, out);
      if (step % 4 === 2) this._tone(330, 0.12, 'triangle', 0.05, t, 0.25, out);
      if (step % 8 === 0) this._tone(165, 0.3, 'sine', 0.04, t, 0.5, out);
      if (step % 2 === 1) this._noise(0.02, 0.015, t, 800, out);
    } else if (mode === 'battle') {
      const bass = [110, 110, 130, 110, 98, 98, 110, 130];
      const melody = [0, 0, 440, 0, 0, 392, 0, 330, 0, 440, 494, 0, 392, 0, 330, 294];
      const bi = step % 8;
      this._tone(bass[bi], 0.12, 'square', 0.05, t, 0.15, out);
      if (melody[step]) this._tone(melody[step], 0.1, 'square', 0.04, t + 0.02, 0.12, out);
      if (step % 2 === 0) this._noise(0.03, 0.02, t, 1200, out);
    } else if (mode === 'boss') {
      const bass = [82, 82, 98, 82, 73, 73, 82, 98];
      const bi = step % 8;
      this._tone(bass[bi], 0.14, 'sawtooth', 0.06, t, 0.12, out);
      if (step % 2 === 0) this._tone(164 + (step % 4) * 20, 0.08, 'square', 0.05, t, 0.08, out);
      if (step % 4 === 0) this._noise(0.05, 0.03, t, 600, out);
      if (step % 8 === 4) this._tone(55, 0.25, 'sawtooth', 0.07, t, 0.2, out);
    }
  }

  play(name) {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;

    switch (name) {
      case 'attack':
        this._tone(320, 0.06, 'square', 0.08, t, 0.04);
        this._tone(180, 0.08, 'sawtooth', 0.05, t + 0.02, 0.06);
        break;
      case 'hit':
        this._noise(0.08, 0.1, t, 2000);
        this._tone(120, 0.06, 'square', 0.06, t, 0.05);
        break;
      case 'crit':
        this._tone(600, 0.1, 'square', 0.1, t, 0.08);
        this._tone(900, 0.12, 'sawtooth', 0.08, t + 0.04, 0.1);
        this._noise(0.06, 0.08, t, 3000);
        break;
      case 'coin':
        this._tone(880, 0.08, 'square', 0.07, t, 0.06);
        this._tone(1320, 0.1, 'square', 0.05, t + 0.05, 0.08);
        break;
      case 'skill':
        this._tone(440, 0.12, 'sine', 0.08, t, 0.1);
        this._tone(660, 0.15, 'triangle', 0.06, t + 0.08, 0.12);
        this._tone(880, 0.2, 'sine', 0.04, t + 0.15, 0.15);
        break;
      case 'dash':
        this._noise(0.12, 0.06, t, 4000);
        this._tone(200, 0.1, 'sawtooth', 0.05, t, 0.08);
        break;
      case 'levelup':
        const notes = [523, 659, 784, 1047];
        notes.forEach((n, i) => this._tone(n, 0.15, 'square', 0.07, t + i * 0.1, 0.12));
        break;
      case 'summon':
        this._tone(300, 0.2, 'sine', 0.08, t, 0.15);
        this._tone(500, 0.25, 'triangle', 0.06, t + 0.1, 0.2);
        this._tone(800, 0.3, 'sine', 0.05, t + 0.2, 0.25);
        break;
      case 'boss':
        this._tone(80, 0.4, 'sawtooth', 0.1, t, 0.3);
        this._tone(60, 0.5, 'square', 0.08, t + 0.1, 0.35);
        this._noise(0.15, 0.08, t, 500);
        break;
      case 'death':
        this._tone(200, 0.3, 'sawtooth', 0.08, t, 0.25);
        this._tone(100, 0.4, 'square', 0.06, t + 0.15, 0.3);
        this._tone(50, 0.5, 'sawtooth', 0.05, t + 0.3, 0.4);
        break;
      case 'ui':
        this._tone(600, 0.05, 'square', 0.05, t, 0.04);
        break;
      case 'heal':
        this._tone(440, 0.12, 'sine', 0.07, t, 0.1);
        this._tone(554, 0.15, 'sine', 0.06, t + 0.08, 0.12);
        this._tone(659, 0.2, 'triangle', 0.05, t + 0.15, 0.15);
        break;
      case 'victory':
        const win = [523, 659, 784, 1047, 784, 1047];
        win.forEach((n, i) => this._tone(n, 0.2, 'square', 0.07, t + i * 0.12, 0.15));
        break;
      case 'hurt':
        this._tone(150, 0.1, 'sawtooth', 0.09, t, 0.08);
        this._noise(0.06, 0.07, t, 1500);
        break;
      case 'monster':
        this._tone(180 + Math.random() * 60, 0.1, 'sawtooth', 0.06, t, 0.08);
        this._noise(0.05, 0.04, t, 800);
        break;
      default:
        this._tone(440, 0.05, 'square', 0.04, t, 0.04);
        break;
    }
  }

  _tone(freq, vol, type, attack, start, decay, output = this.sfxGain) {
    if (!this.ctx || !output) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(vol, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, start + decay);
    osc.connect(gain);
    gain.connect(output);
    osc.start(start);
    osc.stop(start + decay + 0.05);
  }

  _noise(vol, duration, start, filterFreq, output = this.sfxGain) {
    if (!this.ctx || !output) return;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(output);
    src.start(start);
    src.stop(start + duration + 0.05);
  }
}

export const audio = new AudioSystem();
