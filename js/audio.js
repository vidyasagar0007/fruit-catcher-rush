/**
 * Fruit Catcher Rush - Audio Manager
 * Built with Web Audio API for synthesized zero-dependency sound effects.
 */

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = 0.75;
    this.sfxEnabled = true;
    this.sfxVolume = 0.8;
    this.musicEnabled = true;
    this.musicVolume = 0.5;
    this.isInitialized = false;
  }

  /**
   * Initialize Web Audio Context on first user interaction
   */
  init() {
    if (this.isInitialized) return;

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.bus = this.ctx.createGain();
        this.song = this.ctx.createGain();
        this.song.connect(this.bus);
        this.bus.connect(this.ctx.destination);
        this.sync();
        this.isInitialized = true;
      }
    } catch (e) {
      console.warn('Web Audio API not supported in this browser.', e);
    }
  }

  /**
   * Ensure Audio Context is resumed after browser policy pause
   */
  resumeContext() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  /**
   * Update audio settings
   * @param {Object} settings
   */
  updateSettings(settings) {
    this.master = settings.master;
    this.muted = settings.muted;
    if (settings.sfxEnabled !== undefined) this.sfxEnabled = settings.sfxEnabled;
    if (settings.sfxVolume !== undefined) this.sfxVolume = settings.sfxVolume;
    if (settings.musicEnabled !== undefined) this.musicEnabled = settings.musicEnabled;
    if (settings.musicVolume !== undefined) this.musicVolume = settings.musicVolume;
    this.sync();
  }

  /**
   * Play fruit catch sound effect (High-pitched pop)
   */
  playCatch() {
    if (!this.sfxEnabled || !this.sfxVolume || !this.ctx) return;
    this.resumeContext();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(450, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(900, this.ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(this.sfxVolume * 0.4, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(this.bus);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.08);
  }

  /**
   * Play golden bonus fruit sound effect (Sparkling chime)
   */
  playGoldenCatch() {
    if (!this.sfxEnabled || !this.sfxVolume || !this.ctx) return;
    this.resumeContext();

    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, index) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime + index * 0.05);

      gain.gain.setValueAtTime(this.sfxVolume * 0.5, this.ctx.currentTime + index * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + index * 0.05 + 0.2);

      osc.connect(gain);
      gain.connect(this.bus);

      osc.start(this.ctx.currentTime + index * 0.05);
      osc.stop(this.ctx.currentTime + index * 0.05 + 0.2);
    });
  }

  /**
   * Play Level Up celebration fanfare
   */
  playLevelUp() {
    if (!this.sfxEnabled || !this.sfxVolume || !this.ctx) return;
    this.resumeContext();

    const notes = [349.23, 440.0, 523.25, 698.46]; // F4, A4, C5, F5
    notes.forEach((freq, index) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime + index * 0.07);

      gain.gain.setValueAtTime(this.sfxVolume * 0.6, this.ctx.currentTime + index * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + index * 0.07 + 0.3);

      osc.connect(gain);
      gain.connect(this.bus);

      osc.start(this.ctx.currentTime + index * 0.07);
      osc.stop(this.ctx.currentTime + index * 0.07 + 0.3);
    });
  }

  /**
   * Play Bomb Explosion sound (Deep bass boom + noise generator)
   */
  playExplosion() {
    if (!this.sfxEnabled || !this.sfxVolume || !this.ctx) return;
    this.resumeContext();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 0.4);

    gain.gain.setValueAtTime(this.sfxVolume * 0.9, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.4);

    osc.connect(gain);
    gain.connect(this.bus);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.4);
  }

  /**
   * Play Combo Lost Thud sound
   */
  playComboLost() {
    if (!this.sfxEnabled || !this.sfxVolume || !this.ctx) return;
    this.resumeContext();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(80, this.ctx.currentTime + 0.15);

    gain.gain.setValueAtTime(this.sfxVolume * 0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);

    osc.connect(gain);
    gain.connect(this.bus);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  /**
   * Play Fruit Magnet collection sound (Pulsing synth chime)
   */
  playPowerUpMagnet() {
    if (!this.sfxEnabled || !this.sfxVolume || !this.ctx) return;
    this.resumeContext();

    const notes = [587.33, 880.0, 1174.66]; // D5, A5, D6
    notes.forEach((freq, index) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime + index * 0.06);

      gain.gain.setValueAtTime(this.sfxVolume * 0.4, this.ctx.currentTime + index * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + index * 0.06 + 0.18);

      osc.connect(gain);
      gain.connect(this.bus);

      osc.start(this.ctx.currentTime + index * 0.06);
      osc.stop(this.ctx.currentTime + index * 0.06 + 0.18);
    });
  }

  /**
   * Play Ice Freeze collection sound (Glacial frost slowdown chord)
   */
  playPowerUpFreeze() {
    if (!this.sfxEnabled || !this.sfxVolume || !this.ctx) return;
    this.resumeContext();

    const notes = [987.77, 783.99, 659.25, 493.88]; // B5, G5, E5, B4
    notes.forEach((freq, index) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime + index * 0.05);

      gain.gain.setValueAtTime(this.sfxVolume * 0.35, this.ctx.currentTime + index * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + index * 0.05 + 0.22);

      osc.connect(gain);
      gain.connect(this.bus);

      osc.start(this.ctx.currentTime + index * 0.05);
      osc.stop(this.ctx.currentTime + index * 0.05 + 0.22);
    });
  }

  /**
   * Play Heart Lost sound in Endless Mode (Minor chord thud)
   */
  playLifeLost() {
    if (!this.sfxEnabled || !this.sfxVolume || !this.ctx) return;
    this.resumeContext();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(110, this.ctx.currentTime + 0.25);

    gain.gain.setValueAtTime(this.sfxVolume * 0.5, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(this.bus);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.25);
  }

  /**
   * Play Time Rush low timer warning tick
   */
  playTimerTick() {
    if (!this.sfxEnabled || !this.sfxVolume || !this.ctx) return;
    this.resumeContext();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);

    gain.gain.setValueAtTime(this.sfxVolume * 0.25, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(this.bus);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }

  /**
   * UI Click feedback sound
   */
  playClick() {
    if (!this.sfxEnabled || !this.sfxVolume || !this.ctx) return;
    this.resumeContext();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, this.ctx.currentTime);

    gain.gain.setValueAtTime(this.sfxVolume * 0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.04);

    osc.connect(gain);
    gain.connect(this.bus);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.04);
  }

  sync() {
    if (!this.ctx) return;
    const stop = this.muted || this.forced || document.hidden;
    this.bus.gain.setTargetAtTime(stop ? 0 : this.master, this.ctx.currentTime, 0.008);
    this.song.gain.setTargetAtTime(
      this.playing && this.musicEnabled ? this.musicVolume : 0,
      this.ctx.currentTime,
      0.03,
    );
  }
  music(on, calm) {
    this.playing = on;
    this.calm = calm;
    this.next = 0;
    this.note = 0;
    this.sync();
  }
  tone(freq, length, volume, delay = 0, music = false) {
    if (!this.ctx || (!music && (!this.sfxEnabled || !this.sfxVolume))) return;
    const t = this.ctx.currentTime + delay,
      osc = this.ctx.createOscillator(),
      gain = this.ctx.createGain();
    osc.type = music ? 'sine' : 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume * (music ? 1 : this.sfxVolume), t + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain);
    gain.connect(music ? this.song : this.bus);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }
  perfect() {
    this.tone(880, 0.14, 0.29);
    this.tone(1318, 0.2, 0.2, 0.045);
  }
  finish() {
    [523, 392, 330, 262].forEach((f, i) => this.tone(f, 0.33, 0.27, i * 0.11));
  }
  beat() {
    if (
      !this.ctx ||
      !this.playing ||
      !this.musicEnabled ||
      this.muted ||
      this.forced ||
      this.ctx.currentTime < this.next
    )
      return;
    const notes = [
      64, 67, 72, 0, 69, 67, 62, 0, 60, 64, 69, 72, 0, 69, 67, 0, 65, 69, 72, 76, 74, 72, 69, 0, 67, 62,
      0, 67, 71, 74, 67, 0,
    ];
    const i = this.note++ % notes.length;
    const hz = (n) => 440 * 2 ** ((n - 69) / 12);
    if (notes[i]) this.tone(hz(notes[i] - (this.calm ? 12 : 0)), this.calm ? 1.75 : 0.62, 0.17, 0, true);
    if (i % 4 === 0) this.tone(hz([48, 45, 41, 43][i >> 3]), 1.6, 0.21, 0, true);
    this.next = this.ctx.currentTime + (this.calm ? 0.49 : 0.23);
  }
}
