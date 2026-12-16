import { Game } from '../js/game.js';
import { CONFIG } from '../js/config.js';
import { Fruit } from '../js/fruit.js';
import { Bomb } from '../js/bomb.js';
import { PowerUp } from '../js/powerup.js';
import { StorageManager, daily } from '../js/storage.js';
import { Platform } from '../js/platform.js';
import { init as crazy } from '../js/crazygames.js';
import { init as poki } from '../js/adapters/poki.js';
import { init as pix } from '../js/adapters/gamepix.js';
import { init as playgama } from '../js/adapters/playgama.js';
import { init as gd } from '../js/adapters/gamedistribution.js';
import { init as gm } from '../js/adapters/gamemonetize.js';
import { init as y8 } from '../js/adapters/y8.js';
import assert from 'node:assert/strict';
const noop = () => {},
  stub = new Proxy({}, { get: () => noop });
global.Image = class {};
global.window = { devicePixelRatio: 2 };
global.document = { hidden: false };
const enabled = { enabled: true, ads: true };
const map = new Map([
  ['fcr_high_score_v1', '49'],
  ['fcr_settings_v1', '{"musicVolume":9,"muted":true}'],
]);
const store = { getItem: (k) => map.get(k), setItem: (k, v) => map.set(k, v) };
let a = new StorageManager(store);
assert.equal(a.data.best.classic, 49);
assert.equal(a.data.settings.musicVolume, 1);
assert.equal(a.data.settings.muted, true);
a.data.xp = 100;
a.persist();
a.data.xp = 200;
a.persist();
map.set('fcr_save_v2', '{');
assert.equal(new StorageManager(store).data.xp, 100);
assert.equal(new StorageManager({}).saved, false);
console.log('Migration, validation, previous save recovery and no-storage fallback OK');
const canvas = { getContext: () => stub, getBoundingClientRect: () => ({ width: 420, height: 715 }) };
const host = new Platform('standalone', stub);
const g = new Game(canvas, a, stub, { reset: noop, keys: {} }, stub, host);
host.game = g;
const atRim = (d) => {
  g.drops = [d.launch(g, 3)];
  d.progress = 1.014;
  g.spawnTimer = 1;
  g.update(1 / 60);
};
const fruit = (f = CONFIG.FRUITS[0]) => atRim(new Fruit(f, g.player.x, -20));
const bomb = () => atRim(new Bomb(g.player.x, -20));
const boost = (k) => atRim(new PowerUp(CONFIG.POWERUPS[k], g.player.x, -20));
g.startNewGame();
for (let i = 0; i < 5; i++) fruit();
assert.equal(g.highestComboMultiplier, 2);
assert.equal(g.perfect, 5);
assert.equal(g.score, 12);
boost('DOUBLE');
fruit();
assert.equal(g.score, 20);
boost('SHIELD');
bomb();
assert.ok(g.active);
bomb();
assert.equal(g.state, 'GAME_OVER');
g.startNewGame('endless');
boost('MAGNET');
boost('FREEZE');
assert.ok(g.timers.magnet && g.timers.freeze);
const b = new Bomb(100, 0).launch(g, 3),
  f = new Fruit(CONFIG.FRUITS[0], 100, 0).launch(g, 3);
