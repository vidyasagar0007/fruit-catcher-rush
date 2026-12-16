/**
 * Fruit Catcher Rush - Particle Engine, Floating Text & Visual Juice System (Step 1 Overhaul)
 * Performance-bounded particle pooling, impact rings, vignette screen flashes, and background pulse system.
 */

export class Particle {
  constructor(x, y, color, size, vx, vy, life = 0.6) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.size = size;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.alpha = 1.0;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 220 * dt; // Gravity pull on juice droplets
    this.life -= dt;
    this.alpha = Math.max(0, this.life / this.maxLife);
  }

  render(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(this.x, this.y, Math.max(0.5, this.size * this.alpha), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export class ImpactRing {
  constructor(x, y, color, maxRadius = 35, life = 0.3) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.maxRadius = maxRadius;
    this.radius = 6;
    this.life = life;
    this.maxLife = life;
    this.alpha = 1.0;
  }

  update(dt) {
    this.life -= dt;
    const progress = 1 - Math.max(0, this.life / this.maxLife);
    this.radius = 6 + (this.maxRadius - 6) * progress;
    this.alpha = Math.max(0, this.life / this.maxLife);
  }

  render(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = Math.max(1, 3.5 * this.alpha);
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export class FloatingText {
  constructor(x, y, text, color = '#ffffff', fontSize = 20) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.fontSize = fontSize;
    this.life = 0.85;
    this.maxLife = 0.85;
    this.vy = -75; // Float upwards
    this.scale = 0.6;
    this.alpha = 1.0;
  }

  update(dt) {
    this.y += this.vy * dt;
    this.life -= dt;
    const progress = 1 - Math.max(0, this.life / this.maxLife);
    if (progress < 0.18) {
      this.scale = 0.6 + (progress / 0.18) * 0.55; // Quick pop up scale
    } else {
      this.scale = 1.15 - (progress - 0.18) * 0.18;
    }
    this.alpha = Math.max(0, Math.min(1.0, this.life / 0.28));
  }

  render(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.x, this.y);
    ctx.scale(this.scale, this.scale);
    ctx.font = `900 ${this.fontSize}px 'Fredoka', sans-serif`;
    ctx.fillStyle = this.color;
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#18304d';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5;
    ctx.strokeText(this.text, 0, 0);
    ctx.fillText(this.text, 0, 0);
    ctx.restore();
  }
}

export class LevelBanner {
  constructor(level, canvasWidth, canvasHeight) {
    this.level = level;
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.life = 1.1;
    this.maxLife = 1.1;
    this.alpha = 1.0;
    this.scale = 0.5;
  }

  update(dt) {
    this.life -= dt;
    const progress = 1 - this.life / this.maxLife;
    if (progress < 0.2) {
      this.scale = 0.5 + (progress / 0.2) * 0.5; // Scale up
    } else {
      this.scale = 1.0;
    }
    this.alpha = Math.max(0, Math.min(1.0, this.life / 0.4));
  }

  render(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.canvasWidth / 2, this.canvasHeight * 0.12);
    ctx.scale(this.scale, this.scale);

    // Banner Pill Box
    ctx.fillStyle = 'rgba(255, 212, 60, .95)';
    ctx.shadowColor = '#00f2fe';
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.roundRect(-64, -20, 128, 40, 20);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Text Banner
    ctx.fillStyle = '#000000';
    ctx.font = "900 22px 'Fredoka', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Level ' + this.level, 0, 1);

    ctx.restore();
  }
}

export class ParticleManager {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.floatingTexts = [];
    this.banners = [];
    this.shakeDuration = 0;
    this.shakeIntensity = 0;

    // Subtle Screen & Background FX
    this.bgPulseDuration = 0;
    this.bgPulseMaxDuration = 0.45;
    this.bgPulseColor = '#00f2fe';
    this.bgPulseIntensity = 0.3;

