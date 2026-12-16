import { decorate, icon, img, sprite } from './art.js';
import { modes, fruits, powers, progress, mission } from './modes.js';
import { awards, daily, rank, baskets, themes } from './storage.js';
import { getComboMultiplier } from './config.js';

const $ = (id) => document.getElementById(id);
const text = (id, s) => {
  const el = $(id);
  if (el.textContent !== String(s)) el.textContent = s;
};
const button = (id, label, cls = 'action') => `<button class="${cls}" data-do="${id}">${label}</button>`;
const stat = (name, val) => `<div><b>${val}</b>${name}</div>`;
const tag = (name) =>
  ['life', 'freeze', 'double'].includes(name)
    ? name === 'double'
      ? '<b>2×</b>'
      : icon(name === 'life' ? 'heart' : 'freeze')
    : img(name);
const row = (key, name, sub, right = '') =>
  `<div class="row">${tag(key)}<span><b>${name}</b>${sub}</span><strong>${right}</strong></div>`;
const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const list = Object.keys(modes);

export class UIManager {
  constructor(signal) {
    this.signal = signal;
    this.panel = '';
    this.sheet = $('sheet');
  }
  get s() {
    return this.g.storage.data;
  }
  bind(g) {
    this.g = g;
    decorate();
    [...fruits.map((f) => f.type), 'bomb', 'magnet', 'shield', ...baskets.map((b) => b[0])].forEach(
      sprite,
    );
    const options = { signal: this.signal };
    this.applySettings();
    this.sheet.addEventListener(
      'cancel',
      (e) => {
        e.preventDefault();
        if (!g.platform.busy) this.close();
      },
      options,
    );
    document.addEventListener(
      'click',
      (e) => {
        const target = e.target.closest('button[data-do]');
        if (!target || target.disabled || g.platform.busy) return;
        g.audio.init();
        g.audio.resumeContext();
        g.audio.playClick();
        this.act(target.dataset.do);
      },
      options,
    );
    this.sheet.addEventListener(
      'input',
      (e) => {
        const el = e.target,
          k = el.dataset.key;
        if (!k) return;
        this.s.settings[k] = el.type === 'range' ? Number(el.value) / 100 : el.checked;
        if (el.type === 'range') el.nextElementSibling.textContent = el.value + '%';
        this.saveSettings();
      },
      options,
    );
    $('select').addEventListener(
      'keydown',
      (e) => {
        if (['ArrowLeft', 'ArrowRight'].includes(e.key)) this.cycle(e.key === 'ArrowRight' ? 1 : -1);
      },
      options,
    );
    document.addEventListener(
      'pointermove',
      (e) => {
        if (!g.reducedMotion && g.state === 'START' && e.pointerType === 'mouse')
          $('app').style.setProperty('--drift', (0.5 - e.clientX / innerWidth) * 1.2 + '%');
      },
      options,
    );
  }
  applySettings() {
    const a = this.s.settings;
    this.g.audio.updateSettings(a);
    this.g.input.sensitivity = a.sensitivity;
    document.body.classList.toggle('reduce', a.reducedMotion);
    if (a.reducedMotion) $('app').style.removeProperty('--drift');
    const sound = document.querySelector('[data-do="sound"]');
    sound.innerHTML = icon(a.muted ? 'mute' : 'sound');
    sound.setAttribute('aria-label', a.muted ? 'Enable sound' : 'Mute sound');
    $('app').dataset.theme = this.s.theme;
  }
  saveSettings() {
    this.applySettings();
    this.g.storage.persist();
  }
  lightweight() {
    document.body.classList.add('lightweight');
  }
  screen(state) {
    this.panel = '';
    if (this.sheet.open) this.sheet.close();
    $('app').dataset.screen = state;
    $('app').dataset.mode = state === 'START' ? 'classic' : this.g.mode;
    $('home').hidden = state !== 'START';
    $('playfield').hidden = state === 'START';
    $('hint').hidden = true;
    if (state === 'PLAYING') document.activeElement?.blur();
  }
  home() {
    const s = this.s,
      mode = this.g.mode;
    text('rankName', 'Level ' + rank(s));
    text('xp', (s.xp % 100) + ' / 100 XP');
    $('xpFill').style.width = (s.xp % 100) + '%';
    text('mode', modes[mode][0]);
    text('best', s.best[mode].toLocaleString());
    $('modeIcon').src = sprite(modes[mode][1]).src;
    $('dailyDot').hidden = daily(s).done;
  }
  cycle(delta) {
    this.g.mode = list[(list.indexOf(this.g.mode) + delta + list.length) % list.length];
    this.home();
  }
  open(panel, title, html) {
    this.panel = panel;
    text('heading', title);
    $('content').innerHTML = html;
    $('cap').querySelector('button').hidden = panel === 'results';
    if (!this.sheet.open) this.sheet.showModal();
    const focus = $('content').querySelector('.primary,button.selected') || $('cap button');
    focus?.focus({ preventScroll: true });
    $('content').scrollTop = 0;
  }
  close() {
    if (this.panel === 'pause') return this.g.resumeGame();
    if (this.panel === 'results') return this.g.showMenu();
    if (this.panel === 'reset') return this.settings();
    if (this.g.state === 'PAUSED') return this.pause();
    this.panel = '';
    this.sheet.close();
    this.home();
  }
  act(id) {
    const g = this.g,
      s = this.s;
    const [key, val] = id.split('/');
    switch (key) {
      case 'prev':
        return this.cycle(-1);
      case 'next':
        return this.cycle(1);
      case 'choose':
        g.mode = val;
        return this.close();
      case 'start':
        return g.startNewGame();
      case 'pause':
        return g.pause();
      case 'resume':
        return g.resumeGame();
      case 'end':
        return g.end('Run complete');
      case 'menu':
        return g.showMenu();
      case 'restart':
        return g.restart();
      case 'revive':
        return g.revive();
      case 'freeRevive':
        return g.revive(true);
      case 'close':
        return this.close();
      case 'sound':
        s.settings.muted = !s.settings.muted;
        return this.saveSettings();
      case 'reset':
        return this.open(
          'reset',
          'Reset records?',
          `<p>Clear high scores and best combos in every mode? Your XP, collection and rewards will stay.</p>${button('close', 'Keep records', 'action primary')}${button('clear', 'Clear records', 'action danger')}`,
        );
      case 'clear':
        g.storage.resetScores();
        this.home();
        this.settings();
        return this.toast('Score records cleared');
      case 'share':
        return this.share();
      case 'fullscreen':
        return this.fullscreen();
      case 'basket':
        s.basket = val;
        this.saveSettings();
        return this.style();
      case 'theme':
        s.theme = Number(val);
        this.saveSettings();
        return this.style();
      case 'challenge':
        g.mode = 'challenge';
        return g.startNewGame();
      case 'modes':
      case 'stats':
      case 'settings':
      case 'style':
      case 'daily':
      case 'achievements':
      case 'help':
        return this[key]();
    }
  }
  modes() {
    this.open(
      'modes',
      'Choose a mode',
      list
        .map((m) =>
          button(
            'choose/' + m,
            row(modes[m][1], modes[m][0], modes[m][2]),
            'choice ' + (m === this.g.mode ? 'selected' : ''),
          ),
        )
        .join(''),
    );
  }
  stats() {
    const s = this.s;
    this.open(
      'stats',
      'My records',
      `<div class="numbers">${stat('Fruit caught', s.total)}${stat('Best streak', s.streak)}${stat('Perfect', s.perfect)}${stat('Best combo', '×' + s.combo)}</div>
    ${list.map((m) => row(modes[m][1], modes[m][0], 'Longest run ' + clock(s.times[m]), s.best[m].toLocaleString())).join('')}
    <h3>Fruit collection</h3><div class="collection">${fruits.map((f) => `<div>${img(f.type)}${f.name}<b>${s.counts[f.type]}</b></div>`).join('')}</div>`,
    );
  }
  daily() {
    const d = daily(this.s),
      m = mission(this.s.missions);
    this.open(
      'daily',
      'Daily challenge',
      `<div class="hero">${img('daily')}<h3>${d.label}</h3>
    <progress max="${d.target}" value="${d.current}"></progress><b>${d.current} / ${d.target} · ${d.done ? '50 XP earned' : '+50 XP'}</b></div>
    <p>Finish runs in any mode to count progress. Resets at local midnight.</p>
    ${button('start', 'Play ' + modes[this.g.mode][0], 'action primary')}
    <h3>Mission ${m.number}</h3><p>${m.label} · ${m.target} in one run</p>${button('challenge', 'Play Challenge')}`,
    );
  }
  achievements() {
    this.open(
      'achievements',
      'Achievements',
      `<p>${this.s.badges.length} of ${awards.length} earned</p>${awards.map(([name, sub, k], i) => row(k, name, sub, this.s.badges.includes(i) ? 'Earned' : '+20 XP')).join('')}${button('stats', 'Records & collection')}`,
    );
  }
  style() {
    const s = this.s;
    const option = (key, id, label, n, pic) =>
      `<button class="tile ${s[key] === id ? 'selected' : ''}" data-do="${key}/${id}" ${n > rank(s) ? 'disabled' : ''}>${pic}${label}<small>${n > rank(s) ? 'Level ' + n : s[key] === id ? 'Equipped' : 'Use'}</small></button>`;
    this.open(
      'style',
      'Baskets & themes',
      `<p>Level ${rank(s)} · ${100 - (s.xp % 100)} XP to the next level</p>
      <div class="tiles">${baskets.map(([k, name, n]) => option('basket', k, name, n, img(k))).join('')}</div>
      <h3>Island theme</h3><div class="tiles">${themes.map(([name, n], i) => option('theme', i, name, n, '<i class="theme' + i + '"></i>')).join('')}</div>
      <p>Earn 2 XP per fruit and 1 extra for each perfect catch.</p>`,
    );
  }
  help() {
    this.open(
      'help',
      'How to play',
      `<p>Move the basket with your mouse, drag a finger or use ← → or A / D. Press Space to pause.</p>
    ${row('apple', 'Aim for the center', 'A perfect catch earns 1 extra point. Make 10 in a Classic or Endless run for a free revive.')}
    ${row('banana', 'Keep your streak', 'Get ×2, ×3 and ×4 after 5, 10 and 20 catches. A miss breaks the streak.')}
    ${row('bomb', 'Dodge the skull', 'A bomb ends Classic or Challenge, costs a heart in Endless and takes 10 points in Time Rush.')}
    <h3>Boosts</h3>${Object.values(powers)
      .map(([name, k, desc]) => row(k, name, desc))
      .join('')}
    ${button('close', 'Got it', 'action primary')}`,
    );
  }
  settings() {
    const s = this.s.settings;
    const field = (k, label) =>
      `<label>${label}${typeof s[k] === 'boolean' ? `<input type="checkbox" data-key="${k}" ${s[k] ? 'checked' : ''}>` : `<input type="range" min="${k === 'sensitivity' ? 50 : 0}" max="${k === 'sensitivity' ? 150 : 100}" value="${Math.round(s[k] * 100)}" data-key="${k}"><output>${Math.round(s[k] * 100)}%</output>`}</label>`;
    this.open(
      'settings',
      'Settings',
      field('muted', 'Mute all') +
        field('master', 'Master volume') +
        field('musicEnabled', 'Music') +
        field('musicVolume', 'Music volume') +
        field('sfxEnabled', 'Sound effects') +
        field('sfxVolume', 'Effects volume') +
        field('sensitivity', 'Sensitivity') +
        field('reducedMotion', 'Reduced motion') +
        field('zenScore', 'Score in Zen') +
        (document.fullscreenEnabled && this.g.platform.name === 'standalone'
          ? button('fullscreen', document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen')
          : '') +
        (this.g.state === 'START' ? button('reset', 'Reset records', 'action danger') : ''),
    );
  }
  async fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      this.settings();
    } catch {
      this.toast('Fullscreen unavailable here');
    }
  }
  pause() {
    this.open(
      'pause',
      'Paused',
      `<p>${modes[this.g.mode][2]}</p>${button('resume', 'Resume', 'action primary')}${button('settings', 'Settings')}${button('restart', 'Restart')}${button('end', 'Finish run')}${button('menu', 'Main menu')}`,
    );
  }
  results() {
    const g = this.g,
      m = g.mission,
      d = daily(this.s);
    const extra = [
      g.dailyWon ? 'Daily complete · +50 XP' : '',
      g.success ? 'Mission ' + m.number + ' complete · +40 XP' : '',
      g.leveled ? 'Level ' + rank(this.s) + ' reached!' : '',
      ...g.badges.map((x) => 'Unlocked ' + x),
    ].filter(Boolean);
    this.open(
      'results',
      g.success
        ? 'Mission clear!'
        : g.mode === 'zen'
          ? 'Well played!'
          : g.mode === 'time_rush'
            ? 'Time’s up!'
            : 'Game over',
      `<div class="result">${img(g.record ? 'trophy' : modes[g.mode][1])}<div><small>${g.record ? 'New personal best!' : modes[g.mode][0]}</small><b>${g.tracked ? g.score.toLocaleString() : g.fruitsCaught + ' fruit'}</b>${g.tracked ? 'Best ' + this.s.best[g.mode].toLocaleString() + ' · ' : ''}${g.reason}</div></div>
    <div class="numbers">${stat('Caught', g.fruitsCaught)}${stat('Max combo', '×' + g.highestComboMultiplier)}${stat('Level', g.level)}${stat('Time', clock(g.survivalTime))}</div>
    <p><b>+${g.earned} XP</b> · ${g.mode === 'challenge' ? m.label + ' ' + progress(g, m) + '/' + m.target : 'Daily · ' + d.current + '/' + d.target}</p>
    ${extra.length ? '<p class="earned">' + extra.join('<br>') + '</p>' : ''}
    ${g.freeRevive ? button('freeRevive', 'Revive · 10 perfect catches', 'action primary') : ''}
    ${g.canRevive() ? button('revive', 'Watch video to revive', 'action primary') : ''}
    ${button('restart', g.success ? 'Next mission' : 'Play again', 'action primary')}
    <div class="pair">${button('menu', 'Main menu')}${g.tracked && g.platform.name === 'standalone' ? button('share', 'Share score') : ''}</div>
    ${this.g.storage.saved ? '' : '<p>Progress is available in this session only.</p>'}`,
    );
  }
  async share() {
    const message = `I scored ${this.g.score} in ${modes[this.g.mode][0]} on Fruit Catcher Rush!`;
    try {
      if (navigator.share) await navigator.share({ text: message });
      else {
        await navigator.clipboard.writeText(message);
        this.toast('Score copied');
      }
    } catch (e) {
      if (e.name !== 'AbortError') this.toast(message);
    }
  }
  toast(message) {
    const el = $('toast');
    (this.sheet.open ? this.sheet : document.body).append(el);
    el.textContent = message;
    el.classList.add('visible');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.remove('visible'), 2700);
  }
  hint(g) {
    const m = g.mission;
    $('hint').hidden = false;
    text(
      'hint',
      g.mode === 'challenge' ? `Mission ${m.number} · ${m.label} ${m.target}` : modes[g.mode][2],
    );
  }
  hud(g) {
    if (g.survivalTime > 3.6 && !$('hint').hidden) $('hint').hidden = true;
    const n = g.consecutiveCatches,
      m = g.mode,
      missionMode = m === 'challenge',
      multi = getComboMultiplier(n);
    const on = Object.keys(g.timers).filter((k) => g.timers[k] > 0);
    const signature = [
      g.score,
      g.level,
      n,
      g.lives,
      Math.ceil(g.timeRemaining),
      m,
      g.tracked,
      progress(g, g.mission),
      g.fruitsCaught,
      ...on.map((k) => k + Math.ceil(g.timers[k])),
    ].join('|');
    if (signature === this.lastHud) return;
    this.lastHud = signature;
    $('scoreBox').hidden = $('comboBox').hidden = !g.tracked;
    text('score', g.score.toLocaleString());
    text('combo', '×' + multi);
    text('modeName', modes[m][0]);
    text('level', missionMode ? 'Mission ' + g.mission.number : 'Level ' + g.level);
    $('streak').style.width = 100 * (multi === 4 ? 1 : multi === 3 ? (n - 10) / 10 : (n % 5) / 5) + '%';
    const [label, val] = {
      time_rush: ['Time', Math.ceil(g.timeRemaining) + 's'],
      endless: ['Lives', '♥'.repeat(g.lives)],
      classic: ['Best', Math.max(g.bestScore, g.score).toLocaleString()],
      zen: ['Caught', g.fruitsCaught],
      challenge: [g.mission.label, progress(g, g.mission) + '/' + g.mission.target],
    }[m];
    if (missionMode) {
      const type = g.mission.type;
      const short = { time: 'Seconds', streak: 'Streak', points: 'Target' }[type];
      if (short) text('statusLabel', short);
      else $('statusLabel').innerHTML = img(type, label);
    } else text('statusLabel', label);
    text('status', val);
    $('statusBox').classList.toggle('warning', m === 'time_rush' && g.timeRemaining <= 10);
    $('powers').innerHTML = on
      .map(
        (k) =>
          `<div title="${powers[k][0]}">${tag(powers[k][1])}<span>${powers[k][0]}</span> ${Math.ceil(g.timers[k])}s</div>`,
      )
      .join('');
  }
}
