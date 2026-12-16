import { CONFIG, getComboMultiplier, getLevelConfig } from './config.js';
import { Player } from './player.js';
import { Fruit } from './fruit.js';
import { Bomb } from './bomb.js';
import { PowerUp } from './powerup.js';
import { CollisionManager } from './collision.js';
import { ParticleManager } from './particles.js';
import { modes, mission, progress, powers } from './modes.js';

export const GAME_STATE = {
  INIT: 'INIT',
  START: 'START',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
};
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const choose = (list) => list[Math.floor(Math.random() * list.length)];
export class Game {
  constructor(canvas, storage, audio, input, ui, platform) {
    Object.assign(this, { canvas, storage, audio, input, ui, platform });
    this.ctx = canvas.getContext('2d');
    this.width = 480;
    this.height = 800;
    this.size = 24;
    this.player = new Player(this.width, this.height);
    this.particles = new ParticleManager();
    this.state = 'INIT';
    this.mode = 'classic';
    this.drops = [];
    this.timers = {};
    this.frame = this.frame.bind(this);
    this.slowFrames = 0;
    this.lightweight = false;
    this.dirty = true;
  }
  get reducedMotion() {
    return this.storage.data.settings.reducedMotion;
  }
  get tracked() {
    return this.mode !== 'zen' || this.storage.data.settings.zenScore;
  }
  get active() {
    return this.state === 'PLAYING';
  }
  init() {
    this.ui.bind(this);
    this.showMenu();
    this.frameId = requestAnimationFrame(this.frame);
  }
  setState(state) {
    this.state = state;
    this.input.reset();
    this.lastTime = performance.now();
    this.platform.playing(this.active);
    this.audio.music?.(this.active, this.mode === 'zen');
    this.ui.screen(state);
  }
  showMenu() {
    this.setState('START');
    this.drops.length = 0;
    this.particles.clear();
    this.ui.home();
  }
  resize() {
    const { width: w, height: h } = this.canvas.getBoundingClientRect();
    if (!w || !h) return;
    const dpr = Math.min(
      this.lightweight ? 1 : 2,
      window.devicePixelRatio || 1,
      Math.sqrt(2600000 / (w * h)),
    );
    const oldW = this.width;
    const unit = Math.max(w / 1190, Math.min(w / 470, h / 540));
    this.width = w / unit;
    this.height = h / unit;
    this.size = clamp(this.height * 0.055, 23, 30);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(this.canvas.width / this.width, 0, 0, this.canvas.height / this.height, 0, 0);
    this.input.width = this.width;
    if (this.input.pointerX != null) this.input.pointerX *= this.width / oldW;
    this.player.x *= this.width / oldW;
    this.player.baseWidth = this.player.width = clamp(this.width * 0.15, 118, 158);
    this.player.height = this.player.width * 0.5;
    this.player.updateDimensions(this.width, this.height);
    for (const d of this.drops) {
      d.radius = this.size * d.scale;
      d.pull *= this.width / oldW;
      d.place(this);
    }
    this.particles.clear();
    this.dirty = false;
    this.render(0);
  }
  startNewGame(mode = this.mode) {
    if (!(mode in modes) || this.platform.busy) return;
    if (this.platform.blocked) {
      this.ui.toast('Waiting for player');
      return;
    }
    if (
      this.platform.name === 'gamedistribution' &&
      !this.platform.first &&
      mode !== 'zen' &&
      this.platform.available('interstitial')
    ) {
      this.platform.first = true;
      this.platform.interstitial(true).then(() => {
        this.startNewGame(mode);
        if (document.hidden) this.pause();
      });
      return;
    }
    this.mode = mode;
    Object.assign(this, {
      score: 0,
      consecutiveCatches: 0,
      highestComboMultiplier: 1,
      longest: 0,
      perfect: 0,
      fruitsCaught: 0,
      level: 1,
      survivalTime: 0,
      spawnTimer: 0,
      timeRemaining: CONFIG.TIME_RUSH.DURATION,
      lives: CONFIG.ENDLESS.DEFAULT_LIVES,
      counts: {},
      timers: {},
      drops: [],
      badges: [],
      earned: 0,
      mistakes: 0,
      specialCooldown: 0,
      frenzyCooldown: 0,
      revived: false,
      record: false,
      dailyWon: false,
      offer: false,
      freeRevive: false,
      round: 0,
      credited: {},
      lastLane: 0.5,
      prevBomb: false,
      spawnCount: 0,
      difficulty: 0,
    });
    this.mission = mission(this.storage.data.missions);
    this.bestScore = this.storage.data.best[mode];
    this.player.reset();
    this.particles.clear();
    this.setState('PLAYING');
    this.resize();
    this.spawn();
    this.drops[0].progress = 0.25;
    this.drops[0].place(this);
    this.spawnTimer = 0.25;
    this.ui.hud(this);
    this.ui.hint(this);
    this.lastTime = performance.now();
  }
  pause() {
    if (this.active) {
      this.setState('PAUSED');
      this.ui.pause();
    }
  }
  resumeGame() {
    if (this.state === 'PAUSED' && !this.platform.busy && !this.platform.blocked && !document.hidden)
      this.setState('PLAYING');
  }
  togglePause() {
    if (this.active) this.pause();
    else if (this.state === 'PAUSED') this.resumeGame();
  }
  end(reason, success = false) {
    if (!this.active && this.state !== 'PAUSED') return;
    const eligible = this.active && !this.revived && ['classic', 'endless'].includes(this.mode);
    this.setState('GAME_OVER');
    this.freeRevive = eligible && this.perfect >= 10;
    this.offer =
      eligible &&
      this.survivalTime >= 25 &&
      this.storage.data.games % 3 === 2 &&
      Date.now() - (this.platform.lastOffer || 0) >= 180000 &&
      this.platform.available('rewarded');
    if (this.offer) this.platform.lastOffer = Date.now();
    this.reason = reason;
    this.success = success;
    this.storage.commit(this);
    if (success || this.record) {
      this.platform.happy();
      this.audio.playGoldenCatch();
    } else this.audio.finish?.();
    this.ui.results();
  }
  async restart() {
    if (this.platform.busy || this.platform.blocked) return;
    if (
      this.state === 'GAME_OVER' &&
      this.mode !== 'zen' &&
      !this.revived &&
      !this.offer &&
      !this.freeRevive
    )
      await this.platform.interstitial();
    if (this.state === 'GAME_OVER' || this.state === 'PAUSED') {
      if (this.platform.blocked) {
        this.ui.results();
        return;
      }
      this.startNewGame();
      if (document.hidden || this.platform.blocked) this.pause();
    }
  }
  canRevive() {
    return (
      this.state === 'GAME_OVER' && this.offer && !this.revived && this.platform.available('rewarded')
    );
  }
  async revive(free = false) {
    if (
      this.platform.busy ||
      this.state !== 'GAME_OVER' ||
      this.revived ||
      (free ? !this.freeRevive : !this.canRevive())
    )
      return;
    const granted = free || (await this.platform.reward());
    if (!granted) {
      this.ui.results();
      this.ui.toast('Video unavailable or incomplete');
      return;
    }
    if (this.state !== 'GAME_OVER' || this.revived) return;
    this.revived = true;
    this.lives = Math.max(1, this.lives);
    this.drops = [];
    this.spawnTimer = 0;
    this.timers.shield = 4;
    this.particles.clear();
    this.setState('PLAYING');
    this.ui.toast('Revived! Shield active');
    this.ui.hud(this);
    this.audio.playGoldenCatch();
    if (document.hidden || this.platform.blocked) this.pause();
  }
  frame(now) {
    if (this.dirty && this.state !== 'START') this.resize();
    if (this.active) {
      const elapsed = (now - this.lastTime) / 1000;
      this.lastTime = now;
      if (Number.isFinite(elapsed) && elapsed > 0) {
        // Degrade only after sustained slow rendering, not after one tab switch.
        if (!this.lightweight) {
          this.slowFrames = Math.max(0, this.slowFrames + (elapsed > 0.037 ? 1 : -1));
          if (this.slowFrames >= 8) {
            this.lightweight = true;
            this.ui.lightweight();
            this.dirty = true;
          }
        }
        this.update(elapsed);
      }
      if (this.active) {
        this.render(Number.isFinite(elapsed) ? clamp(elapsed, 0, 0.1) : 0);
        this.ui.hud(this);
        this.audio.beat?.();
      }
    }
    this.frameId = requestAnimationFrame(this.frame);
  }
  // Real clocks are never multiplied by the fall-speed factor. Bounded substeps
  // avoid tunneling on slow devices without attempting unbounded catch-up.
  update(elapsed) {
    if (!this.active || !Number.isFinite(elapsed) || elapsed <= 0) return;
    if (this.mode === 'time_rush') {
      const before = Math.ceil(this.timeRemaining);
      elapsed = Math.min(elapsed, this.timeRemaining);
      this.timeRemaining = Math.max(0, this.timeRemaining - elapsed);
      if (this.timeRemaining < 10 && Math.ceil(this.timeRemaining) < before) this.audio.playTimerTick();
    }
    this.survivalTime += elapsed;
    for (const k in this.timers) this.timers[k] = Math.max(0, this.timers[k] - elapsed);
    this.frenzyCooldown = Math.max(0, this.frenzyCooldown - elapsed);
    this.specialCooldown = Math.max(0, this.specialCooldown - elapsed);
    this.player.setGoldenAura(this.timers.golden > 0);
    this.player.setFreezeAura(this.timers.freeze > 0);
    this.player.setMagnetAura(this.timers.magnet > 0);
    if (this.mode === 'time_rush' && this.timeRemaining <= 1e-6) {
      this.timeRemaining = 0;
      this.end('Time’s up!');
      return;
    }
    let remaining = Math.min(0.16, elapsed);
    while (this.active && remaining > 1e-7) {
      const step = Math.min(remaining, 1 / 90);
      this.step(step);
      remaining -= step;
    }
    if (!this.active) return;
    this.particles.update(elapsed);
    if (this.mode === 'challenge' && progress(this, this.mission) >= this.mission.target)
      this.end('Mission complete!', true);
  }
  step(dt) {
    const t = this.timers;
    this.player.update(dt, this.input);
    const scale = t.freeze > 0 ? 0.5 : t.slow > 0 ? 0.6 : 1;
    const fall = dt * scale;
    this.spawnTimer -= fall;
    if (this.spawnTimer <= 0) {
      this.spawn();
      const rush = this.mode === 'time_rush';
      const base = this.mode === 'zen' ? 1.04 : rush ? 0.65 : 0.86;
      this.spawnTimer += t.frenzy > 0 ? 0.31 : Math.max(0.43, base - this.difficulty * 0.36);
    }
    const bounds = this.player.getBounds();
    bounds.height *= 0.34;
    for (let i = 0; i < this.drops.length && this.active; ) {
      const d = this.drops[i];
      d.update(fall, this);
      if (!d.passed && CollisionManager.checkCircleToBox(d.getBounds(), bounds)) {
        this.drops.splice(i, 1);
        if (d.kind === 'fruit') this.catchFruit(d);
        else if (d.kind === 'power') this.activate(d.type, d.duration);
        else this.mistake(true);
        continue;
      }
      if (!d.passed && d.y > bounds.y + bounds.height + d.radius) {
        d.passed = true;
        if (d.kind === 'fruit') this.mistake(false);
        if (d.kind === 'bomb' && Math.abs(d.x - this.player.x) < bounds.width * 0.5 + d.radius + 30)
          this.pop('Close!', d.x, '#ffde6c');
      }
      if (d.y > this.height + d.radius) this.drops.splice(i, 1);
      else i++;
    }
  }
  _selectWeightedFruitConfig() {
    let rand = Math.random() * CONFIG.FRUITS.reduce((s, f) => s + f.weight, 0);
    for (const f of CONFIG.FRUITS) {
      if (rand < f.weight) return f;
      rand -= f.weight;
    }
    return CONFIG.FRUITS[0];
  }
  spawn() {
    if (this.drops.length >= 18) return;
    const zen = this.mode === 'zen',
      rush = this.mode === 'time_rush',
      wave = this.timers.frenzy > 0;
    const cfg = getLevelConfig(this.score);
    const target = clamp(
      (cfg.level - 1) * 0.12 + this.survivalTime / (rush ? 110 : 190) - this.mistakes * 0.05,
      0,
      1,
    );
    this.difficulty = zen ? 0 : clamp(target, this.difficulty - 0.025, this.difficulty + 0.03);
    const flight = zen ? 4.4 : (rush ? 2.58 : 3.05) - this.difficulty * 1.13;
    const roll = Math.random();
    const bomb =
      !zen && !wave && !this.prevBomb && this.survivalTime > 5 && roll < 0.105 + this.difficulty * 0.135;
    const span = Math.min(0.72, (wave ? 230 : rush ? 410 : 445) / this.width);
    const low = Math.max(0.09, this.lastLane - span),
      high = Math.min(0.91, this.lastLane + span);
    let lane = 0.5;
    if (this.spawnCount) {
      for (let i = 0; i < 18; i++) {
        lane = low + Math.random() * (high - low);
        if (Math.abs(lane - this.lastLane) * this.width >= (bomb || this.prevBomb ? 160 : 76)) break;
      }
    }
    if ((bomb || this.prevBomb) && Math.abs(lane - this.lastLane) * this.width < 145)
      lane = this.lastLane < 0.5 ? high : low;
    const x = lane * this.width;
    let d;
    if (bomb) d = new Bomb(x, -30);
    else if (!wave && this.spawnCount > 1 && roll > 0.86) {
      const choices = Object.values(CONFIG.POWERUPS).filter(
        (p) =>
          p.type &&
          !(this.timers[p.type] > 0) &&
          !this.drops.some((d) => d.type === p.type) &&
          (p.type !== 'life' || (this.mode === 'endless' && this.lives < 3)) &&
          (p.type !== 'shield' || !zen) &&
          (p.type !== 'double' || this.tracked),
      );
      if (choices.length) d = new PowerUp(choose(choices), x, -30);
    }
    if (!d) {
      let f = this._selectWeightedFruitConfig();
      const goal = this.mode === 'challenge' && CONFIG.FRUITS.find((f) => f.type === this.mission.type);
      if (goal && this.spawnCount % 4 === 0) f = goal;
      else if (!zen && !wave && this.spawnCount > 2 && !this.specialCooldown && Math.random() < 0.09) {
        f = choose(Object.values(CONFIG.SPECIAL_FRUITS));
        this.specialCooldown = 9;
      }
      d = new Fruit(f, x, -30);
      if (!this.spawnCount || zen || this.reducedMotion) d.trajectoryType = 'straight';
      if (!this.spawnCount) d.rotation = d.spin = 0;
    }
    this.drops.push(d.launch(this, flight));
    this.spawnCount++;
    this.lastLane = lane;
    this.prevBomb = bomb;
  }
  pop(label, x = this.width / 2, color = '#fff7a0', offset = 0) {
    if (this.reducedMotion) return;
    const margin = Math.min(this.width / 2, label.length * 6 + 14);
    this.particles.addFloatingText(
      clamp(x, margin, this.width - margin),
      this.player.y - 57 - offset,
      label,
      color,
      23,
    );
  }
  frenzy() {
    if (this.frenzyCooldown > 0 || this.mode === 'zen') return;
    this.frenzyCooldown = 8;
    this.timers.frenzy = 3;
    this.audio.playGoldenCatch();
    this.pop('Fruit frenzy!', this.width / 2, '#ffed5d', 90);
  }
  activate(type, duration) {
    if (type === 'life') this.lives = Math.min(3, this.lives + 1);
    else this.timers[type] = duration;
    this.audio[type === 'freeze' || type === 'slow' ? 'playPowerUpFreeze' : 'playPowerUpMagnet']();
    this.pop(powers[type][0], this.player.x, '#bffaff', 46);
  }
  catchFruit(d) {
    this.fruitsCaught++;
    this.counts[d.type] = (this.counts[d.type] || 0) + 1;
    const n = ++this.consecutiveCatches,
      mult = getComboMultiplier(n);
    this.longest = Math.max(this.longest, n);
    this.highestComboMultiplier = Math.max(this.highestComboMultiplier, mult);
    const perfect = Math.abs(d.x - this.player.x) < this.player.width * 0.18;
    if (perfect) this.perfect++;
    const mix = this.timers.golden > 0 && ['rainbow_berry', 'slowmo_plum'].includes(d.type);
    const earned =
      (d.points + (perfect ? 1 : 0) + (mix ? 15 : 0)) * mult * (this.timers.double > 0 ? 2 : 1);
    if (this.tracked) this.score += earned;
    this.player.triggerCatchImpact(mult);
    this.mistakes = Math.max(0, this.mistakes - 0.2);
    if (!this.reducedMotion) {
      if (d.isBonus && this.tracked)
        this.particles.createGoldenCatch(clamp(d.x, 105, this.width - 105), d.y, earned);
      else this.particles.createSplash(d.x, d.y, d.color, 13, d.points);
      if ((!d.isBonus || !this.tracked) && (this.tracked || perfect))
        this.pop(
          (mix ? 'Blend! ' : perfect ? 'Perfect! ' : '') + (this.tracked ? '+' + earned : ''),
          d.x,
          perfect ? '#ffff88' : 'white',
        );
    }
    if (d.type === 'rainbow_berry') this.frenzy();
    else if (d.type === 'slowmo_plum') this.activate('slow', 2.5);
    else if (d.isBonus) {
      this.timers.golden = 5;
      this.audio.playGoldenCatch();
    } else if (perfect && this.audio.perfect) this.audio.perfect();
    else this.audio.playCatch();
    if ([5, 10, 20].includes(n)) {
      this.pop(n + ' in a row!  ×' + mult, this.width / 2, '#ffdd64', 48);
      this.audio.playLevelUp();
    }
    const level = getLevelConfig(this.score).level;
    if ((level >= 3 && this.level < 3) || n === 20) this.frenzy();
    if (level > this.level) {
      this.level = level;
      this.audio.playLevelUp();
      if (!this.reducedMotion && this.mode !== 'zen')
        this.particles.addLevelBanner(level, this.width, this.height);
    }
  }
  mistake(bomb) {
    if (this.timers.shield > 0) {
      this.timers.shield = 0;
      this.audio.playPowerUpFreeze();
      this.pop('Saved!');
      return;
    }
    this.mistakes = Math.min(3, this.mistakes + 1);
    if (bomb) {
      this.audio.playExplosion();
      if (!this.reducedMotion) this.particles.createExplosion(this.player.x, this.player.y);
    } else if (this.consecutiveCatches && this.mode !== 'zen') this.audio.playComboLost();
    const streak = this.consecutiveCatches;
    this.consecutiveCatches = 0;
    if (this.mode === 'endless') {
      this.lives--;
      this.audio.playLifeLost();
      if (!this.lives) this.end(bomb ? 'Hit a bomb' : 'Last fruit missed');
      else this.pop('Lost a heart', this.player.x, '#ff9a9a');
    } else if (bomb) {
      if (this.mode === 'time_rush') {
        this.score = Math.max(0, this.score - 10);
        this.pop('Bomb! −10');
      } else this.end('Hit a bomb');
    } else if (streak >= 5 && this.mode !== 'zen') this.pop('Streak ended');
  }
  render(dt) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.save();
    if (!this.reducedMotion) {
      const { x, y } = this.particles.getShakeOffset(dt);
      ctx.translate(x, y);
    }
    for (const d of this.drops) d.render(ctx);
    this.player.render(ctx, this.storage.data.basket, this.reducedMotion, this.timers.shield > 0);
    if (!this.reducedMotion) this.particles.render(ctx);
    ctx.restore();
  }
}