    this.vignetteDuration = 0;
    this.vignetteMaxDuration = 0.35;
    this.vignetteColor = '#00f2fe';
  }

  /**
   * Strictly limit maximum particles and floating elements for zero lag on mobile
   * @private
   */
  _capParticles() {
    if (this.particles.length > 90) {
      this.particles.splice(0, this.particles.length - 90);
    }
    if (this.rings.length > 15) {
      this.rings.splice(0, this.rings.length - 15);
    }
    if (this.floatingTexts.length > 20) {
      this.floatingTexts.splice(0, this.floatingTexts.length - 20);
    }
  }

  /**
   * Reset all active particles, rings, text, and screen effects
   */
  clear() {
    this.particles = [];
    this.rings = [];
    this.floatingTexts = [];
    this.banners = [];
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.bgPulseDuration = 0;
    this.vignetteDuration = 0;
  }

  /**
   * Trigger subtle background radial glow pulse
   */
  triggerBgPulse(color = '#00f2fe', duration = 0.45, intensity = 0.3) {
    this.bgPulseColor = color;
    this.bgPulseDuration = duration;
    this.bgPulseMaxDuration = duration;
    this.bgPulseIntensity = intensity;
  }

  /**
   * Get current background pulse state
   */
  getBgPulseState() {
    if (this.bgPulseDuration <= 0) return { active: false, color: '#00f2fe', alpha: 0 };
    const alpha = (this.bgPulseDuration / this.bgPulseMaxDuration) * this.bgPulseIntensity;
    return { active: true, color: this.bgPulseColor, alpha: Math.max(0, Math.min(1.0, alpha)) };
  }

  /**
   * Trigger screen edge glow / vignette flash
   */
  triggerVignette(color = '#00f2fe', duration = 0.35) {
    this.vignetteColor = color;
    this.vignetteDuration = duration;
    this.vignetteMaxDuration = duration;
  }

  /**
   * Create Fruit Juice Splash & Impact Ring
   */
  createSplash(x, y, color, count = 14, points = 1) {
    this._capParticles();
    const ringRadius = 20 + Math.min(25, points * 5);
    this.rings.push(new ImpactRing(x, y, color, ringRadius, 0.28));

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * (200 + Math.min(100, points * 20));
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed - 70; // Upward spray bias
      const size = 3 + Math.random() * 4.5;
      this.particles.push(new Particle(x, y, color, size, vx, vy, 0.55));
    }
  }

  /**
   * Create Golden Star Bonus Catch celebration burst
   */
  createGoldenCatch(x, y, points = 10) {
    this._capParticles();
    this.rings.push(new ImpactRing(x, y, '#ffd700', 55, 0.4));

    for (let i = 0; i < 26; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 120 + Math.random() * 320;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed - 90;
      const color = Math.random() > 0.4 ? '#ffd700' : '#ffffff';
      const size = 3.5 + Math.random() * 5.5;
      this.particles.push(new Particle(x, y, color, size, vx, vy, 0.7));
    }

    this.triggerBgPulse('#ffd700', 0.5, 0.4);
    this.triggerVignette('#ffd700', 0.4);
    this.addFloatingText(x, y - 15, `+${points} Golden!`, '#ffd700', 25);
  }

  /**
   * Create Bomb Explosion shockwave, sparks, and screen shake
   */
  createExplosion(x, y) {
    this._capParticles();
    this.rings.push(new ImpactRing(x, y, '#ff3b30', 70, 0.45));

    for (let i = 0; i < 35; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 160 + Math.random() * 400;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const color = Math.random() > 0.5 ? '#ff3b30' : '#ff9500';
      this.particles.push(new Particle(x, y, color, 4 + Math.random() * 6, vx, vy, 0.85));
    }
    this.triggerShake(0.2, 6);
    this.triggerVignette('#ff3b30', 0.45);
  }

  /**
   * Add Floating Text Popup (+50, COMBO x5!)
   */
  addFloatingText(x, y, text, color = '#ffd700', fontSize = 22) {
    this._capParticles();
    this.floatingTexts.push(new FloatingText(x, y, text, color, fontSize));
  }

  /**
   * Trigger Level Up Banner Popup
   */
  addLevelBanner(level, width, height) {
    if (this.banners.length > 1) this.banners.shift();
    this.banners.push(new LevelBanner(level, width, height));
    this.triggerBgPulse('#00f2fe', 0.65, 0.35);
    this.triggerVignette('#00f2fe', 0.45);
  }

  /**
   * Trigger screen shake effect
   */
  triggerShake(duration = 0.3, intensity = 10) {
    this.shakeDuration = duration;
    this.shakeIntensity = intensity;
  }

  /**
   * Update screen shake offset
   * @param {number} dt
   * @returns {{x: number, y: number}}
   */
  getShakeOffset(dt) {
    if (this.shakeDuration <= 0) return { x: 0, y: 0 };
    this.shakeDuration -= dt;
    return {
      x: (Math.random() - 0.5) * this.shakeIntensity,
      y: (Math.random() - 0.5) * this.shakeIntensity,
    };
  }

  /**
   * Update all particle systems & temporary effect timers
   */
  update(dt) {
    this._capParticles();
    if (this.bgPulseDuration > 0) {
      this.bgPulseDuration -= dt;
    }
    if (this.vignetteDuration > 0) {
      this.vignetteDuration -= dt;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.update(dt);
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.update(dt);
      if (r.life <= 0) this.rings.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.update(dt);
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    for (let i = this.banners.length - 1; i >= 0; i--) {
      const b = this.banners[i];
      b.update(dt);
      if (b.life <= 0) this.banners.splice(i, 1);
    }
  }

  /**
   * Render all particles, impact rings, floating text, and screen edge glow overlay
   */
  render(ctx) {
    this.rings.forEach((r) => r.render(ctx));
    this.particles.forEach((p) => p.render(ctx));
    this.floatingTexts.forEach((ft) => ft.render(ctx));
    this.banners.forEach((b) => b.render(ctx));

    // Render Screen Edge Glow / Vignette Flash if active
    if (this.vignetteDuration > 0) {
      const alpha = Math.max(
        0,
        Math.min(0.35, (this.vignetteDuration / this.vignetteMaxDuration) * 0.35),
      );
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = this.vignetteColor;
      // Soft border glow box around canvas edge
      ctx.lineWidth = 18;
      ctx.strokeStyle = this.vignetteColor;
      ctx.shadowColor = this.vignetteColor;
      ctx.shadowBlur = 25;
      ctx.strokeRect(
        0,
        0,
        ctx.canvas.width / ctx.getTransform().a,
        ctx.canvas.height / ctx.getTransform().d,
      );
      ctx.restore();
    }
  }
}
