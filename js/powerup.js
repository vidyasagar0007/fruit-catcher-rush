import { Drop } from './actor.js';
import { drawSprite } from './art.js';
export class PowerUp extends Drop {
  constructor(config, x, y, speed = 1) {
    super(config, x, y, speed);
    this.radius = 22;
    this.kind = 'power';
  }
  render(ctx) {
    const { x, y, radius: r } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r / 24, r / 24);
    ctx.beginPath();
    ctx.arc(0, 0, 25, 0, 2 * Math.PI);
    ctx.fillStyle = '#073e86';
    ctx.fill();
    ctx.strokeStyle = '#fffdda';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 3;
    ctx.stroke();
    if (this.type === 'shield' || this.type === 'magnet') drawSprite(ctx, this.type, 0, 0, 38);
    else {
      ctx.fillStyle = this.type === 'life' ? '#ff8192' : this.color;
      ctx.font = this.type === 'double' ? '700 26px Fredoka, sans-serif' : 'bold 33px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText({ double: '2×', life: '♥', freeze: '❄' }[this.type], 0, 1);
    }
    ctx.restore();
  }
}
