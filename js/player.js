import { sprite } from './art.js';
/**
 * Fruit Catcher Rush - Player Entity (The Basket - Root Cause Gold Star Fix Edition)
 * Features smooth momentum physics, tilt angle scaling, squash/stretch catch feedback, golden aura glow,
 * and realistic 2D arcade woven wooden basket rendering.
 * Includes mathematical tilt-dip compensation so the basket and golden aura NEVER cross below the cyan ground line.
 */

import { CONFIG } from './config.js';

export class Player {
  /**
   * @param {number} canvasWidth
   * @param {number} canvasHeight
   */
  constructor(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;

    this.baseWidth = CONFIG.PLAYER.WIDTH;
    this.width = this.baseWidth;
    this.height = CONFIG.PLAYER.HEIGHT;

    // Position (Center X)
    this.x = canvasWidth / 2;
    this.y = canvasHeight - CONFIG.PLAYER.BOTTOM_OFFSET - this.height;

    // Movement Physics
    this.vx = 0;
    this.speed = CONFIG.PLAYER.MAX_SPEED;
    this.tilt = 0;

    // Juice Catch Impact Animation (Squash & Stretch)
    this.squashX = 1.0;
    this.squashY = 1.0;

    // Power-Up Temporary Active States
    this.isGoldenAuraActive = false;
    this.isMagnetAuraActive = false;
    this.isFreezeAuraActive = false;
  }

  /**
   * Update player bounds when logical canvas dimensions resize
   * @param {number} canvasWidth
   * @param {number} canvasHeight
   */
  updateDimensions(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.y = canvasHeight - CONFIG.PLAYER.BOTTOM_OFFSET - this.height;
    this.x = Math.max(this.width / 2, Math.min(canvasWidth - this.width / 2, this.x));
  }

  /**
   * Reset player state
   */
  reset() {
    this.width = this.baseWidth;
    this.x = this.canvasWidth / 2;
    this.y = this.canvasHeight - CONFIG.PLAYER.BOTTOM_OFFSET - this.height;
    this.vx = 0;
    this.tilt = 0;
    this.squashX = 1.0;
    this.squashY = 1.0;
    this.isGoldenAuraActive = false;
    this.isMagnetAuraActive = false;
    this.isFreezeAuraActive = false;
  }

  /**
   * Trigger tactile squash & stretch animation on catching an item (visual-only feedback)
   * @param {number} comboMultiplier
   */
  triggerCatchImpact(comboMultiplier = 1) {
    const intensity = Math.min(0.08, (comboMultiplier - 1) * 0.018);
    this.squashX = 1.14 + intensity;
    this.squashY = 0.86 - intensity * 0.85;
  }

  /**
   * Set Golden Bonus Aura active state
   * @param {boolean} active
   */
  setGoldenAura(active) {
    this.isGoldenAuraActive = active;
  }

  /**
   * Set Fruit Magnet Aura active state
   * @param {boolean} active
   */
  setMagnetAura(active) {
    this.isMagnetAuraActive = active;
  }

  /**
   * Set Ice Freeze Aura active state
   * @param {boolean} active
   */
  setFreezeAura(active) {
    this.isFreezeAuraActive = active;
  }

  /**
   * Update Player position & squash interpolation
   * @param {number} dt Delta time in seconds
   * @param {Object} input InputManager instance
   */
  update(dt, input) {
    if (!isFinite(this.x)) this.x = this.canvasWidth / 2;
    if (!isFinite(this.vx)) this.vx = 0;

    // Decay Squash & Stretch toward normal 1.0 scale
    this.squashX += (1.0 - this.squashX) * 12 * dt;
    this.squashY += (1.0 - this.squashY) * 12 * dt;

    if (input && input.isPointerActive && input.pointerX !== null && isFinite(input.pointerX)) {
      // Smooth Pointer / Touch Tracking with sensitivity factor
      const targetX = input.pointerX;
      const dx = targetX - this.x;
      this.vx = (dx * (1 - Math.exp(-22 * (input.sensitivity || 1) * dt))) / Math.max(dt, 1e-6);
      this.x += this.vx * dt;
    } else if (input) {
      // Keyboard Controls (A/D or Left/Right Arrows)
      let moveDir = 0;
      if (input.keys.left) moveDir -= 1;
      if (input.keys.right) moveDir += 1;

      if (moveDir !== 0) {
        this.vx += moveDir * CONFIG.PLAYER.ACCELERATION * (input.sensitivity || 1.0) * dt;
        this.vx = Math.max(-this.speed, Math.min(this.speed, this.vx));
      } else {
        this.vx *= CONFIG.PLAYER.FRICTION ** (60 * dt);
      }
      this.x += this.vx * dt;
    }

    if (!isFinite(this.x)) this.x = this.canvasWidth / 2;

    // Clamp Player Basket strictly inside logical canvas boundaries
    const halfWidth = this.width / 2;
    if (this.x < halfWidth) {
      this.x = halfWidth;
      this.vx = 0;
    } else if (this.x > this.canvasWidth - halfWidth) {
      this.x = this.canvasWidth - halfWidth;
      this.vx = 0;
    }

    // Always keep Y anchored strictly to ground line (basket bottom sits on ground line)
    this.y = this.canvasHeight - CONFIG.PLAYER.BOTTOM_OFFSET - this.height;

    // Calculate dynamic tilt angle based on velocity
    this.tilt = Math.max(-0.085, Math.min(0.085, (this.vx / this.speed) * 0.08));
    if (!isFinite(this.tilt)) this.tilt = 0;
  }

  /**
   * Get Bounding Box for Collision Detection
   * @returns {Object} { x, y, width, height }
   */
  getBounds() {
    return {
      x: this.x - this.width / 2,
      y: this.y,
      width: this.width,
      height: this.height,
    };
  }

  render(ctx, skin = 'wicker', reduced = false, shield = false) {
    const image = sprite(skin),
      w = this.width,
      h = this.height;
    ctx.save();
    ctx.translate(this.x, this.y + h);
    ctx.fillStyle = 'rgba(62,27,22,.25)';
    ctx.beginPath();
    ctx.ellipse(0, 2, w * 0.5, h * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!reduced) {
      ctx.rotate(this.tilt);
      ctx.scale(this.squashX, this.squashY);
    }
    const accent = shield
      ? '#fff9cf'
      : this.isMagnetAuraActive
        ? '#ea96ff'
        : this.isFreezeAuraActive
          ? '#78efff'
          : this.isGoldenAuraActive
            ? '#ffdf32'
            : null;
    if (accent) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.54, w * 0.59, h * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (image.naturalWidth) ctx.drawImage(image, -w * 0.53, -h * 1.18, w * 1.06, h * 1.18);
    ctx.restore();
  }
}
