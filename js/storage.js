import { CONFIG } from './config.js';
import { modes, fruits } from './modes.js';

const key = 'fcr_save_v2',
  backup = key + '_previous';
const num = (v, defaultValue = 0, limit = 1e9) =>
  Number.isFinite(v) && v >= 0 ? Math.min(Math.floor(v), limit) : defaultValue;
const map = (keys, get) => Object.fromEntries(keys.map((k) => [k, get(k)]));
export const baskets = [
  ['wicker', 'Sunshine', 0],
  ['shell', 'Sea glass', 2],
  ['royal', 'Royal berry', 5],
];
export const themes = [
  ['Lagoon', 0],
  ['Mint coast', 3],
  ['Moonlight', 6],
];
export const awards = [
  ['First harvest', 'Catch 10 fruit', 'apple', (s) => s.total >= 10],
  ['Sharp eye', 'Make 20 perfect catches', 'star', (s) => s.perfect >= 20],
  ['On a roll', 'Catch 10 in a row', 'banana', (s) => s.streak >= 10],
  ['Rush hour', 'Score 150 in Time Rush', 'slowmo_plum', (s) => s.best.time_rush >= 150],
  ['Island explorer', 'Complete four missions', 'trophy', (s) => s.missions >= 4],
  ['Fruit basket', 'Collect all 15 varieties', 'shop', (s) => fruits.every((f) => s.counts[f.type])],
  ['Beach days', 'Finish three daily challenges', 'daily', (s) => s.days >= 3],
  ['Marathon', 'Survive 90s in Endless', 'dragon', (s) => s.times.endless >= 90],
];
export const rank = (s) => 1 + Math.floor(s.xp / 100);
export function daily(s, now = new Date()) {
  const date = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const [type, target, label] = [
    ['total', 25, 'Catch 25 fruits'],
    ['perfect', 10, 'Make 10 perfect catches'],
    ['streak', 8, 'Catch 8 in a row'],
    ['points', 120, 'Earn 120 points'],
  ][date % 4];
  const current = s.day?.date === date ? s.day.value : 0;
  return { date, type, target, label, current, done: current >= target };
}
function settings(raw = {}) {
  const defaults = {
    ...CONFIG.DEFAULT_SETTINGS,
    reducedMotion: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  };
  return map(Object.keys(defaults), (k) => {
    const v = raw?.[k];
    if (typeof defaults[k] === 'boolean') return typeof v === 'boolean' ? v : defaults[k];
    return Number.isFinite(v)
      ? Math.max(k === 'sensitivity' ? 0.5 : 0, Math.min(k === 'sensitivity' ? 1.5 : 1, v))
      : defaults[k];
  });
}
function clean(s) {
  const o = {
    version: 2,
    settings: settings(s.settings),
    day: { date: num(s.day?.date), value: num(s.day?.value) },
    badges: [],
  };
  for (const k of ['perfect', 'xp', 'days', 'total', 'missions', 'streak', 'games', 'combo'])
    o[k] = num(s[k]);
  o.combo = Math.max(1, Math.min(4, o.combo));
  for (const k of ['best', 'times']) o[k] = map(Object.keys(modes), (m) => num(s[k]?.[m]));
  o.counts = map(
    fruits.map((f) => f.type),
    (k) => num(s.counts?.[k]),
  );
  o.badges = awards.map((a, i) => i).filter((i) => Array.isArray(s.badges) && s.badges.includes(i));
  o.basket = baskets.find(([id, , n]) => id === s.basket && rank(o) >= n)?.[0] || 'wicker';
  o.theme = themes[s.theme]?.[1] <= rank(o) && Number.isInteger(s.theme) ? s.theme : 0;
  return o;
}
export class StorageManager {
  constructor(store) {
    try {
      this.store = store ?? window.localStorage;
    } catch {}
    const read = (k) => {
      try {
        return JSON.parse(this.store.getItem(k));
      } catch {
        return null;
      }
    };
    const latest = read(key);
    this.readOnly = latest?.version > 2;
    const valid = [latest, read(backup)].find(
      (s) => s?.version === 2 && s?.best && typeof s.best === 'object',
    );
    const k = CONFIG.STORAGE_KEYS;
    this.data = clean(
      valid || {
        best: {
          classic: read(k.HIGH_SCORE),
          time_rush: read(k.HIGH_SCORE_TIME_RUSH),
          endless: read(k.HIGH_SCORE_ENDLESS),
        },
        combo: read(k.BEST_COMBO),
        settings: read(k.SETTINGS),
      },
    );
    this.last = JSON.stringify(this.data);
    this.persist();
  }
  persist() {
    if (this.readOnly) return;
    const next = JSON.stringify(this.data);
    try {
      this.store.setItem(backup, this.last);
      this.store.setItem(key, next);
      this.last = next;
      this.saved = true;
    } catch {
      this.saved = false;
    }
  }
  resetScores() {
    this.data.best = clean({}).best;
    this.data.combo = 1;
    this.data.streak = 0;
    this.persist();
    this.persist();
  }
  // A revive continues the same run. Only credit changes since the first result.
  commit(g) {
    const s = this.data,
      c = g.credited,
      m = g.mode,
      old = rank(s);
    const delta = (k, v) => {
      const d = Math.max(0, v - (c[k] || 0));
      c[k] = v;
      return d;
    };
    if (!g.round++) s.games++;
    const total = delta('total', g.fruitsCaught),
      perfect = delta('perfect', g.perfect),
      points = delta('points', g.score);
    s.total += total;
    s.perfect += perfect;
    for (const [k, v] of Object.entries(g.counts)) s.counts[k] += delta(k, v);
    s.combo = Math.max(s.combo, g.highestComboMultiplier);
    s.streak = Math.max(s.streak, g.longest);
    s.times[m] = Math.max(s.times[m], Math.floor(g.survivalTime));
    g.record = g.tracked && g.score > g.bestScore;
    if (g.tracked) s.best[m] = Math.max(g.score, s.best[m]);
    let xp = total * 2 + perfect;
    if (g.success) {
      xp += 40;
      s.missions++;
    }
    const day = daily(s);
    const value =
      day.type === 'streak'
        ? Math.max(day.current, g.longest)
        : day.current + { total, perfect, points }[day.type];
    s.day = { date: day.date, value: Math.min(day.target, value) };
    if (!day.done && value >= day.target) {
      xp += 50;
      s.days++;
      g.dailyWon = true;
    }
    awards.forEach(([title, , , test], i) => {
      if (!s.badges.includes(i) && test(s)) {
        s.badges.push(i);
        g.badges.push(title);
        xp += 20;
      }
    });
    s.xp += xp;
    g.earned += xp;
    g.leveled = rank(s) > old;
    this.persist();
  }
}
