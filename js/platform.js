// Ad requests are serialized. A terminal signal, failure or deadline settles once.
// Errors and unknown results never grant rewards.
export async function bounded(task, ms, fallback) {
  let id;
  try {
    return await Promise.race([
      task(),
      new Promise((resolve) => {
        id = setTimeout(() => resolve(fallback), ms);
      }),
    ]);
  } catch {
    return fallback;
  } finally {
    clearTimeout(id);
  }
}
export function script(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.onload = () => resolve();
    el.onerror = () => reject(Error('SDK unavailable'));
    document.head.append(el);
  });
}
export class Platform {
  constructor(name, audio) {
    Object.assign(this, {
      name,
      audio,
      busy: false,
      blocked: false,
      muted: false,
      active: false,
      sessionStart: Date.now(),
      lastAd: 0,
      dead: false,
      timeout: 90000,
    });
  }
  async connect(init, config, limit = 5500) {
    if (!config.enabled) return;
    this.driver = await bounded(() => init(this, config), limit, null);
    if (!this.driver) {
      this.dead = true;
      this.muted = this.blocked = false;
      this.sync();
    }
  }
  invoke(event, ...args) {
    try {
      return Promise.resolve(this.driver?.[event]?.(...args)).catch(() => {});
    } catch {
      return Promise.resolve();
    }
  }
  sync() {
    this.audio.forced = !!(this.busy || this.muted || this.blocked);
    this.audio.sync();
  }
  mute(v) {
    if (!this.dead) {
      this.muted = !!v;
      this.sync();
    }
  }
  pause(v) {
    if (this.dead) return;
    this.blocked = !!v;
    this.sync();
    if (v) this.game?.pause();
  }
  loaded() {
    return this.invoke('loaded');
  }
  playing(v) {
    const changed = this.active !== v;
    this.active = v;
    if (changed) this.invoke(v ? 'start' : 'stop', this.game?.state);
  }
  happy() {
    this.invoke('happy');
  }
  available(kind) {
    if (
      (kind === 'rewarded' && this.rewardFailed) ||
      this.busy ||
      this.dead ||
      this.active ||
      this.blocked ||
      !this.driver?.[kind]
    )
      return false;
    try {
      return !this.driver.supports || this.driver.supports(kind) === true;
    } catch {
      return false;
    }
  }
  interstitial(first = false) {
    if (!first && (Date.now() - this.lastAd < 180000 || Date.now() - this.sessionStart < 60000))
      return false;
    return this.request('interstitial');
  }
  reward() {
    return this.request('rewarded');
  }
  async request(kind) {
    if (!this.available(kind)) return false;
    this.busy = true;
    this.sync();
    this.lastAd = Date.now();
    const sheet = this.game?.ui.sheet;
    if (sheet?.open) sheet.close(); // a modal dialog would block SDK overlay controls
    const result = await bounded(() => this.driver[kind](), this.timeout, null);
    if (result === null) {
      this.dead = true;
      this.blocked = this.muted = false;
      this.invoke('destroy');
    }
    if (kind === 'rewarded' && result !== true) this.rewardFailed = true;
    this.busy = false;
    this.sync();
    return result === true;
  }
  destroy() {
    this.dead = true;
    this.invoke('destroy');
  }
}
