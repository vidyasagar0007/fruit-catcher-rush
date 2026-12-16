import { StorageManager } from './storage.js';
import { AudioManager } from './audio.js';
import { InputManager } from './input.js';
import { UIManager } from './ui.js';
import { Game } from './game.js';

import { config, init } from './target.js';
import { Platform, bounded } from './platform.js';
export let game;
async function mount() {
  const controller = new AbortController(),
    { signal } = controller;
  const canvas = document.getElementById('game-canvas');
  const audio = new AudioManager();
  const input = new InputManager(canvas, signal);
  const platform = new Platform(config.name, audio);
  let early;
  if (config.enabled) {
    const remember = (e) => {
      early = e.target.closest('button[data-do]');
      audio.init();
      audio.resumeContext();
    };
    document.addEventListener('click', remember);
    await platform.connect(init, config);
    document.removeEventListener('click', remember);
  }
  const store =
    platform.driver?.store ?? (config.name === 'playgama' && config.enabled ? {} : undefined);
  game = new Game(canvas, new StorageManager(store), audio, input, new UIManager(signal), platform);
  input.game = platform.game = game;
  const resize = () => {
    game.dirty = true;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener('resize', resize, { signal });
  document.addEventListener('freeze', () => game.pause(), { signal });
  window.addEventListener('blur', () => game.pause(), { signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) game.pause();
      audio.sync();
    },
    { signal },
  );
  window.addEventListener(
    'pagehide',
    (e) => {
      game.pause();
      if (!e.persisted) {
        observer.disconnect();
        controller.abort();
        cancelAnimationFrame(game.frameId);
        clearTimeout(game.ui.toastTimer);
        audio.ctx?.close().catch(() => {});
        platform.destroy?.();
      }
    },
    { signal },
  );
  game.init();
  early?.click();
  if (platform.driver) {
    await bounded(() => Promise.allSettled([...document.images].map((im) => im.decode())), 3000);
    await bounded(() => platform.loaded(), 3500);
  }
}
mount();