f.trajectoryType = 'straight';
b.progress = f.progress = 0.91;
g.drops = [b, f];
g.update(0.1);
assert.equal(b.x, 100);
assert.ok(f.x > 100);
assert.ok(b.progress < 0.93);
bomb();
assert.equal(g.lives, 2);
boost('LIFE');
assert.equal(g.lives, 3);
g.mistake(false);
g.mistake(false);
g.mistake(false);
assert.equal(g.state, 'GAME_OVER');
g.startNewGame('endless');
assert.equal(g.lives, 3);
assert.equal(g.drops.length, 1);
g.startNewGame('time_rush');
fruit(CONFIG.SPECIAL_FRUITS.SLOWMO_PLUM);
fruit(CONFIG.SPECIAL_FRUITS.RAINBOW_BERRY);
assert.ok(g.timers.slow && g.timers.frenzy);
const old = g.score;
bomb();
assert.equal(g.score, old - 10);
assert.ok(g.active);
g.update(1);
assert.ok(g.timeRemaining < 59 && g.timeRemaining > 58);
g.pause();
const left = g.timeRemaining;
g.update(20);
assert.equal(g.timeRemaining, left);
g.resumeGame();
g.update(60);
assert.equal(g.state, 'GAME_OVER');
g.startNewGame('time_rush');
assert.equal(g.timeRemaining, 60);
assert.equal(g.level, 1);
for (let k = 0; k < 4; k++) {
  g.startNewGame('challenge');
  if (k === 3) g.update(41);
  else for (let j = 0; j < 25 && g.active; j++) fruit();
  assert.equal(g.success, true);
}
assert.equal(a.data.missions, 4);
g.startNewGame('classic');
for (let j = 0; j < 12; j++) fruit();
bomb();
const earned = a.data.xp;
await g.revive(true);
assert.ok(g.active);
g.end('Finish');
assert.equal(a.data.xp, earned);
assert.ok(g.badges.length > 0 || a.data.badges.length > 0);
assert.ok(daily(a.data).current > 0);
console.log(
  'Real objects, rim collisions, combos, seven boosts, bombs, 4 missions, revive accounting and timers OK',
);
g.startNewGame('zen');
a.data.settings.zenScore = false;
let peak = 0;
for (let i = 0; i < 108000; i++) {
  g.update(1 / 60);
  if (i % 15 === 0) {
    peak = Math.max(peak, g.drops.length);
    assert.ok(g.drops.every((d) => d.kind !== 'bomb' && Number.isFinite(d.x + d.y)));
    assert.ok(g.particles.particles.length <= 90);
  }
}
assert.ok(g.active);
assert.equal(g.score, 0);
console.log('30 simulated minutes Zen at 60 Hz, peak objects', peak);
const fake = async (init) => {
  const h = new Platform('test', { sync: noop });
  h.timeout = 50;
  await h.connect(init, enabled, 60);
  return h;
};
let h = await fake(async () => {
  throw Error();
});
assert.equal(h.dead, true);
assert.equal(await h.reward(), false);
h = await fake(() => new Promise(noop));
assert.equal(h.dead, true);
h = await fake(() => ({ rewarded: () => new Promise(noop) }));
assert.equal(await h.reward(), false);
assert.equal(h.busy, false);
assert.equal(h.audio.forced, false);
let cb;
window.CrazyGames = {
  SDK: {
    init: noop,
    game: { loadingStart: noop, settings: { muteAudio: false }, addSettingsChangeListener: noop },
    ad: {
      hasAdblock: async () => false,
      requestAd: (k, c) => {
        cb = c;
      },
    },
  },
};
h = await fake(crazy);
assert.ok(h.available('rewarded'));
h.playing(true);
assert.equal(await h.reward(), false);
h.playing(false);
let task = h.reward();
assert.equal(await h.reward(), false);
assert.ok(h.audio.forced);
cb.adStarted();
cb.adFinished();
cb.adFinished();
cb.adError();
assert.equal(await task, true);
task = h.reward();
cb.adError();
cb.adFinished();
assert.equal(await task, false);
assert.ok(!h.available('rewarded'));
window.PokiSDK = { init: noop, rewardedBreak: async () => false, commercialBreak: async () => true };
h = await fake(poki);
assert.equal(await h.reward(), false);
assert.equal(await h.interstitial(), false);
assert.equal(await h.interstitial(true), true);
window.GamePix = {
  events: { on: noop },
  lifecycle: { loading: noop },
  ads: { reward: async () => ({ success: true }) },
};
h = await fake(pix);
assert.equal(await h.reward(), true);
let signal;
window.bridge = {
  storage: { get: async () => [null, null] },
  platform: { on: noop },
  EVENT_NAME: { REWARDED_STATE_CHANGED: 'reward' },
  advertisement: {
    on: (e, f) => {
      if (e === 'reward') signal = f;
    },
    isRewardedSupported: true,
    showRewarded: noop,
  },
};
h = await fake(playgama);
task = h.reward();
signal('rewarded');
signal('closed');
assert.equal(await task, true);
task = h.reward();
signal('closed');
assert.equal(await task, false);
assert.equal(gm(h, {}), null);
assert.equal(gd(h, {}), null);
assert.equal(y8(h, {}), null);
// Only local functions are invoked here. No test IDs leave the process.
const token = Symbol('local test');
document.createElement = () => ({});
document.head = {
  append: (el) => {
    el.onload();
  },
};
window.sdk = {
  showBanner: () => {
    for (const name of ['SDK_GAME_PAUSE', 'SDK_GAME_START']) window.SDK_OPTIONS.onEvent({ name });
  },
};
h = await fake((x) => {
  const v = gm(x, { gameId: token });
  window.SDK_OPTIONS.onEvent({ name: 'SDK_READY' });
  return v;
});
assert.ok(!h.available('rewarded'));
assert.equal(await h.interstitial(true), true);
window.gdsdk = {
  preloadAd: async () => {},
  showAd: async () => {
    window.GD_OPTIONS.onEvent({ name: 'SDK_REWARDED_WATCH_COMPLETE' });
  },
};
h = await fake((x) => {
  const v = gd(x, { gameId: token });
  window.GD_OPTIONS.onEvent({ name: 'SDK_READY' });
  return v;
});
assert.equal(await h.reward(), true);
window.gdsdk.showAd = async () => {};
assert.equal(await h.reward(), false);
window.addEventListener = (k, fn) => (signal = fn);
window.y8 = {
  emitReadyEvent: () => signal(),
  sdk: () => ({
    init: (_, o) => o.onReady(),
    showAd: async (o) => {
      o.beforeAd();
      o.beforeReward(noop);
      o.adViewed();
      o.afterAd();
      o.adBreakDone();
    },
  }),
};
h = await fake((x) => y8(x, { appId: token, gameId: token }));
assert.equal(await h.reward(), true);
console.log(
  'Offline SDK doubles OK: 7 providers, init failure, timeout, cancellation, success, duplicate and late callbacks',
);
