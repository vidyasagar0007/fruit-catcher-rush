import { drawSprite } from './art.js';

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
// A planned landing position keeps sways and tosses predictable near the rim.
// Progress is independent of screen geometry, including during rotation.
export class Drop {
  constructor(config, x, y, speed = 1) {
    Object.assign(this, config);
    this.x = x;
    this.y = y;
    this.progress = 0;
    this.spin = (Math.random() - 0.5) * 1.3;
    this.rotation = (Math.random() - 0.5) * 0.46;
    this.trajectoryType = 'straight';
    this.vy = (config.minSpeed || 200) * speed;
    this.pull = 0;
  }
  launch(game, flight) {
    this.flight = flight;
    this.lane = this.x / game.width;
    this.scale = (this.radius || 22) / 22;
    this.radius = game.size * this.scale;
    this.side = this.lane > 0.5 ? 1 : -1;
    this.place(game);
    return this;
  }
  place(game) {
    const t = clamp(this.progress, 0, 1),
      w = game.width;
    let x = this.lane * w;
    if (this.trajectoryType === 'sway') x += Math.sin(t * 2 * Math.PI) * this.side * game.size * 1.65;
    if (this.trajectoryType === 'arc') x += Math.sin(t * Math.PI) * this.side * game.size * 2.5;
    if (this.trajectoryType === 'side-toss') x += (this.side === 1 ? w - x : -x) * (1 - t) ** 2;
    this.x = clamp(x + this.pull, this.radius, w - this.radius);
    this.y = -this.radius + this.progress * game.player.y;
    this.vy = game.player.y / this.flight;
  }
  update(dt, g) {
    this.progress += dt / this.flight;
    this.place(g);
    if (this.kind === 'fruit' && g.timers.magnet > 0 && this.progress < 1.06) {
      const dx = g.player.x - this.x;
      const d = Math.hypot(dx, g.player.y - this.y);
      if (d < 220) {
        this.pull += dx * (1 - Math.exp(-dt * 19 * (1 - d / 220)));
        this.place(g);
      }
    }
    if (!g.reducedMotion && this.kind === 'fruit') this.rotation += dt * this.spin;
  }
  getBounds() {
    return { x: this.x, y: this.y, radius: this.radius * 0.86 };
  }
  render(ctx) {
    const { x, y, radius: r } = this;
    if (this.glow) {
      ctx.save();
      ctx.fillStyle = this.glow + '5c';
      ctx.beginPath();
      ctx.arc(x, y, r * 1.36, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
    }
    drawSprite(ctx, this.type, x, y, r * 2.2, this.rotation);
  }
}
