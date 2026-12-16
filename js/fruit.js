import { Drop } from './actor.js';
export class Fruit extends Drop {
  constructor(config, x, y, speed = 1) {
    super(config, x, y, speed);
    this.kind = 'fruit';
    const roll = Math.random();
    this.trajectoryType = config.isBonus
      ? 'straight'
      : config.sway
        ? 'sway'
        : roll < 0.5
          ? 'straight'
          : roll < 0.75
            ? 'sway'
            : roll < 0.92
              ? 'arc'
              : 'side-toss';
  }
}
