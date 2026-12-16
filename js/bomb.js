import { CONFIG } from './config.js';
import { Drop } from './actor.js';
import { drawSprite } from './art.js';
export class Bomb extends Drop {
  constructor(x, y, speed = 1) {
    super(CONFIG.BOMB, x, y, speed);
    this.kind = this.type = 'bomb';
  }
  render(ctx) {
    const r = this.radius;
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x, this.y, r * 1.06, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#fff8d8';
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#e62b17';
    ctx.stroke();
    ctx.restore();
    drawSprite(ctx, 'bomb', this.x, this.y - r * 0.24, r * 2.42);
  }
}
