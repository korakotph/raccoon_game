/** All sound is synthesised, so the demo ships no audio files. */
export class Sound {
  private ctx?: AudioContext;
  private musicGain?: GainNode;
  private sfxGain?: GainNode;
  private noise?: AudioBuffer;
  private nextNote = 0;
  private beat = 0;
  private musicVolume = 0.5;
  private sfxVolume = 0.7;
  /** 1..3, the music gets busier with suspicion. */
  stage = 1;
  playing = false;

  /** Browsers allow sound only after a tap or key press. */
  unlock(): void {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate / 2, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.applyVolume();
      window.setInterval(() => this.schedule(), 100);
    }
    if (this.ctx.state !== 'running') void this.ctx.resume();
  }

  setVolume(music: number, sfx: number): void {
    this.musicVolume = music / 100;
    this.sfxVolume = sfx / 100;
    this.applyVolume();
  }

  private applyVolume(): void {
    if (this.musicGain) this.musicGain.gain.value = this.musicVolume ** 2 * 0.5;
    if (this.sfxGain) this.sfxGain.gain.value = this.sfxVolume ** 2;
  }

  private tone(out: GainNode, type: OscillatorType, from: number, to: number, at: number, len: number, vol: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + len);
    gain.gain.setValueAtTime(vol, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + len);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + len);
  }

  private hiss(out: GainNode, freq: number, at: number, len: number, vol: number): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    src.buffer = this.noise!;
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    gain.gain.setValueAtTime(vol, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + len);
    src.connect(filter).connect(gain).connect(out);
    src.start(at, Math.random() * 0.2, len);
  }

  play(name: 'jump' | 'land' | 'bump' | 'rustle' | 'loot' | 'notice' | 'chase' | 'caught' | 'good' | 'win' | 'click' | 'locked' | 'lid' | 'meow'): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const o = this.sfxGain;
    const melody = (notes: number[], gap: number) =>
      notes.forEach((f, i) => this.tone(o, 'triangle', f, f, t + i * gap, gap * 2, 0.35));
    switch (name) {
      case 'jump': this.tone(o, 'triangle', 260, 520, t, 0.14, 0.3); break;
      case 'land': this.hiss(o, 300, t, 0.08, 0.5); break;
      case 'bump':
        this.tone(o, 'triangle', 150, 70, t, 0.1, 0.4);
        this.hiss(o, 500, t, 0.06, 0.25);
        break;
      case 'rustle':
        this.hiss(o, 1800 + Math.random() * 1500, t, 0.12, 0.45);
        this.hiss(o, 3200, t + 0.13, 0.08, 0.3);
        break;
      case 'loot': melody([660, 880], 0.08); break;
      case 'notice': this.tone(o, 'square', 420, 560, t, 0.16, 0.12); break;
      case 'chase': [0, 0.12].forEach((d) => this.tone(o, 'square', 900, 760, t + d, 0.1, 0.16)); break;
      case 'caught': [392, 370, 349, 262].forEach((f, i) => this.tone(o, 'sawtooth', f, f * 0.96, t + i * 0.2, 0.24, 0.14)); break;
      case 'good': melody([523, 659, 784], 0.09); break;
      case 'win': melody([523, 659, 784, 1047, 784, 1047], 0.12); break;
      case 'locked': [0, 0.09, 0.2].forEach((d) => {
        this.tone(o, 'square', 1250, 900, t + d, 0.05, 0.08);
        this.hiss(o, 2600, t + d, 0.06, 0.3);
      }); break;
      case 'lid':
        this.hiss(o, 2400, t, 0.1, 0.4);
        this.tone(o, 'sawtooth', 170, 300, t + 0.1, 0.4, 0.07);
        this.hiss(o, 300, t + 0.5, 0.12, 0.5);
        break;
      case 'meow':
        this.tone(o, 'triangle', 520, 860, t, 0.12, 0.3);
        this.tone(o, 'triangle', 860, 430, t + 0.12, 0.28, 0.3);
        break;
      case 'click': this.tone(o, 'triangle', 500, 600, t, 0.05, 0.2); break;
    }
  }

  /** Sneaky plucked bass, scheduled slightly ahead. */
  private schedule(): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    if (!this.playing || this.ctx.state !== 'running') {
      this.nextNote = 0;
      return;
    }
    if (this.nextNote < now) this.nextNote = now + 0.05;
    const bass = [110, 0, 131, 110, 0, 147, 0, 139, 131, 0, 110, 98, 0, 104, 110, 0];
    const lead = [0, 0, 0, 440, 0, 0, 523, 0, 0, 494, 0, 0, 415, 0, 0, 0];
    while (this.nextNote < now + 0.3) {
      const i = this.beat++ % 16;
      const t = this.nextNote;
      if (bass[i]) this.tone(this.musicGain, 'triangle', bass[i], bass[i], t, 0.28, 0.5);
      if (this.beat % 64 > 32 && lead[i]) this.tone(this.musicGain, 'sine', lead[i], lead[i], t, 0.35, 0.22);
      if (i % 4 === 2 || (this.stage > 1 && i % 2 === 0)) this.hiss(this.musicGain, 6000, t, 0.04, 0.25);
      if (this.stage === 3 && i % 4 === 0) this.tone(this.musicGain, 'sine', 90, 45, t, 0.15, 0.7);
      this.nextNote += this.stage === 3 ? 0.155 : this.stage === 2 ? 0.185 : 0.215;
    }
  }
}
